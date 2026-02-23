using SlicingApi.Models;

namespace SlicingApi.Services;

/// <summary>
/// Service for selecting NF instance counts based on slice type and application type
/// </summary>
public class NfInstanceSelector : INfInstanceSelector
{
    private readonly INfInstanceConfigLoader _configLoader;
    private readonly ILogger<NfInstanceSelector> _logger;

    public NfInstanceSelector(INfInstanceConfigLoader configLoader, ILogger<NfInstanceSelector> logger)
    {
        _configLoader = configLoader;
        _logger = logger;
    }

    /// <summary>
    /// Selects NF instance counts based on slice type and application type
    /// </summary>
    /// <param name="sliceType">Slice type (eMBB, URLLC, mMTC)</param>
    /// <param name="applicationType">Application type</param>
    /// <returns>Dictionary of NF instance counts</returns>
    public Dictionary<string, int> Select(string sliceType, string applicationType)
    {
        if (string.IsNullOrWhiteSpace(sliceType))
        {
            _logger.LogWarning("Slice type is null or empty, using defaults");
            return GetDefaultNfInstances();
        }

        if (string.IsNullOrWhiteSpace(applicationType))
        {
            _logger.LogWarning("Application type is null or empty, using defaults");
            return GetDefaultNfInstances();
        }

        var config = _configLoader.GetConfig();
        
        // Get the appropriate slice type dictionary
        Dictionary<string, NfInstances>? sliceTypeDict = sliceType.ToUpperInvariant() switch
        {
            "EMBB" => config.EMBB,
            "URLLC" => config.URLLC,
            "MMTC" => config.MMTC,
            _ => null
        };

        if (sliceTypeDict != null && sliceTypeDict.TryGetValue(applicationType, out var nfInstances))
        {
            _logger.LogDebug("Found matching configuration for {SliceType}+{ApplicationType}: AMF={AMF}, SMF={SMF}, UPF={UPF}", 
                sliceType, applicationType, nfInstances.AMF, nfInstances.SMF, nfInstances.UPF);
            
            return new Dictionary<string, int>
            {
                ["AMF"] = nfInstances.AMF,
                ["SMF"] = nfInstances.SMF,
                ["UPF"] = nfInstances.UPF
            };
        }

        _logger.LogDebug("No matching configuration found for {SliceType}+{ApplicationType}, using defaults", sliceType, applicationType);
        return GetDefaultNfInstances();
    }

    /// <summary>
    /// Gets default NF instance counts
    /// </summary>
    /// <returns>Dictionary of default NF instance counts</returns>
    private Dictionary<string, int> GetDefaultNfInstances()
    {
        return new Dictionary<string, int>
        {
            ["AMF"] = 1,
            ["SMF"] = 1,
            ["UPF"] = 1
        };
    }
} 