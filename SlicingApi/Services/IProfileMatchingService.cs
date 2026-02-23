using SlicingApi.Models.DTOs;

namespace SlicingApi.Services;

/// <summary>
/// Service for matching network slice requirements with existing SLA profiles
/// </summary>
public interface IProfileMatchingService
{
    /// <summary>
    /// Finds the best matching SLA profiles for given slice requirements
    /// </summary>
    /// <param name="request">Profile matching request containing slice requirements</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Profile matching results ordered by score</returns>
    Task<ProfileMatchingResponseDto> FindBestMatchingProfilesAsync(
        ProfileMatchingRequestDto request, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Gets a single profile matching result for a specific profile
    /// </summary>
    /// <param name="profileId">ID of the SLA profile to evaluate</param>
    /// <param name="request">Profile matching request containing slice requirements</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Profile matching result for the specific profile</returns>
    Task<ProfileMatchingResultDto?> GetProfileMatchAsync(
        Guid profileId, 
        ProfileMatchingRequestDto request, 
        CancellationToken cancellationToken = default);
}
