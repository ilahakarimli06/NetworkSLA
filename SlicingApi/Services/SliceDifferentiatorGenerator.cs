namespace SlicingApi.Services;

/// <summary>
/// Service for generating unique slice differentiators
/// </summary>
public class SliceDifferentiatorGenerator : ISliceDifferentiatorGenerator
{
    private readonly ILogger<SliceDifferentiatorGenerator> _logger;

    public SliceDifferentiatorGenerator(ILogger<SliceDifferentiatorGenerator> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// Generates a slice differentiator based on slice name and service type
    /// </summary>
    /// <param name="sliceName">The name of the slice</param>
    /// <param name="sliceServiceType">The service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <returns>A 6-character hexadecimal string</returns>
    /// <exception cref="ArgumentException">Thrown when slice name or service type is invalid</exception>
    public Task<string> GenerateUniqueSliceDifferentiatorAsync(string sliceName, int sliceServiceType)
    {
        if (string.IsNullOrWhiteSpace(sliceName))
        {
            throw new ArgumentException("Slice name is required.");
        }

        if (sliceServiceType <= 0 || sliceServiceType > 255)
        {
            throw new ArgumentException("Slice service type must be between 1 and 255.");
        }

        // Validate slice service type values according to 3GPP standards
        if (sliceServiceType != 1 && sliceServiceType != 2 && sliceServiceType != 3)
        {
            throw new ArgumentException("Slice service type must be 1 (eMBB), 2 (URLLC), or 3 (mMTC).");
        }

        // Generate base hash from slice name and service type
        string input = $"{sliceName.ToLowerInvariant()}_{sliceServiceType}";
        int hash = 0;
        
        foreach (var c in input)
        {
            hash = ((hash << 5) - hash) + c;
            hash = hash & hash; // Convert to 32-bit integer
        }

        string differentiator = Math.Abs(hash).ToString("X").PadLeft(6, '0').Substring(0, 6);

        _logger.LogInformation("Generated slice differentiator: {Differentiator} for slice: {SliceName}, service type: {SliceServiceType}", 
            differentiator, sliceName, sliceServiceType);

        return Task.FromResult(differentiator);
    }

    /// <summary>
    /// Synchronous version for backward compatibility
    /// </summary>
    public string GenerateUniqueSliceDifferentiator(string sliceName, int sliceServiceType)
    {
        if (string.IsNullOrWhiteSpace(sliceName))
        {
            throw new ArgumentException("Slice name is required.");
        }

        if (sliceServiceType <= 0 || sliceServiceType > 255)
        {
            throw new ArgumentException("Slice service type must be between 1 and 255.");
        }

        // Validate slice service type values according to 3GPP standards
        if (sliceServiceType != 1 && sliceServiceType != 2 && sliceServiceType != 3)
        {
            throw new ArgumentException("Slice service type must be 1 (eMBB), 2 (URLLC), or 3 (mMTC).");
        }

        // Generate base hash from slice name and service type
        string input = $"{sliceName.ToLowerInvariant()}_{sliceServiceType}";
        int hash = 0;
        
        foreach (var c in input)
        {
            hash = ((hash << 5) - hash) + c;
            hash = hash & hash; // Convert to 32-bit integer
        }

        string differentiator = Math.Abs(hash).ToString("X").PadLeft(6, '0').Substring(0, 6);

        _logger.LogInformation("Generated slice differentiator: {Differentiator} for slice: {SliceName}, service type: {SliceServiceType}", 
            differentiator, sliceName, sliceServiceType);

        return differentiator;
    }
} 