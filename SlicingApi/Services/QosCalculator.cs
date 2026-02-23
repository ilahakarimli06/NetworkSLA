using System.Text.Json;
using SlicingApi.Models;

namespace SlicingApi.Services;

/// <summary>
/// Service for calculating QoS parameters based on application type and user count
/// </summary>
public class QosCalculator : IQosCalculator
{
    private readonly ComputedSliceProfiles? _computedProfiles;
    private readonly ILogger<QosCalculator> _logger;

    public QosCalculator(string jsonPath, ILogger<QosCalculator> logger)
    {
        _logger = logger;
        
        try
        {
            if (!File.Exists(jsonPath))
            {
                _logger.LogWarning("QoS profiles file not found at {JsonPath}", jsonPath);
                return;
            }

            var json = File.ReadAllText(jsonPath);
            _logger.LogDebug("Raw JSON content (first 500 chars): {JsonContent}", json.Substring(0, Math.Min(500, json.Length)));
            
            // Load computed slice profiles
            try
            {
                _logger.LogDebug("Attempting to deserialize JSON from {JsonPath}", jsonPath);
                
                // First, try to deserialize as a simple object to see the structure
                var jsonDoc = JsonDocument.Parse(json);
                _logger.LogDebug("JSON root element name: {RootName}", jsonDoc.RootElement.ValueKind);
                
                if (jsonDoc.RootElement.TryGetProperty("computed_slice_profiles", out var computedProfilesElement))
                {
                    _logger.LogDebug("Found computed_slice_profiles property");
                    if (computedProfilesElement.TryGetProperty("secure_communication", out var secureCommElement))
                    {
                        _logger.LogDebug("Found secure_communication in computed_slice_profiles");
                        if (secureCommElement.TryGetProperty("eMBB", out var embbElement))
                        {
                            _logger.LogDebug("Found eMBB in secure_communication");
                            if (embbElement.TryGetProperty("gbr_kbps", out var gbrElement))
                            {
                                _logger.LogDebug("Found gbr_kbps in eMBB: {GbrValue}", gbrElement.GetInt32());
                            }
                        }
                    }
                }
                
                _computedProfiles = JsonSerializer.Deserialize<ComputedSliceProfiles>(json);
                
                if (_computedProfiles == null)
                {
                    _logger.LogError("Deserialization returned null for {JsonPath}", jsonPath);
                }
                else if (_computedProfiles.Profiles == null)
                {
                    _logger.LogError("Deserialization succeeded but Profiles is null for {JsonPath}", jsonPath);
                }
                else
                {
                    _logger.LogInformation("Successfully loaded {Count} application types from {JsonPath}: {ApplicationTypes}", 
                        _computedProfiles.Profiles.Count, jsonPath, string.Join(", ", _computedProfiles.Profiles.Keys));
                    
                    // Debug: Check if secure_communication exists
                    if (_computedProfiles.Profiles.ContainsKey("secure_communication"))
                    {
                        var secureComm = _computedProfiles.Profiles["secure_communication"];
                        _logger.LogDebug("secure_communication found with {Count} slice types: {SliceTypes}", 
                            secureComm.Count, string.Join(", ", secureComm.Keys));
                        
                        if (secureComm.ContainsKey("eMBB"))
                        {
                            var embb = secureComm["eMBB"];
                            _logger.LogDebug("secure_communication.eMBB: GBR={Gbr}Kbps, MBR={Mbr}Kbps", 
                                embb.GbrKbps, embb.MbrKbps);
                        }
                    }
                    else
                    {
                        _logger.LogWarning("secure_communication not found in loaded profiles");
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to load computed slice profiles from {JsonPath}", jsonPath);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error loading QoS profiles from {JsonPath}", jsonPath);
        }
    }

    /// <summary>
    /// Calculates QoS parameters for given application type and user count
    /// </summary>
    /// <param name="applicationType">Application type (e.g., "hd_video", "cloud_gaming")</param>
    /// <param name="userCount">Number of users</param>
    /// <returns>Tuple of (gbr, mbr, bandwidth)</returns>
    public (int gbr, int mbr, decimal bandwidth) Calculate(string applicationType, int userCount)
    {
        // Default to eMBB (slice service type 1) for backward compatibility
        return Calculate(applicationType, userCount, 1);
    }

    /// <summary>
    /// Calculates QoS parameters for given application type, slice service type, and user count
    /// </summary>
    /// <param name="applicationType">Application type (e.g., "hd_video", "cloud_gaming")</param>
    /// <param name="userCount">Number of users</param>
    /// <param name="sliceServiceType">Slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <returns>Tuple of (gbr, mbr, bandwidth)</returns>
    public (int gbr, int mbr, decimal bandwidth) Calculate(string applicationType, int userCount, int sliceServiceType)
    {
        if (userCount <= 0)
        {
            _logger.LogWarning("Invalid user count: {UserCount}, using 1", userCount);
            userCount = 1;
        }

        // Limit user count to prevent overflow and unrealistic results
        const int maxUserCount = 1000000; // 1 million users max
        if (userCount > maxUserCount)
        {
            _logger.LogWarning("User count {UserCount} exceeds maximum limit {MaxUserCount}, capping to maximum", userCount, maxUserCount);
            userCount = maxUserCount;
        }

        // Convert slice service type to string for JSON lookup
        var sliceTypeString = sliceServiceType switch
        {
            1 => "eMBB",
            2 => "URLLC", 
            3 => "mMTC",
            _ => "eMBB" // Default to eMBB
        };

        _logger.LogDebug("QosCalculator.Calculate called with: ApplicationType={ApplicationType}, UserCount={UserCount}, SliceServiceType={SliceServiceType}, SliceTypeString={SliceTypeString}", 
            applicationType, userCount, sliceServiceType, sliceTypeString);

        // Debug: Check if _computedProfiles is loaded
        if (_computedProfiles == null)
        {
            _logger.LogError("_computedProfiles is null - JSON file not loaded properly");
        }
        else if (_computedProfiles.Profiles == null)
        {
            _logger.LogError("_computedProfiles.Profiles is null - JSON structure is invalid");
        }
        else
        {
            _logger.LogDebug("_computedProfiles.Profiles contains {Count} application types: {ApplicationTypes}", 
                _computedProfiles.Profiles.Count, string.Join(", ", _computedProfiles.Profiles.Keys));
            
            if (_computedProfiles.Profiles.ContainsKey(applicationType))
            {
                var appProfiles = _computedProfiles.Profiles[applicationType];
                _logger.LogDebug("Application type '{ApplicationType}' found with {Count} slice types: {SliceTypes}", 
                    applicationType, appProfiles.Count, string.Join(", ", appProfiles.Keys));
                
                if (appProfiles.ContainsKey(sliceTypeString))
                {
                    var profile = appProfiles[sliceTypeString];
                    
                    // Check for potential overflow before calculation
                    if (profile.GbrKbps > 0 && userCount > int.MaxValue / profile.GbrKbps)
                    {
                        _logger.LogWarning("GBR calculation would overflow: {GbrKbps} * {UserCount} > {MaxInt}", profile.GbrKbps, userCount, int.MaxValue);
                        return (int.MaxValue, int.MaxValue, 1000m); // Return max values
                    }
                    
                    if (profile.MbrKbps > 0 && userCount > int.MaxValue / profile.MbrKbps)
                    {
                        _logger.LogWarning("MBR calculation would overflow: {MbrKbps} * {UserCount} > {MaxInt}", profile.MbrKbps, userCount, int.MaxValue);
                        return (int.MaxValue, int.MaxValue, 1000m); // Return max values
                    }
                    
                    var totalGbr = profile.GbrKbps * userCount;
                    var totalMbr = profile.MbrKbps * userCount;
                    var bandwidth = Math.Round(totalMbr / 1000m / (decimal)profile.SpectralEfficiency, 2);
                    
                    // Validate results
                    if (totalGbr < 0 || totalMbr < 0 || bandwidth < 0)
                    {
                        _logger.LogWarning("Negative values calculated: GBR={Gbr}, MBR={Mbr}, BW={Bandwidth}", totalGbr, totalMbr, bandwidth);
                        return (1000, 5000, 2.0m); // Return safe defaults
                    }
                    
                    _logger.LogDebug("Auto-detection (computed profiles): Calculated QoS for {ApplicationType} + {SliceType} with {UserCount} users: GBR={Gbr}Kbps, MBR={Mbr}Kbps, BW={Bandwidth}MHz", 
                        applicationType, sliceTypeString, userCount, totalGbr, totalMbr, bandwidth);
                    
                    return (totalGbr, totalMbr, bandwidth);
                }
                else
                {
                    _logger.LogWarning("Slice type '{SliceType}' not found for application type '{ApplicationType}'", sliceTypeString, applicationType);
                }
            }
            else
            {
                _logger.LogWarning("Application type '{ApplicationType}' not found in computed profiles", applicationType);
            }
        }

        // If computed profiles not found, use hardcoded defaults
        _logger.LogWarning("Application type '{ApplicationType}' not found in computed profiles, using hardcoded defaults", applicationType);
        
        // Check for potential overflow before calculation
        if (userCount > int.MaxValue / 1000)
        {
            _logger.LogWarning("GBR calculation would overflow: 1000 * {UserCount} > {MaxInt}", userCount, int.MaxValue);
            return (int.MaxValue, int.MaxValue, 1000m);
        }
        
        if (userCount > int.MaxValue / 5000)
        {
            _logger.LogWarning("MBR calculation would overflow: 5000 * {UserCount} > {MaxInt}", userCount, int.MaxValue);
            return (int.MaxValue, int.MaxValue, 1000m);
        }
        
        var defaultGbr = 1000 * userCount;
        var defaultMbr = 5000 * userCount;
        var defaultBandwidth = Math.Round(defaultMbr / 1000m / 2.5m, 2);
        
        // Validate results
        if (defaultGbr < 0 || defaultMbr < 0 || defaultBandwidth < 0)
        {
            _logger.LogWarning("Negative values calculated: GBR={Gbr}, MBR={Mbr}, BW={Bandwidth}", defaultGbr, defaultMbr, defaultBandwidth);
            return (1000, 5000, 2.0m);
        }
        
        _logger.LogDebug("Auto-detection (hardcoded defaults): Calculated QoS for {ApplicationType} + SST {SliceServiceType} with {UserCount} users: GBR={Gbr}Kbps, MBR={Mbr}Kbps, BW={Bandwidth}MHz", 
            applicationType, sliceServiceType, userCount, defaultGbr, defaultMbr, defaultBandwidth);
        
        return (defaultGbr, defaultMbr, defaultBandwidth);
    }

    /// <summary>
    /// Gets available application types
    /// </summary>
    /// <returns>List of available application types</returns>
    public IEnumerable<string> GetAvailableApplicationTypes()
    {
        if (_computedProfiles?.Profiles != null)
        {
            return _computedProfiles.Profiles.Keys;
        }
        
        return new List<string> { "generic" };
    }
} 