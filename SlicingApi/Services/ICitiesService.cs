namespace SlicingApi.Services;

/// <summary>
/// Service for managing cities and coverage areas
/// </summary>
public interface ICitiesService
{
    /// <summary>
    /// Gets list of cities for coverage areas
    /// </summary>
    /// <returns>List of city names</returns>
    IEnumerable<string> GetTurkishCities();

    /// <summary>
    /// Validates if a city name is valid
    /// </summary>
    /// <param name="cityName">City name to validate</param>
    /// <returns>True if city is valid</returns>
    bool IsValidCity(string cityName);

    /// <summary>
    /// Validates if all city names in a collection are valid
    /// </summary>
    /// <param name="cityNames">Collection of city names to validate</param>
    /// <returns>True if all cities are valid</returns>
    bool AreValidCities(IEnumerable<string> cityNames);
} 