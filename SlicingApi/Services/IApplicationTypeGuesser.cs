namespace SlicingApi.Services;

/// <summary>
/// Interface for guessing application type based on slice name keywords
/// </summary>
public interface IApplicationTypeGuesser
{
    /// <summary>
    /// Guesses application type based on slice name keywords
    /// </summary>
    /// <param name="sliceName">Name of the slice</param>
    /// <returns>Detected application type or "generic" if no match found</returns>
    string GuessApplicationType(string sliceName);
} 