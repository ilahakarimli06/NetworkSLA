namespace SlicingApi.Services;

/// <summary>
/// Service for generating unique slice differentiators
/// </summary>
public interface ISliceDifferentiatorGenerator
{
    /// <summary>
    /// Generates a slice differentiator based on slice name and service type
    /// </summary>
    /// <param name="sliceName">The name of the slice</param>
    /// <param name="sliceServiceType">The service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <returns>A 6-character hexadecimal string</returns>
    /// <exception cref="ArgumentException">Thrown when slice name or service type is invalid</exception>
    Task<string> GenerateUniqueSliceDifferentiatorAsync(string sliceName, int sliceServiceType);
    
    /// <summary>
    /// Synchronous version for backward compatibility
    /// </summary>
    /// <param name="sliceName">The name of the slice</param>
    /// <param name="sliceServiceType">The service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <returns>A 6-character hexadecimal string</returns>
    string GenerateUniqueSliceDifferentiator(string sliceName, int sliceServiceType);
} 