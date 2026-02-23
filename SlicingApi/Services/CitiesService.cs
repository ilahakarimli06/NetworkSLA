using SlicingApi.Models.Constants;

namespace SlicingApi.Services;

/// <summary>
/// Service for managing cities and coverage areas
/// </summary>
public class CitiesService : ICitiesService
{
    private readonly ILogger<CitiesService> _logger;

    public CitiesService(ILogger<CitiesService> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// Gets list of cities for coverage areas
    /// </summary>
    /// <returns>List of city names</returns>
    public IEnumerable<string> GetTurkishCities()
    {
        _logger.LogDebug("Retrieving cities list");
        return TurkishCities.Cities;
    }

    /// <summary>
    /// Validates if a city name is valid
    /// </summary>
    /// <param name="cityName">City name to validate</param>
    /// <returns>True if city is valid</returns>
    public bool IsValidCity(string cityName)
    {
        var isValid = TurkishCities.IsValidCity(cityName);
        _logger.LogDebug("City validation for '{CityName}': {IsValid}", cityName, isValid);
        return isValid;
    }

    /// <summary>
    /// Validates if all city names in a collection are valid
    /// </summary>
    /// <param name="cityNames">Collection of city names to validate</param>
    /// <returns>True if all cities are valid</returns>
    public bool AreValidCities(IEnumerable<string> cityNames)
    {
        var isValid = TurkishCities.AreValidCities(cityNames);
        _logger.LogDebug("Cities validation for {CityCount} cities: {IsValid}", cityNames?.Count() ?? 0, isValid);
        return isValid;
    }
} 