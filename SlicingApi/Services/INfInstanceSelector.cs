namespace SlicingApi.Services;

/// <summary>
/// Interface for selecting NF instance counts based on slice type and application type
/// </summary>
public interface INfInstanceSelector
{
    /// <summary>
    /// Selects NF instance counts based on slice type and application type
    /// </summary>
    /// <param name="sliceType">Slice type (eMBB, URLLC, mMTC)</param>
    /// <param name="applicationType">Application type</param>
    /// <returns>Dictionary of NF instance counts</returns>
    Dictionary<string, int> Select(string sliceType, string applicationType);
} 