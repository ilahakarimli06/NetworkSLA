using SlicingApi.Models.Constants;

namespace SlicingApi.Services;

/// <summary>
/// Utility service for validating coverage areas
/// </summary>
public static class CoverageAreaValidator
{
    /// <summary>
    /// Validates coverage areas and provides detailed error information
    /// </summary>
    /// <param name="coverageAreas">List of coverage areas to validate</param>
    /// <returns>Validation result with details</returns>
    public static CoverageAreaValidationResult Validate(IEnumerable<string>? coverageAreas)
    {
        if (coverageAreas == null)
        {
            return new CoverageAreaValidationResult
            {
                IsValid = true,
                InvalidCities = new List<string>(),
                ErrorMessage = null
            };
        }

        var areas = coverageAreas.ToList();
        if (!areas.Any())
        {
            return new CoverageAreaValidationResult
            {
                IsValid = true,
                InvalidCities = new List<string>(),
                ErrorMessage = null
            };
        }

        var invalidCities = areas
            .Where(city => !TurkishCities.IsValidCity(city))
            .ToList();

        var isValid = !invalidCities.Any();

        return new CoverageAreaValidationResult
        {
            IsValid = isValid,
            InvalidCities = invalidCities,
            ErrorMessage = isValid 
                ? null 
                : $"Invalid coverage areas: {string.Join(", ", invalidCities)}. Only valid Turkish city names are allowed."
        };
    }

    /// <summary>
    /// Validates coverage areas for active slices (must not be empty)
    /// </summary>
    /// <param name="coverageAreas">List of coverage areas to validate</param>
    /// <param name="isActiveSlice">Whether this is for an active slice</param>
    /// <returns>Validation result with details</returns>
    public static CoverageAreaValidationResult ValidateForActiveSlice(IEnumerable<string>? coverageAreas, bool isActiveSlice)
    {
        var basicValidation = Validate(coverageAreas);
        
        if (!basicValidation.IsValid)
        {
            return basicValidation;
        }

        if (isActiveSlice && (coverageAreas == null || !coverageAreas.Any()))
        {
            return new CoverageAreaValidationResult
            {
                IsValid = false,
                InvalidCities = new List<string>(),
                ErrorMessage = "Coverage areas are required for active slices"
            };
        }

        return basicValidation;
    }
}

/// <summary>
/// Result of coverage area validation
/// </summary>
public class CoverageAreaValidationResult
{
    public bool IsValid { get; set; }
    public List<string> InvalidCities { get; set; } = new();
    public string? ErrorMessage { get; set; }
}
