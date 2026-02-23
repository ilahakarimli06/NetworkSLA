using Microsoft.AspNetCore.Mvc;
using SlicingApi.Models.DTOs;
using SlicingApi.Services;

namespace SlicingApi.Controllers;

/// <summary>
/// Controller for profile matching operations
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class ProfileMatchingController : ControllerBase
{
    private readonly IProfileMatchingService _profileMatchingService;
    private readonly ILogger<ProfileMatchingController> _logger;

    public ProfileMatchingController(
        IProfileMatchingService profileMatchingService,
        ILogger<ProfileMatchingController> logger)
    {
        _profileMatchingService = profileMatchingService;
        _logger = logger;
    }

    /// <summary>
    /// Finds the best matching SLA profiles for given slice requirements
    /// </summary>
    /// <param name="request">Profile matching request containing slice requirements</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Profile matching results ordered by score</returns>
    [HttpPost("find-best-matches")]
    [ProducesResponseType(typeof(ProfileMatchingResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ProfileMatchingResponseDto>> FindBestMatchingProfilesAsync(
        [FromBody] ProfileMatchingRequestDto request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            if (request.RequiredMetrics == null || !request.RequiredMetrics.Any())
            {
                return BadRequest("RequiredMetrics cannot be empty");
            }

            _logger.LogInformation("Profile matching request received for {MetricCount} metrics", 
                request.RequiredMetrics.Count);

            var result = await _profileMatchingService.FindBestMatchingProfilesAsync(request, cancellationToken);
            
            return Ok(result);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled during profile matching");
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred during profile matching");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred during profile matching");
        }
    }

    /// <summary>
    /// Gets a single profile matching result for a specific profile
    /// </summary>
    /// <param name="profileId">ID of the SLA profile to evaluate</param>
    /// <param name="request">Profile matching request containing slice requirements</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Profile matching result for the specific profile</returns>
    [HttpPost("{profileId}/evaluate")]
    [ProducesResponseType(typeof(ProfileMatchingResultDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ProfileMatchingResultDto>> GetProfileMatchAsync(
        Guid profileId,
        [FromBody] ProfileMatchingRequestDto request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            if (request.RequiredMetrics == null || !request.RequiredMetrics.Any())
            {
                return BadRequest("RequiredMetrics cannot be empty");
            }

            _logger.LogInformation("Profile evaluation request received for profile {ProfileId} with {MetricCount} metrics", 
                profileId, request.RequiredMetrics.Count);

            var result = await _profileMatchingService.GetProfileMatchAsync(profileId, request, cancellationToken);
            
            if (result == null)
            {
                return NotFound($"SLA profile with ID {profileId} not found or has no objectives");
            }

            return Ok(result);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled during profile evaluation");
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred during profile evaluation for profile {ProfileId}", profileId);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred during profile evaluation");
        }
    }
}
