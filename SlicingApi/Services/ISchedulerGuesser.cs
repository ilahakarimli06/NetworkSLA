using SlicingApi.Models.Enums;

namespace SlicingApi.Services;

/// <summary>
/// Service for guessing the appropriate RAN scheduling algorithm based on slice QoS and traffic parameters
/// </summary>
public interface ISchedulerGuesser
{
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
    SchedulerAlgorithm GuessScheduler(
        int sliceServiceType,
        int fiveQi,
        int latencyMs,
        double reliabilityPercent,
        int estimatedUserCount,
        string applicationType);
} 