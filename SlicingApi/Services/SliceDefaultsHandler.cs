using SlicingApi.Models.DTOs;
using SlicingApi.Services;

namespace SlicingApi.Services;

/// <summary>
/// Service for applying default values to network slice creation DTOs
/// </summary>
public class SliceDefaultsHandler : ISliceDefaultsHandler
{
    private readonly IQosCalculator _qosCalculator;
    private readonly IUserCountGuesser _userCountGuesser;
    private readonly IApplicationPerformanceGuesser _performanceGuesser;
    private readonly IApplicationTypeGuesser _applicationTypeGuesser;
    private readonly IIsolationLevelGuesser _isolationLevelGuesser;
    private readonly ISchedulerGuesser _schedulerGuesser;
    private readonly ISlaProfileService _slaProfileService;
    private readonly ILogger<SliceDefaultsHandler> _logger;

    public SliceDefaultsHandler(
        IQosCalculator qosCalculator, 
        IUserCountGuesser userCountGuesser, 
        IApplicationPerformanceGuesser performanceGuesser,
        IApplicationTypeGuesser applicationTypeGuesser,
        IIsolationLevelGuesser isolationLevelGuesser,
        ISchedulerGuesser schedulerGuesser,
        ISlaProfileService slaProfileService,
        ILogger<SliceDefaultsHandler> logger)
    {
        _qosCalculator = qosCalculator;
        _userCountGuesser = userCountGuesser;
        _performanceGuesser = performanceGuesser;
        _applicationTypeGuesser = applicationTypeGuesser;
        _isolationLevelGuesser = isolationLevelGuesser;
        _schedulerGuesser = schedulerGuesser;
        _slaProfileService = slaProfileService;
        _logger = logger;
    }

    /// <summary>
    /// Applies default values to a CreateNetworkSliceDto based on slice name and service type
    /// </summary>
    /// <param name="createDto">The DTO to apply defaults to</param>
    public void ApplyDefaults(CreateNetworkSliceDto createDto)
    {
        _logger.LogInformation("🔍 DEBUG: SliceDefaultsHandler.ApplyDefaults called with UserCount: {UserCount}", createDto.UserCount);
        _logger.LogInformation("🔍 DEBUG: SliceDefaultsHandler.ApplyDefaults called with SliceServiceType: {SliceServiceType}", createDto.SliceServiceType);
        
        if (createDto == null)
        {
            _logger.LogWarning("CreateNetworkSliceDto is null, cannot apply defaults");
            return;
        }

        // Check if QoS parameters need to be calculated
        var needsQosCalculation = !createDto.GbrKbps.HasValue || 
                                 !createDto.MbrKbps.HasValue || 
                                 !createDto.BandwidthMhz.HasValue ||
                                 createDto.GbrKbps <= 0 || 
                                 createDto.MbrKbps <= 0 || 
                                 createDto.BandwidthMhz <= 0;

        if (!needsQosCalculation)
        {
            _logger.LogDebug("QoS parameters already provided, skipping automatic calculation");
            return;
        }

        // Guess application type from slice name
        var applicationType = _applicationTypeGuesser.GuessApplicationType(createDto.Name);
        _logger.LogInformation("Guessed application type '{ApplicationType}' from slice name '{SliceName}'", 
            applicationType, createDto.Name);
        
        // Set the application type in the DTO if not already provided
        if (string.IsNullOrWhiteSpace(createDto.ApplicationType))
        {
            createDto.ApplicationType = applicationType;
            _logger.LogDebug("Set application type in DTO: {ApplicationType}", applicationType);
        }

        // Get user count from DTO or guess based on application type
        var userCount = createDto.UserCount > 0 ? createDto.UserCount : _userCountGuesser.GuessUserCount(applicationType);
        _logger.LogInformation("🔍 DEBUG: UserCount calculation - DTO UserCount: {DtoUserCount}, Guessed UserCount: {GuessedUserCount}, Final UserCount: {FinalUserCount}", 
            createDto.UserCount, _userCountGuesser.GuessUserCount(applicationType), userCount);
        
        // Set user count in DTO if not already provided
        if (createDto.UserCount <= 0)
        {
            createDto.UserCount = userCount;
            _logger.LogInformation("🔍 DEBUG: Set UserCount in DTO to: {UserCount}", createDto.UserCount);
        }

        // Get performance profile for application type and slice service type
        var performanceProfile = createDto.SliceServiceType.HasValue 
            ? _performanceGuesser.GetPerformanceProfile(applicationType, createDto.SliceServiceType.Value, userCount)
            : _performanceGuesser.GetPerformanceProfile(applicationType, 1, userCount); // Default to eMBB if not specified

        // Get adjusted performance profile with slice service type adjustments
        var adjustedPerformanceProfile = createDto.SliceServiceType.HasValue 
            ? _performanceGuesser.GetPerformanceProfile(applicationType, createDto.SliceServiceType.Value, userCount)
            : _performanceGuesser.GetPerformanceProfile(applicationType, 1, userCount); // Default to eMBB if not specified

        // Calculate QoS parameters with slice service type
        var sliceServiceType = createDto.SliceServiceType ?? 1; // Default to eMBB if not specified
        var (gbr, mbr, bandwidth) = _qosCalculator.Calculate(applicationType, userCount, sliceServiceType);

        // Apply calculated values only if not already provided
        if (!createDto.GbrKbps.HasValue || createDto.GbrKbps <= 0)
        {
            createDto.GbrKbps = gbr;
            _logger.LogDebug("Applied calculated GBR: {Gbr} Kbps", gbr);
        }

        if (!createDto.MbrKbps.HasValue || createDto.MbrKbps <= 0)
        {
            createDto.MbrKbps = mbr;
            _logger.LogDebug("Applied calculated MBR: {Mbr} Kbps", mbr);
        }

        if (!createDto.BandwidthMhz.HasValue || createDto.BandwidthMhz <= 0)
        {
            createDto.BandwidthMhz = bandwidth;
            _logger.LogDebug("Applied calculated Bandwidth: {Bandwidth} MHz", bandwidth);
        }

        // Apply performance requirements if not already provided
        if (!createDto.LatencyRequirementMs.HasValue || createDto.LatencyRequirementMs <= 0)
        {
            createDto.LatencyRequirementMs = adjustedPerformanceProfile.LatencyMs;
            _logger.LogDebug("Applied latency requirement: {Latency} ms", adjustedPerformanceProfile.LatencyMs);
        }

        if (!createDto.Reliability.HasValue || createDto.Reliability <= 0)
        {
            createDto.Reliability = adjustedPerformanceProfile.Reliability;
            _logger.LogDebug("Applied reliability: {Reliability}%", adjustedPerformanceProfile.Reliability);
        }

        // Check for packet loss rate in SLA profile objectives first
        decimal? packetLossRateFromSla = null;
        if (createDto.SlaProfileId.HasValue)
        {
            try
            {
                var slaProfile = _slaProfileService.GetByIdAsync(createDto.SlaProfileId.Value, CancellationToken.None).Result;
                if (slaProfile?.Objectives != null)
                {
                    var packetLossObjective = slaProfile.Objectives.FirstOrDefault(obj => 
                        obj.MetricName.ToLowerInvariant().Contains("packet") || 
                        obj.MetricName.ToLowerInvariant().Contains("loss") ||
                        obj.MetricType == Models.Enums.MetricType.PACKET_LOSS_RATE);
                    
                    if (packetLossObjective != null)
                    {
                        packetLossRateFromSla = packetLossObjective.TargetValue;
                        _logger.LogDebug("Found packet loss rate from SLA profile objective: {PacketLoss}%", packetLossRateFromSla);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to retrieve SLA profile {SlaProfileId} for packet loss rate objective", createDto.SlaProfileId.Value.ToString());
            }
        }

        // Apply packet loss rate - prioritize SLA profile objective over calculated value
        if (!createDto.PacketLossRate.HasValue || createDto.PacketLossRate <= 0)
        {
            if (packetLossRateFromSla.HasValue)
            {
                createDto.PacketLossRate = packetLossRateFromSla.Value;
                _logger.LogDebug("Applied packet loss rate from SLA profile objective: {PacketLoss}%", packetLossRateFromSla.Value);
            }
            else
            {
                // Get performance profile with reliability for packet loss rate estimation
                var performanceProfileWithReliability = createDto.SliceServiceType.HasValue
                    ? _performanceGuesser.GetPerformanceProfile(applicationType, createDto.SliceServiceType.Value, createDto.Reliability, userCount)
                    : _performanceGuesser.GetPerformanceProfile(applicationType, 1, createDto.Reliability, userCount); // Default to eMBB if not specified
                createDto.PacketLossRate = performanceProfileWithReliability.PacketLossRate;
                _logger.LogDebug("Applied calculated packet loss rate: {PacketLoss}% (estimated: {IsEstimated})", 
                    performanceProfileWithReliability.PacketLossRate, performanceProfileWithReliability.PacketLossEstimated);
            }
        }

        if (!createDto.Priority.HasValue)
        {
            createDto.Priority = adjustedPerformanceProfile.Priority;
            _logger.LogDebug("Applied priority: {Priority}", adjustedPerformanceProfile.Priority);
        }

        if (!createDto.Isolation.HasValue)
        {
            // Use IsolationLevelGuesser to determine the appropriate isolation level
            var guessedIsolationLevel = createDto.SliceServiceType.HasValue
                ? _isolationLevelGuesser.GuessIsolationLevel(
                    createDto.SliceServiceType.Value,
                    applicationType,
                    (int)(createDto.LatencyRequirementMs ?? 0),
                    (double)(createDto.Reliability ?? 0),
                    userCount)
                : _isolationLevelGuesser.GuessIsolationLevel(
                    1, // Default to eMBB if not specified
                    applicationType,
                    (int)(createDto.LatencyRequirementMs ?? 0),
                    (double)(createDto.Reliability ?? 0),
                    userCount);
            createDto.Isolation = guessedIsolationLevel;
            _logger.LogDebug("Applied isolation level: {Isolation}", guessedIsolationLevel);
        }

        if (!createDto.Scheduler.HasValue)
        {
            // Use SchedulerGuesser to determine the appropriate scheduler
            var finalSliceServiceType = createDto.SliceServiceType ?? 1; // Default to eMBB if not specified
            var fiveQi = 9; // Default 5QI if not specified (CreateNetworkSliceDto doesn't have FiveQi property)
            var latencyMs = (int)(createDto.LatencyRequirementMs ?? adjustedPerformanceProfile.LatencyMs);
            var reliabilityPercent = (double)(createDto.Reliability ?? adjustedPerformanceProfile.Reliability);
            
            createDto.Scheduler = _schedulerGuesser.GuessScheduler(
                finalSliceServiceType, 
                fiveQi, 
                latencyMs, 
                reliabilityPercent, 
                userCount, 
                applicationType);
            _logger.LogDebug("Applied scheduler: {Scheduler}", createDto.Scheduler);
        }

        _logger.LogInformation("Applied defaults for slice '{SliceName}' (SST={SliceServiceType}, AppType={ApplicationType}): GBR={Gbr}Kbps, MBR={Mbr}Kbps, BW={Bandwidth}MHz, Users={UserCount}, Latency={Latency}ms, Reliability={Reliability}%", 
            createDto.Name, createDto.SliceServiceType, applicationType, createDto.GbrKbps, createDto.MbrKbps, createDto.BandwidthMhz, userCount, createDto.LatencyRequirementMs, createDto.Reliability);
    }
} 