namespace SlicingApi.Services;

/// <summary>
/// Interface for guessing slice service type based on application type and slice name
/// </summary>
public interface ISliceServiceTypeGuesser
{
    /// <summary>
    /// Guesses slice service type based on application type and slice name
    /// </summary>
    /// <param name="applicationType">Detected application type</param>
    /// <param name="sliceName">Name of the slice</param>
    /// <returns>Suggested slice service type (1=eMBB, 2=URLLC, 3=mMTC)</returns>
    int GuessSliceServiceType(string applicationType, string sliceName);
} 