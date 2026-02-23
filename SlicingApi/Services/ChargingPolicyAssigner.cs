using SlicingApi.Models.Enums;
using SlicingApi.Models.Options;
using SlicingApi.Repositories;
using Microsoft.Extensions.Options;

namespace SlicingApi.Services;

/// <summary>
/// Configuration-driven automatic charging policy assignment
/// </summary>
public class ChargingPolicyAssigner : IChargingPolicyAssigner
{
    private readonly INetworkSliceRepository _networkSliceRepository;
    private readonly ISlaProfileRepository _slaProfileRepository;
    private readonly ISlaObjectiveRepository _slaObjectiveRepository;
    private readonly ChargingPolicyRulesOptions _rulesOptions;
    private readonly ILogger<ChargingPolicyAssigner> _logger;

    public ChargingPolicyAssigner(
        INetworkSliceRepository networkSliceRepository,
        ISlaProfileRepository slaProfileRepository,
        ISlaObjectiveRepository slaObjectiveRepository,
        IOptions<ChargingPolicyRulesOptions> rulesOptions,
        ILogger<ChargingPolicyAssigner> logger)
    {
        _networkSliceRepository = networkSliceRepository;
        _slaProfileRepository = slaProfileRepository;
        _slaObjectiveRepository = slaObjectiveRepository;
        _rulesOptions = rulesOptions.Value;
        _logger = logger;
    }

    /// <summary>
    /// Configuration-driven charging policy assignment based on scoring system
    /// </summary>
    /// <param name="sliceId">Network slice ID</param>
    /// <param name="sliceServiceType">Slice Service Type (1: eMBB, 2: URLLC, 3: mMTC)</param>
    /// <param name="priority">Priority level</param>
    /// <param name="isolation">Isolation level</param>
    /// <param name="trafficProfile">Traffic profile</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Assigned charging policy</returns>
    public async Task<ChargingPolicyType> AssignChargingPolicyAsync(Guid sliceId, int sliceServiceType, PriorityLevel priority, IsolationLevel isolation, TrafficProfile trafficProfile, CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogDebug("Assigning charging policy for slice {SliceId} with service type {SliceServiceType}, priority {Priority}, isolation {Isolation}, traffic profile {TrafficProfile}", 
                sliceId, sliceServiceType, priority, isolation, trafficProfile);

            // Step 1: Load all rules (don't filter early)
            var allRules = _rulesOptions.Rules.ToList();
            if (!allRules.Any())
            {
                _logger.LogDebug("No rules configured, using default policy: {DefaultPolicy}", _rulesOptions.DefaultPolicy);
                return _rulesOptions.DefaultPolicy;
            }

            // Step 2: Fetch SLA data for metric evaluation
            Dictionary<string, decimal> metricsDict = new();
            try
            {
                // Get the slice first, then use its SlaProfileId
                var slice = await _networkSliceRepository.GetByIdAsync(sliceId, cancellationToken);
                if (slice?.SlaProfileId != null)
                {
                    var slaProfile = await _slaProfileRepository.GetByIdAsync(slice.SlaProfileId.Value, cancellationToken);
                    if (slaProfile != null)
                    {
                        var slaObjectives = await _slaObjectiveRepository.GetBySlaProfileIdAsync(slaProfile.Id, cancellationToken);
                        metricsDict = BuildMetricsDictionary(slaObjectives);
                        _logger.LogDebug("Loaded {MetricCount} metrics for slice {SliceId}", metricsDict.Count, sliceId);
                    }
                }
                else
                {
                    _logger.LogDebug("No SLA profile assigned to slice {SliceId}", sliceId);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to load SLA data for slice {SliceId}, continuing with slice-type rules only", sliceId);
            }

            // Step 3: Calculate matching score for each rule
            var ruleScores = new List<RuleScore>();
            for (int i = 0; i < allRules.Count; i++)
            {
                var rule = allRules[i];
                var score = CalculateRuleScore(rule, sliceServiceType, priority, isolation, trafficProfile, metricsDict);
                
                if (score > 0)
                {
                    ruleScores.Add(new RuleScore
                    {
                        Rule = rule,
                        Score = score,
                        ConfigurationOrder = i // Lower index = higher priority for ties
                    });
                    
                    _logger.LogDebug("Rule {Index}: {Score} points - SliceType:{SliceType}, Priority:{Priority}, Isolation:{Isolation}, TrafficProfile:{TrafficProfile}, Metric:{Metric}", 
                        i, score, rule.SliceServiceType, rule.Priority, rule.Isolation, rule.TrafficProfile, rule.MetricName);
                }
            }

            // Step 4: Find highest scoring rule(s)
            if (!ruleScores.Any())
            {
                _logger.LogDebug("No rules matched for slice {SliceId}, using default policy: {DefaultPolicy}", sliceId, _rulesOptions.DefaultPolicy);
                return _rulesOptions.DefaultPolicy;
            }

            // Step 5: Select best rule (highest score, then earliest in configuration)
            var bestRule = ruleScores
                .OrderByDescending(rs => rs.Score)                    // Highest score first
                .ThenBy(rs => rs.ConfigurationOrder)                  // Then by configuration order
                .First();

            _logger.LogInformation("Selected rule with score {Score} (config order {Order}): {Policy} for slice {SliceId}", 
                bestRule.Score, bestRule.ConfigurationOrder, bestRule.Rule.Policy, sliceId);

            return bestRule.Rule.Policy;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error assigning charging policy for slice {SliceId}, using default policy", sliceId);
            return _rulesOptions.DefaultPolicy;
        }
    }

    /// <summary>
    /// Configuration-driven charging policy assignment with fallback SLA profile ID (for new slices)
    /// Uses the same scoring system as the main method
    /// </summary>
    /// <param name="sliceId">Network slice ID</param>
    /// <param name="sliceServiceType">Slice Service Type (1: eMBB, 2: URLLC, 3: mMTC)</param>
    /// <param name="slaProfileId">Fallback SLA profile ID when slice isn't saved yet</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Assigned charging policy</returns>
    public async Task<ChargingPolicyType> AssignChargingPolicyAsync(Guid sliceId, int sliceServiceType, Guid? slaProfileId, CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogDebug("Assigning charging policy for slice {SliceId} with service type {SliceServiceType} and fallback SLA profile {SlaProfileId}", 
                sliceId, sliceServiceType, slaProfileId);

            // Step 1: Load all rules (same as main method)
            var allRules = _rulesOptions.Rules.ToList();
            if (!allRules.Any())
            {
                _logger.LogDebug("No rules configured, using default policy: {DefaultPolicy}", _rulesOptions.DefaultPolicy);
                return _rulesOptions.DefaultPolicy;
            }

            // Step 2: Try to fetch SLA data - more flexible approach for new slices
            Dictionary<string, decimal> metricsDict = new();
            Models.SlaProfile? slaProfile = null;
            
            try
            {
                // First try to get the slice and its SLA profile
                var slice = await _networkSliceRepository.GetByIdAsync(sliceId, cancellationToken);
                if (slice?.SlaProfileId != null)
                {
                    slaProfile = await _slaProfileRepository.GetByIdAsync(slice.SlaProfileId.Value, cancellationToken);
                }
                // If no profile from slice, try the fallback SLA profile ID
                else if (slaProfileId.HasValue)
                {
                    slaProfile = await _slaProfileRepository.GetByIdAsync(slaProfileId.Value, cancellationToken);
                }
            }
            catch
            {
                _logger.LogDebug("Slice {SliceId} not yet saved, slice-type rules will be prioritized", sliceId);
            }

            if (slaProfile != null)
            {
                try
                {
                    var slaObjectives = await _slaObjectiveRepository.GetBySlaProfileIdAsync(slaProfile.Id, cancellationToken);
                    metricsDict = BuildMetricsDictionary(slaObjectives);
                    _logger.LogDebug("Loaded {MetricCount} metrics for slice {SliceId}", metricsDict.Count, sliceId);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to load SLA objectives for profile {SlaProfileId}", slaProfile.Id);
                }
            }
            else
            {
                _logger.LogDebug("No SLA profile found for slice {SliceId}, fallback SLA profile: {SlaProfileId}", sliceId, slaProfileId);
            }

            // Step 3: Calculate matching score for each rule (same scoring system)
            var ruleScores = new List<RuleScore>();
            for (int i = 0; i < allRules.Count; i++)
            {
                var rule = allRules[i];
                // Note: For fallback method, we don't have slice properties, so we use defaults
                var score = CalculateRuleScore(rule, sliceServiceType, PriorityLevel.Level3, IsolationLevel.Soft, TrafficProfile.eMBB, metricsDict);
                
                if (score > 0)
                {
                    ruleScores.Add(new RuleScore
                    {
                        Rule = rule,
                        Score = score,
                        ConfigurationOrder = i
                    });
                    
                    _logger.LogDebug("Rule {Index}: {Score} points - SliceType:{SliceType}, Metric:{Metric}", 
                        i, score, rule.SliceServiceType, rule.MetricName);
                }
            }

            // Step 4: Select best rule or return default
            if (!ruleScores.Any())
            {
                _logger.LogDebug("No rules matched for slice {SliceId}, using default policy: {DefaultPolicy}", sliceId, _rulesOptions.DefaultPolicy);
                return _rulesOptions.DefaultPolicy;
            }

            var bestRule = ruleScores
                .OrderByDescending(rs => rs.Score)
                .ThenBy(rs => rs.ConfigurationOrder)
                .First();

            _logger.LogInformation("Selected rule with score {Score} (config order {Order}): {Policy} for slice {SliceId}", 
                bestRule.Score, bestRule.ConfigurationOrder, bestRule.Rule.Policy, sliceId);

            return bestRule.Rule.Policy;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error assigning charging policy for slice {SliceId}, using default policy", sliceId);
            return _rulesOptions.DefaultPolicy;
        }
    }



    /// <summary>
    /// Calculates the matching score for a rule against slice type and metrics
    /// </summary>
    /// <param name="rule">Rule to evaluate</param>
    /// <param name="sliceServiceType">Actual slice service type</param>
    /// <param name="priority">Actual priority level</param>
    /// <param name="isolation">Actual isolation level</param>
    /// <param name="trafficProfile">Actual traffic profile</param>
    /// <param name="metricsDict">Available metrics dictionary</param>
    /// <returns>Matching score (0 = no match, 1+ = match strength)</returns>
    private int CalculateRuleScore(ChargingPolicyRule rule, int sliceServiceType, PriorityLevel priority, IsolationLevel isolation, TrafficProfile trafficProfile, Dictionary<string, decimal> metricsDict)
    {
        int score = 0;

        // +1 point for SliceServiceType match
        if (rule.SliceServiceType.HasValue && rule.SliceServiceType.Value == sliceServiceType)
        {
            score += 1;
            _logger.LogTrace("Rule SliceServiceType match: {SliceServiceType} → +1 point", sliceServiceType);
        }

        // +1 point for Priority match
        if (rule.Priority.HasValue && rule.Priority.Value == priority)
        {
            score += 1;
            _logger.LogTrace("Rule Priority match: {Priority} → +1 point", priority);
        }

        // +1 point for Isolation match
        if (rule.Isolation.HasValue && rule.Isolation.Value == isolation)
        {
            score += 1;
            _logger.LogTrace("Rule Isolation match: {Isolation} → +1 point", isolation);
        }

        // +1 point for TrafficProfile match
        if (rule.TrafficProfile.HasValue && rule.TrafficProfile.Value == trafficProfile)
        {
            score += 1;
            _logger.LogTrace("Rule TrafficProfile match: {TrafficProfile} → +1 point", trafficProfile);
        }

        // +1 point for MetricFilter match (if rule has metric filter and it evaluates to true)
        if (rule.HasMetricFilter && !string.IsNullOrEmpty(rule.MetricName))
        {
            if (metricsDict.TryGetValue(rule.MetricName, out var metricValue))
            {
                if (rule.Evaluate(metricValue))
                {
                    score += 1;
                    _logger.LogTrace("Rule MetricFilter match: {MetricName} {Operator} {Value} (actual: {Actual}) → +1 point", 
                        rule.MetricName, rule.Operator, rule.Value, metricValue);
                }
                else
                {
                    _logger.LogTrace("Rule MetricFilter no match: {MetricName} {Operator} {Value} (actual: {Actual}) → 0 points", 
                        rule.MetricName, rule.Operator, rule.Value, metricValue);
                }
            }
            else
            {
                _logger.LogTrace("Rule MetricFilter missing metric: {MetricName} → 0 points", rule.MetricName);
            }
        }

        return score;
    }

    /// <summary>
    /// Builds a dictionary of metric names to values from SLA objectives
    /// </summary>
    /// <param name="slaObjectives">SLA objectives collection</param>
    /// <returns>Dictionary mapping metric names to their values</returns>
    private static Dictionary<string, decimal> BuildMetricsDictionary(IEnumerable<Models.SlaObjective> slaObjectives)
    {
        var metricsDict = new Dictionary<string, decimal>(StringComparer.OrdinalIgnoreCase);

        foreach (var objective in slaObjectives)
        {
            // Map SLA objective properties to metric names used in configuration
            var metricName = objective.MetricName?.ToLowerInvariant();
            if (string.IsNullOrEmpty(metricName))
                continue;

            // Normalize metric names to match configuration expectations
            var normalizedName = NormalizeMetricName(metricName);
            if (!string.IsNullOrEmpty(normalizedName))
            {
                metricsDict[normalizedName] = objective.TargetValue;
            }
        }

        return metricsDict;
    }

    /// <summary>
    /// Normalizes metric names to match configuration expectations
    /// </summary>
    /// <param name="metricName">Original metric name</param>
    /// <returns>Normalized metric name</returns>
    private static string NormalizeMetricName(string metricName)
    {
        return metricName.ToLowerInvariant() switch
        {
            "gbr" or "guaranteedbitrate" or "gbr_kbps" => "gbr_kbps",
            "latency" or "latencyrequirement" or "latency_ms" => "latency_requirement_ms",
            "reliability" or "reliability_percent" => "reliability",
            "bandwidth" or "bandwidth_mhz" => "bandwidth_mhz",
            "throughput" or "throughput_mbps" => "throughput_mbps",
            "packetloss" or "packet_loss_rate" => "packet_loss_rate",
            _ => metricName
                 };
     }
}

/// <summary>
/// Helper class to track rule evaluation results for scoring
/// </summary>
internal class RuleScore
{
    /// <summary>
    /// The charging policy rule
    /// </summary>
    public required ChargingPolicyRule Rule { get; init; }

    /// <summary>
    /// Calculated matching score for this rule
    /// </summary>
    public int Score { get; init; }

    /// <summary>
    /// Position in configuration (used for tie-breaking)
    /// </summary>
    public int ConfigurationOrder { get; init; }
} 