using SlicingApi.Models.Enums;

namespace SlicingApi.Services;

/// <summary>
/// Service for determining appropriate isolation levels for network slices based on technical requirements
/// </summary>
public interface IIsolationLevelGuesser
{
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
    IsolationLevel GuessIsolationLevel(int sliceServiceType, string applicationType, int latencyMs, double reliability, int estimatedUserCount, bool isMissionCritical = false);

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
    (IsolationLevel level, string reason) GuessIsolationLevelWithReason(int sliceServiceType, string applicationType, int latencyMs, double reliability, int estimatedUserCount, bool isMissionCritical = false);
} 