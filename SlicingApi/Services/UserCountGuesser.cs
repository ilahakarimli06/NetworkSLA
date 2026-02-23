using System.Text.Json;

namespace SlicingApi.Services;

/// <summary>
/// Service for guessing user count based on application type
/// </summary>
public class UserCountGuesser : IUserCountGuesser
{
    private readonly Dictionary<string, int> _userCountMap;
    private readonly ILogger<UserCountGuesser> _logger;

    public UserCountGuesser(string jsonPath, ILogger<UserCountGuesser> logger)
    {
        _logger = logger;
        
        try
        {
            var json = File.ReadAllText(jsonPath);
            _userCountMap = JsonSerializer.Deserialize<Dictionary<string, int>>(json) ?? new Dictionary<string, int>();
            _logger.LogInformation("Loaded user count mappings for {Count} application types", _userCountMap.Count);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to load user count mappings from {JsonPath}", jsonPath);
            _userCountMap = new Dictionary<string, int>();
        }
    }

    /// <summary>
    /// Guesses user count based on application type
    /// </summary>
    /// <param name="applicationType">Application type</param>
    /// <returns>Estimated user count or generic default</returns>
    public int GuessUserCount(string applicationType)
    {
        if (string.IsNullOrWhiteSpace(applicationType))
        {
            _logger.LogWarning("Application type is null or empty, using generic default");
            return _userCountMap.TryGetValue("generic", out var genericCount) ? genericCount : 100;
        }

        if (_userCountMap.TryGetValue(applicationType, out var count))
        {
            _logger.LogDebug("Found user count {Count} for application type '{ApplicationType}'", count, applicationType);
            return count;
        }

        _logger.LogWarning("Application type '{ApplicationType}' not found, using generic default", applicationType);
        return _userCountMap.TryGetValue("generic", out var fallbackCount) ? fallbackCount : 100;
    }
} 