namespace SlicingApi.Services;

/// <summary>
/// Interface for guessing user count based on application type
/// </summary>
public interface IUserCountGuesser
{
    /// <summary>
    /// Guesses user count based on application type
    /// </summary>
    /// <param name="applicationType">Application type</param>
    /// <returns>Estimated user count or generic default</returns>
    int GuessUserCount(string applicationType);
} 