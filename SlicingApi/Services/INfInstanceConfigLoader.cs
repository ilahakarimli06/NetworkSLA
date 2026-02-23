using SlicingApi.Models;

namespace SlicingApi.Services;

/// <summary>
/// Interface for loading NF instance configuration from JSON file
/// </summary>
public interface INfInstanceConfigLoader
{
    /// <summary>
    /// Gets the loaded NF configuration
    /// </summary>
    /// <returns>NF configuration object</returns>
    SliceNfConfig GetConfig();
} 