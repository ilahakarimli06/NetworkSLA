using SlicingApi.Models.Enums;
using Microsoft.Extensions.Logging;

namespace SlicingApi.Services;

/// <summary>
/// Service for guessing the appropriate RAN scheduling algorithm based on slice QoS and traffic parameters
/// </summary>
public class SchedulerGuesser : ISchedulerGuesser
{
    private readonly ILogger<SchedulerGuesser> _logger;

    public SchedulerGuesser(ILogger<SchedulerGuesser> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// Chooses the RAN scheduling algorithm based on slice QoS and traffic parameters.
    /// </summary>
    /// <param name="sliceServiceType">The slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="fiveQi">5G QoS Identifier (1-9, 65-70, 75, 79-80, 82-84)</param>
    /// <param name="latencyMs">Latency requirement in milliseconds</param>
    /// <param name="reliabilityPercent">Reliability requirement as percentage (0-100)</param>
    /// <param name="estimatedUserCount">Estimated number of users for this slice</param>
    /// <param name="applicationType">Application type (e.g., "generic", "videoStreaming", "cloudGaming", "iot")</param>
    /// <returns>The recommended scheduling algorithm</returns>
    public SchedulerAlgorithm GuessScheduler(
        int sliceServiceType,
        int fiveQi,
        int latencyMs,
        double reliabilityPercent,
        int estimatedUserCount,
        string applicationType)
    {
        _logger.LogDebug("Guessing scheduler for SST={SliceServiceType}, 5QI={FiveQi}, Latency={LatencyMs}ms, Reliability={ReliabilityPercent}%, Users={UserCount}, AppType={ApplicationType}",
            sliceServiceType, fiveQi, latencyMs, reliabilityPercent, estimatedUserCount, applicationType);

        // Rule 1: URLLC or 5QI=82 or ultra-low latency or ultra-high reliability
        // WeightedRoundRobin for critical applications requiring deterministic performance
        if (sliceServiceType == 2 || fiveQi == 82 || (latencyMs <= 5 && reliabilityPercent >= 99.999))
        {
            _logger.LogInformation("Selected WeightedRoundRobin: URLLC/5QI82/ultra-low latency AND ultra-high reliability detected");
            return SchedulerAlgorithm.WeightedRoundRobin;
        }

        // Rule 2: eMBB + GBR flows (5QI between 1–4)
        // WeightedRoundRobin for guaranteed bit rate flows in eMBB scenarios
        if (sliceServiceType == 1 && fiveQi >= 1 && fiveQi <= 4)
        {
            _logger.LogInformation("Selected WeightedRoundRobin: eMBB with GBR flows (5QI {FiveQi})", fiveQi);
            return SchedulerAlgorithm.WeightedRoundRobin;
        }

        // Rule 3: mMTC or massive IoT
        // RoundRobin for massive connectivity scenarios with many users
        if (sliceServiceType == 3 || estimatedUserCount >= 100_000)
        {
            _logger.LogInformation("Selected RoundRobin: mMTC/massive IoT with {UserCount} users", estimatedUserCount);
            return SchedulerAlgorithm.RoundRobin;
        }

        // Rule 4: All other cases
        // ProportionalFair for balanced performance and fairness
        _logger.LogInformation("Selected ProportionalFair: default case for balanced performance");
        return SchedulerAlgorithm.ProportionalFair;
    }
} 