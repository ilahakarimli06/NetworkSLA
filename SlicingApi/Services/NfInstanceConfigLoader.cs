using System.Text.Json;
using SlicingApi.Models;

namespace SlicingApi.Services;

/// <summary>
/// Service for loading NF instance configuration from JSON file
/// </summary>
public class NfInstanceConfigLoader : INfInstanceConfigLoader
{
    private readonly SliceNfConfig _config;
    private readonly ILogger<NfInstanceConfigLoader> _logger;

    public NfInstanceConfigLoader(string jsonPath, ILogger<NfInstanceConfigLoader> logger)
    {
        _logger = logger;
        
        try
        {
            if (!File.Exists(jsonPath))
            {
                _logger.LogError("NF configuration file not found at: {JsonPath}", jsonPath);
                _config = new SliceNfConfig();
                return;
            }
            
            var json = File.ReadAllText(jsonPath);
            var options = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            };
            
            _config = JsonSerializer.Deserialize<SliceNfConfig>(json, options) ?? new SliceNfConfig();
            
            var totalConfigs = (_config.EMBB?.Count ?? 0) + (_config.URLLC?.Count ?? 0) + (_config.MMTC?.Count ?? 0);
            _logger.LogInformation("Loaded NF configuration with {TotalConfigs} total configurations", totalConfigs);
            _logger.LogDebug("Loaded configurations - EMBB: {EMBBCount}, URLLC: {URLLCCount}, MMTC: {MMTCCount}", 
                _config.EMBB?.Count ?? 0, _config.URLLC?.Count ?? 0, _config.MMTC?.Count ?? 0);
        }
        catch (JsonException jsonEx)
        {
            _logger.LogError(jsonEx, "JSON deserialization error: {Message}", jsonEx.Message);
            _config = new SliceNfConfig();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to load NF configuration from {JsonPath}", jsonPath);
            _config = new SliceNfConfig();
        }
    }

    /// <summary>
    /// Gets the loaded NF configuration
    /// </summary>
    /// <returns>NF configuration object</returns>
    public SliceNfConfig GetConfig()
    {
        return _config;
    }
} 