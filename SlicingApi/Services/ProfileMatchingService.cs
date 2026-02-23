using SlicingApi.Models.DTOs;
using SlicingApi.Repositories;
using Microsoft.Extensions.Logging;

namespace SlicingApi.Services;

/// <summary>
/// Service for matching network slice requirements with existing SLA profiles
/// Implements the profile matching algorithm based on metric comparison and scoring
/// </summary>
public class ProfileMatchingService : IProfileMatchingService
{
    private readonly ISlaProfileRepository _slaProfileRepository;
    private readonly ISlaObjectiveRepository _objectiveRepository;
    private readonly ILogger<ProfileMatchingService> _logger;

    public ProfileMatchingService(
        ISlaProfileRepository slaProfileRepository,
        ISlaObjectiveRepository objectiveRepository,
        ILogger<ProfileMatchingService> logger)
    {
        _slaProfileRepository = slaProfileRepository;
        _objectiveRepository = objectiveRepository;
        _logger = logger;
    }

    /// <summary>
    /// Finds the best matching SLA profiles for given slice requirements
    /// </summary>
    public async Task<ProfileMatchingResponseDto> FindBestMatchingProfilesAsync(
        ProfileMatchingRequestDto request, 
        CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("Starting profile matching for {MetricCount} metrics", request.RequiredMetrics.Count);

            // Get all active SLA profiles
            var allProfiles = await _slaProfileRepository.GetByStatusAsync(
                SlicingApi.Models.Enums.SlaProfileStatus.ACTIVE, 
                cancellationToken);

            if (!allProfiles.Any())
            {
                _logger.LogWarning("No active SLA profiles found for matching");
                return new ProfileMatchingResponseDto
                {
                    HasMatches = false,
                    TotalProfilesEvaluated = 0
                };
            }

            var results = new List<ProfileMatchingResultDto>();

            // Evaluate each profile
            foreach (var profile in allProfiles)
            {
                var result = await EvaluateProfileAsync(profile, request, cancellationToken);
                if (result != null)
                {
                    results.Add(result);
                }
            }

            // Order results by final score (descending)
            var orderedResults = results.OrderByDescending(r => r.FinalScore).ToList();

            // Mark the best match as recommended
            if (orderedResults.Any())
            {
                orderedResults.First().IsRecommended = true;
            }

            var response = new ProfileMatchingResponseDto
            {
                Results = orderedResults,
                BestMatch = orderedResults.FirstOrDefault(),
                HasMatches = orderedResults.Any(),
                TotalProfilesEvaluated = allProfiles.Count()
            };

            _logger.LogInformation("Profile matching completed. Found {MatchCount} matches out of {TotalProfiles} profiles", 
                results.Count, allProfiles.Count());

            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred during profile matching");
            throw;
        }
    }

    /// <summary>
    /// Gets a single profile matching result for a specific profile
    /// </summary>
    public async Task<ProfileMatchingResultDto?> GetProfileMatchAsync(
        Guid profileId, 
        ProfileMatchingRequestDto request, 
        CancellationToken cancellationToken = default)
    {
        try
        {
            var profile = await _slaProfileRepository.GetByIdAsync(profileId, cancellationToken);
            if (profile == null)
            {
                _logger.LogWarning("SLA profile not found with id: {ProfileId}", profileId);
                return null;
            }

            return await EvaluateProfileAsync(profile, request, cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while evaluating profile {ProfileId}", profileId);
            throw;
        }
    }

    /// <summary>
    /// Evaluates a single SLA profile against the slice requirements
    /// </summary>
    private async Task<ProfileMatchingResultDto?> EvaluateProfileAsync(
        SlicingApi.Models.SlaProfile profile, 
        ProfileMatchingRequestDto request, 
        CancellationToken cancellationToken)
    {
        try
        {
            // Get profile objectives
            var objectives = await _objectiveRepository.GetBySlaProfileIdAsync(profile.Id, cancellationToken);
            if (!objectives.Any())
            {
                _logger.LogDebug("Profile {ProfileId} has no objectives, skipping evaluation", profile.Id);
                return null;
            }

            var metricScores = new List<MetricScoreDto>();
            var mismatchReasons = new List<string>();
            var totalScore = 0m;
            var validMetrics = 0;

            // Evaluate each required metric
            foreach (var requiredMetric in request.RequiredMetrics)
            {
                var objective = objectives.FirstOrDefault(o => 
                    string.Equals(o.MetricName, requiredMetric.Name, StringComparison.OrdinalIgnoreCase));

                if (objective == null)
                {
                    // Required metric not found in profile
                    metricScores.Add(new MetricScoreDto
                    {
                        MetricName = requiredMetric.Name,
                        RequiredValue = requiredMetric.RequiredValue,
                        ProfileValue = 0,
                        Direction = requiredMetric.Direction,
                        Distance = 0,
                        Score = 0,
                        Unit = requiredMetric.Unit
                    });
                    mismatchReasons.Add($"Metric '{requiredMetric.Name}' not found in profile");
                    continue;
                }

                // Calculate metric score based on direction
                var metricScore = CalculateMetricScore(
                    requiredMetric.RequiredValue, 
                    objective.TargetValue, 
                    requiredMetric.Direction);

                // Calculate distance for logging purposes
                var distance = CalculateDistance(
                    requiredMetric.RequiredValue, 
                    objective.TargetValue, 
                    requiredMetric.Direction);

                // Calculate detailed scoring info for logging
                var (baseDistance, extraPenalty, totalDistance) = CalculateDetailedDistance(
                    requiredMetric.RequiredValue, 
                    objective.TargetValue, 
                    requiredMetric.Direction);
                
                _logger.LogDebug("Metric '{MetricName}': Required={Required}, Profile={Profile}, Direction={Direction}, BaseDistance={Base}, ExtraPenalty={Penalty}, TotalDistance={Total}, Score={Score}", 
                    requiredMetric.Name, requiredMetric.RequiredValue, objective.TargetValue, requiredMetric.Direction, 
                    baseDistance, extraPenalty, totalDistance, metricScore);

                metricScores.Add(new MetricScoreDto
                {
                    MetricName = requiredMetric.Name,
                    RequiredValue = requiredMetric.RequiredValue,
                    ProfileValue = objective.TargetValue,
                    Direction = requiredMetric.Direction,
                    Distance = distance,
                    Score = metricScore,
                    Unit = objective.Unit
                });

                totalScore += metricScore;
                validMetrics++;
            }

            if (validMetrics == 0)
            {
                _logger.LogDebug("Profile {ProfileId} has no matching metrics", profile.Id);
                return null;
            }

            // Calculate base score (only for matching metrics)
            var baseScore = validMetrics > 0 ? totalScore / validMetrics : 0m;

            // Calculate bonus points
            var bonus = CalculateBonus(profile.Name, request.SliceType, request.ApplicationType);

            // Calculate final score
            var finalScore = baseScore + bonus;

            _logger.LogDebug("Profile '{ProfileName}' scoring: TotalScore={Total}, ValidMetrics={Valid}, BaseScore={Base}, Bonus={Bonus}, FinalScore={Final}", 
                profile.Name, totalScore, validMetrics, baseScore, bonus, finalScore);

            // Create result
            var result = new ProfileMatchingResultDto
            {
                Profile = new SlaProfileDto
                {
                    Id = profile.Id,
                    Name = profile.Name,
                    Category = profile.Category,
                    Status = profile.Status,
                    AdjustmentFrequency = profile.AdjustmentFrequency,
                    CreatedAt = profile.CreatedAt,
                    UpdatedAt = profile.UpdatedAt,
                    Objectives = objectives.Select(o => new SlaObjectiveDto
                    {
                        Id = o.Id,
                        SlaProfileId = o.SlaProfileId,
                        MetricName = o.MetricName,
                        TargetValue = o.TargetValue,
                        Unit = o.Unit,
                        MeasurementInterval = o.MeasurementInterval,
                        MetricType = o.MetricType,
                        Status = o.Status,
                        CreatedAt = o.CreatedAt,
                        UpdatedAt = o.UpdatedAt,
                        Direction = o.Direction,
                        Justification = o.Justification,
                        SourceHint = o.SourceHint,
                        Confidence = o.Confidence
                    }).ToList()
                },
                BaseScore = Math.Round(baseScore, 4),
                Bonus = Math.Round(bonus, 4),
                FinalScore = Math.Round(finalScore, 4),
                MetricScores = metricScores,
                MismatchReasons = mismatchReasons,
                IsRecommended = false
            };

            _logger.LogDebug("Profile {ProfileId} evaluated: BaseScore={BaseScore}, Bonus={Bonus}, FinalScore={FinalScore}", 
                profile.Id, baseScore, bonus, finalScore);

            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error evaluating profile {ProfileId}", profile.Id);
            return null;
        }
    }

    /// <summary>
    /// Calculates the metric score based on direction with extra penalties for violations
    /// </summary>
    private static decimal CalculateMetricScore(decimal requiredValue, decimal profileValue, string direction)
    {
        if (requiredValue == 0) return profileValue == 0 ? 1m : 0m;
        
        return direction.ToLowerInvariant() switch
        {
            "minimize" => CalculateMinimizeScore(requiredValue, profileValue),
            "maximize" => CalculateMaximizeScore(requiredValue, profileValue),
            "meet" => CalculateMeetScore(requiredValue, profileValue),
            _ => CalculateMeetScore(requiredValue, profileValue)
        };
    }

    private static decimal CalculateMinimizeScore(decimal requiredValue, decimal profileValue)
    {
        var baseDistance = Math.Abs(profileValue - requiredValue);
        var extraPenalty = profileValue > requiredValue ? (profileValue - requiredValue) * 2 : 0;
        var totalDistance = baseDistance + extraPenalty;
        return 1m / (1m + totalDistance);
    }

    private static decimal CalculateMaximizeScore(decimal requiredValue, decimal profileValue)
    {
        var baseDistance = Math.Abs(profileValue - requiredValue);
        var extraPenalty = profileValue < requiredValue ? (requiredValue - profileValue) * 2 : 0;
        var totalDistance = baseDistance + extraPenalty;
        return 1m / (1m + totalDistance);
    }

    private static decimal CalculateMeetScore(decimal requiredValue, decimal profileValue)
    {
        var distance = Math.Abs(profileValue - requiredValue);
        return 1m / (1m + distance);
    }

    /// <summary>
    /// Calculates the distance between required and profile values (for logging)
    /// </summary>
    private static decimal CalculateDistance(decimal requiredValue, decimal profileValue, string direction)
    {
        // Her durumda absolute distance hesapla
        return Math.Abs(profileValue - requiredValue);
    }

    /// <summary>
    /// Calculates detailed distance information for logging
    /// </summary>
    private static (decimal baseDistance, decimal extraPenalty, decimal totalDistance) CalculateDetailedDistance(
        decimal requiredValue, decimal profileValue, string direction)
    {
        var baseDistance = Math.Abs(profileValue - requiredValue);
        var extraPenalty = 0m;
        
        switch (direction.ToLowerInvariant())
        {
            case "minimize":
                extraPenalty = profileValue > requiredValue ? (profileValue - requiredValue) * 2 : 0;
                break;
            case "maximize":
                extraPenalty = profileValue < requiredValue ? (requiredValue - profileValue) * 2 : 0;
                break;
        }
        
        var totalDistance = baseDistance + extraPenalty;
        return (baseDistance, extraPenalty, totalDistance);
    }

    /// <summary>
    /// Calculates bonus points for name-based matches
    /// </summary>
    private static decimal CalculateBonus(string profileName, string? sliceType, string? applicationType)
    {
        var bonus = 0m;
        var profileNameLower = profileName.ToLowerInvariant();

        // Check if profile name contains slice type
        if (!string.IsNullOrEmpty(sliceType) && 
            profileNameLower.Contains(sliceType.ToLowerInvariant()))
        {
            bonus += 0.1m;
        }

        // Check if profile name contains application type
        if (!string.IsNullOrEmpty(applicationType) && 
            profileNameLower.Contains(applicationType.ToLowerInvariant()))
        {
            bonus += 0.1m;
        }

        return bonus;
    }
}
