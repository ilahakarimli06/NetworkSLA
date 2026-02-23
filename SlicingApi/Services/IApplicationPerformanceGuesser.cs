namespace SlicingApi.Services;

/// <summary>
/// Interface for guessing application-specific performance requirements
/// </summary>
public interface IApplicationPerformanceGuesser
{
    /// <summary>
    /// Gets performance profile for application type and slice service type
    /// </summary>
    /// <param name="applicationType">Application type</param>
    /// <param name="sliceServiceType">Slice service type</param>
    /// <param name="userCount">Number of users (optional, for priority adjustment)</param>
    /// <returns>Performance profile</returns>
    ApplicationPerformanceProfile GetPerformanceProfile(string applicationType, int sliceServiceType, int userCount = 0);

    /// <summary>
    /// Gets performance profile for application type and slice service type with optional reliability override
    /// </summary>
    /// <param name="applicationType">Application type</param>
    /// <param name="sliceServiceType">Slice service type</param>
    /// <param name="reliability">Optional reliability override</param>
    /// <param name="userCount">Number of users (optional, for priority adjustment)</param>
    /// <returns>Performance profile</returns>
    ApplicationPerformanceProfile GetPerformanceProfile(string applicationType, int sliceServiceType, decimal? reliability, int userCount = 0);

    /// <summary>
    /// Predicts performance requirements and NF instance counts for a slice
    /// </summary>
    /// <param name="sliceType">Slice type (eMBB, URLLC, mMTC)</param>
    /// <param name="sliceDifferentiator">Slice differentiator</param>
    /// <param name="applicationType">Application type</param>
    /// <returns>Performance profile with NF instance counts</returns>
    ApplicationPerformanceProfile Predict(string sliceType, string sliceDifferentiator, string applicationType);
} 