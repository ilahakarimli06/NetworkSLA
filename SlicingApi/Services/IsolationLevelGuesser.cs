using Microsoft.Extensions.Logging;
using SlicingApi.Models.Enums;

namespace SlicingApi.Services;

/// <summary>
/// Service for determining appropriate isolation levels for network slices based on technical requirements
/// </summary>
public class IsolationLevelGuesser : IIsolationLevelGuesser
{
    private readonly ILogger<IsolationLevelGuesser> _logger;

    public IsolationLevelGuesser(ILogger<IsolationLevelGuesser> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// Determines the appropriate isolation level for a slice based on technical requirements
    /// </summary>
    /// <param name="sliceServiceType">The slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="applicationType">The application type</param>
    /// <param name="latencyMs">Latency requirement in milliseconds</param>
    /// <param name="reliability">Reliability requirement as percentage (0-100)</param>
    /// <param name="estimatedUserCount">Estimated number of users</param>
    /// <param name="isMissionCritical">Whether the application is mission critical</param>
    /// <returns>The recommended isolation level</returns>
    public IsolationLevel GuessIsolationLevel(int sliceServiceType, string applicationType, int latencyMs, double reliability, int estimatedUserCount, bool isMissionCritical = false)
    {
        var (level, reason) = GuessIsolationLevelWithReason(sliceServiceType, applicationType, latencyMs, reliability, estimatedUserCount, isMissionCritical);
        
        _logger.LogDebug("Isolation level determined: {Level} - {Reason}", level, reason);
        
        return level;
    }

    /// <summary>
    /// Determines the appropriate isolation level with explanation for a slice based on technical requirements
    /// </summary>
    /// <param name="sliceServiceType">The slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="applicationType">The application type</param>
    /// <param name="latencyMs">Latency requirement in milliseconds</param>
    /// <param name="reliability">Reliability requirement as percentage (0-100)</param>
    /// <param name="estimatedUserCount">Estimated number of users</param>
    /// <param name="isMissionCritical">Whether the application is mission critical</param>
    /// <returns>Tuple containing the recommended isolation level and the reason for selection</returns>
    public (IsolationLevel level, string reason) GuessIsolationLevelWithReason(int sliceServiceType, string applicationType, int latencyMs, double reliability, int estimatedUserCount, bool isMissionCritical = false)
    {
        // Validate input parameters
        if (sliceServiceType < 1 || sliceServiceType > 3)
        {
            _logger.LogWarning("Invalid slice service type: {SliceServiceType}, defaulting to Soft isolation", sliceServiceType);
            return (IsolationLevel.Soft, "Invalid slice service type, defaulting to Soft isolation");
        }

        if (latencyMs < 0)
        {
            _logger.LogWarning("Invalid latency value: {LatencyMs}ms, defaulting to Soft isolation", latencyMs);
            return (IsolationLevel.Soft, "Invalid latency value, defaulting to Soft isolation");
        }

        if (reliability < 0 || reliability > 100)
        {
            _logger.LogWarning("Invalid reliability value: {Reliability}%, defaulting to Soft isolation", reliability);
            return (IsolationLevel.Soft, "Invalid reliability value, defaulting to Soft isolation");
        }

        if (estimatedUserCount < 0)
        {
            _logger.LogWarning("Invalid user count: {UserCount}, defaulting to Soft isolation", estimatedUserCount);
            return (IsolationLevel.Soft, "Invalid user count, defaulting to Soft isolation");
        }

        // Mission Critical Rule - Highest Priority
        if (isMissionCritical)
        {
            return (IsolationLevel.Hard, "Mission critical application requires dedicated resources for maximum reliability and performance");
        }

        // Service Type Specific Rules
        switch (sliceServiceType)
        {
            case 1: // eMBB (Enhanced Mobile Broadband)
                if (latencyMs <= 50 || reliability >= 99.9)
                {
                    return (IsolationLevel.Soft, $"eMBB with low latency ({latencyMs}ms ≤ 50ms) or high reliability ({reliability}% ≥ 99.9%) requires partial resource isolation");
                }
                if (estimatedUserCount >= 500_000)
                {
                    return (IsolationLevel.Shared, $"eMBB with massive user base ({estimatedUserCount:N0} users ≥ 500,000) requires shared resources for cost efficiency");
                }
                if (estimatedUserCount >= 100_000)
                {
                    return (IsolationLevel.Soft, $"eMBB with large user base ({estimatedUserCount:N0} users ≥ 100,000) requires partial resource isolation");
                }
                break;

            case 2: // URLLC (Ultra-Reliable Low-Latency Communications)
                if (latencyMs <= 5 && reliability >= 99.999)
                {
                    return (IsolationLevel.Hard, $"URLLC with ultra-low latency ({latencyMs}ms ≤ 5ms) and ultra-high reliability ({reliability}% ≥ 99.999%) requires dedicated resources");
                }
                if (latencyMs <= 20)
                {
                    return (IsolationLevel.Soft, $"URLLC with low latency ({latencyMs}ms ≤ 20ms) requires partial resource isolation");
                }
                if (estimatedUserCount >= 50_000)
                {
                    return (IsolationLevel.Soft, $"URLLC with large user base ({estimatedUserCount:N0} users ≥ 50,000) requires partial resource isolation");
                }
                break;

            case 3: // mMTC (Massive Machine Type Communications)
                if (estimatedUserCount >= 100_000)
                {
                    return (IsolationLevel.Shared, $"mMTC with massive connectivity ({estimatedUserCount:N0} users ≥ 100,000) requires shared resources for scalability");
                }
                if (estimatedUserCount >= 10_000)
                {
                    return (IsolationLevel.Soft, $"mMTC with large connectivity ({estimatedUserCount:N0} users ≥ 10,000) requires partial resource isolation");
                }
                if (latencyMs <= 100)
                {
                    return (IsolationLevel.Soft, $"mMTC with moderate latency ({latencyMs}ms ≤ 100ms) requires partial resource isolation");
                }
                break;
        }

        // Default rules based on service type and user count
        if (sliceServiceType == 3) // mMTC
        {
            if (estimatedUserCount >= 1_000)
            {
                return (IsolationLevel.Soft, $"mMTC default with moderate user base ({estimatedUserCount:N0} users ≥ 1,000) requires partial resource isolation");
            }
            return (IsolationLevel.Shared, "mMTC default isolation level for massive connectivity scenarios");
        }
        else if (sliceServiceType == 2) // URLLC
        {
            if (estimatedUserCount >= 1_000)
            {
                return (IsolationLevel.Soft, $"URLLC default with moderate user base ({estimatedUserCount:N0} users ≥ 1,000) requires partial resource isolation");
            }
            return (IsolationLevel.Hard, "URLLC default isolation level for critical communications");
        }
        else // eMBB or unknown
        {
            if (estimatedUserCount >= 10_000)
            {
                return (IsolationLevel.Soft, $"eMBB default with moderate user base ({estimatedUserCount:N0} users ≥ 10,000) requires partial resource isolation");
            }
            return (IsolationLevel.Soft, "Default isolation level for balanced performance and resource utilization");
        }
    }
} 