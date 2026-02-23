using Microsoft.AspNetCore.Mvc;
using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;
using SlicingApi.Services;

namespace SlicingApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SlaProfilesController : ControllerBase
{
    private readonly ISlaProfileService _slaProfileService;
    private readonly ILogger<SlaProfilesController> _logger;
    private readonly INetworkSliceService _networkSliceService;

    public SlaProfilesController(ISlaProfileService slaProfileService, ILogger<SlaProfilesController> logger, INetworkSliceService networkSliceService)
    {
        _slaProfileService = slaProfileService;
        _logger = logger;
        _networkSliceService = networkSliceService;
    }

    /// <summary>
    /// Gets all SLA profiles
    /// </summary>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of all SLA profiles</returns>
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<SlaProfileDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<SlaProfileDto>>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            var slaProfiles = await _slaProfileService.GetAllAsync(cancellationToken);
            return Ok(slaProfiles);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while retrieving all SLA profiles");
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving all SLA profiles");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving SLA profiles");
        }
    }

    /// <summary>
    /// Gets SLA profiles by status
    /// </summary>
    /// <param name="status">SLA profile status to filter by</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of SLA profiles with the specified status</returns>
    [HttpGet("status/{status}")]
    [ProducesResponseType(typeof(IEnumerable<SlaProfileDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<SlaProfileDto>>> GetByStatusAsync(SlaProfileStatus status, CancellationToken cancellationToken = default)
    {
        try
        {
            var slaProfiles = await _slaProfileService.GetByStatusAsync(status, cancellationToken);
            return Ok(slaProfiles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving SLA profiles by status: {Status}", status);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving SLA profiles by status");
        }
    }

    /// <summary>
    /// Gets SLA profile by ID
    /// </summary>
    /// <param name="id">SLA profile ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>SLA profile if found</returns>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(SlaProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<SlaProfileDto>> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        try
        {
            var slaProfile = await _slaProfileService.GetByIdAsync(id, cancellationToken);
            
            if (slaProfile == null)
            {
                return NotFound($"SLA profile with ID {id} not found");
            }

            return Ok(slaProfile);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while retrieving SLA profile with ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving SLA profile with ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving the SLA profile");
        }
    }

    /// <summary>
    /// Gets network slices by SLA profile ID
    /// </summary>
    /// <param name="id">SLA profile ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of network slices using this SLA profile</returns>
    [HttpGet("{id:guid}/slices")]
    [ProducesResponseType(typeof(IEnumerable<NetworkSliceDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<NetworkSliceDto>>> GetSlicesAsync(Guid id, CancellationToken cancellationToken = default)
    {
        try
        {
            var slices = await _slaProfileService.GetSlicesByProfileIdAsync(id, cancellationToken);
            return Ok(slices);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving slices for SLA profile ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving slices for SLA profile");
        }
    }

    /// <summary>
    /// Gets SLA objectives by SLA profile ID
    /// </summary>
    /// <param name="id">SLA profile ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of SLA objectives for this profile</returns>
    [HttpGet("{id:guid}/objectives")]
    [ProducesResponseType(typeof(IEnumerable<SlaObjectiveDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<SlaObjectiveDto>>> GetObjectivesAsync(Guid id, CancellationToken cancellationToken = default)
    {
        try
        {
            var objectives = await _slaProfileService.GetObjectivesByProfileIdAsync(id, cancellationToken);
            return Ok(objectives);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving objectives for SLA profile ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving objectives for SLA profile");
        }
    }

    /// <summary>
    /// Creates a new SLA profile
    /// </summary>
    /// <param name="createDto">SLA profile creation data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Created SLA profile</returns>
    [HttpPost]
    [ProducesResponseType(typeof(SlaProfileDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<SlaProfileDto>> CreateAsync([FromBody] CreateSlaProfileDto createDto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var createdProfile = await _slaProfileService.CreateAsync(createDto, cancellationToken);
            
            return Created($"/api/SlaProfiles/{createdProfile.Id}", createdProfile);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while creating SLA profile");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while creating the SLA profile");
        }
    }

    /// <summary>
    /// Updates an existing SLA profile
    /// </summary>
    /// <param name="id">SLA profile ID</param>
    /// <param name="updateDto">SLA profile update data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Updated SLA profile</returns>
    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(SlaProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<SlaProfileDto>> UpdateAsync(Guid id, [FromBody] UpdateSlaProfileDto updateDto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var updatedProfile = await _slaProfileService.UpdateAsync(id, updateDto, cancellationToken);
            
            if (updatedProfile == null)
            {
                return NotFound($"SLA profile with ID {id} not found");
            }

            return Ok(updatedProfile);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while updating SLA profile with ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while updating the SLA profile");
        }
    }

    /// <summary>
    /// Deletes an SLA profile
    /// </summary>
    /// <param name="id">SLA profile ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>No content if successful</returns>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        try
        {
            var deleted = await _slaProfileService.DeleteAsync(id, cancellationToken);
            
            if (!deleted)
            {
                return NotFound($"SLA profile with ID {id} not found");
            }

            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while deleting SLA profile with ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while deleting the SLA profile");
        }
    }

    /// <summary>
    /// Checks if an SLA profile exists
    /// </summary>
    /// <param name="id">SLA profile ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>True if exists, false otherwise</returns>
    [HttpHead("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> ExistsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        try
        {
            var exists = await _slaProfileService.ExistsAsync(id, cancellationToken);
            
            return exists ? Ok() : NotFound();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while checking existence of SLA profile with ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while checking the SLA profile existence");
        }
    }

    /// <summary>
    /// Adds a new objective to an existing SLA profile
    /// </summary>
    /// <param name="id">SLA profile ID</param>
    /// <param name="request">Objective creation data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Created SLA objective</returns>
    [HttpPost("{id:guid}/objectives")]
    [ProducesResponseType(typeof(SlaObjectiveDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<SlaObjectiveDto>> AddObjectiveToProfileAsync(Guid id, [FromBody] AddObjectiveToProfileRequest request, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            // Check if profile exists
            var profileExists = await _slaProfileService.ExistsAsync(id, cancellationToken);
            if (!profileExists)
            {
                return NotFound($"SLA profile with ID {id} not found");
            }

            // Map request to CreateSlaObjectiveDto
            var createDto = new CreateSlaObjectiveDto
            {
                MetricName = request.MetricName,
                TargetValue = request.TargetValue,
                Unit = request.Unit,
                MeasurementInterval = request.MeasurementInterval
            };

            // Create objective using SlaObjectiveService
            var slaObjectiveService = HttpContext.RequestServices.GetRequiredService<ISlaObjectiveService>();
            var createdObjective = await slaObjectiveService.CreateAsync(id, createDto, cancellationToken);
            
            return Created($"/api/SlaObjectives/{createdObjective.Id}", createdObjective);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while adding objective to SLA profile ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while adding objective to SLA profile");
        }
    }

    /// <summary>
    /// Reassigns slices from one SLA profile to another
    /// </summary>
    /// <param name="id">Current SLA profile ID</param>
    /// <param name="request">Reassignment request containing new profile ID and slice IDs</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Success message</returns>
    [HttpPost("{id:guid}/reassign-slices")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult> ReassignSlicesAsync(Guid id, [FromBody] ReassignSlicesRequest request, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            // Validate that the current profile exists
            var currentProfile = await _slaProfileService.GetByIdAsync(id, cancellationToken);
            if (currentProfile == null)
            {
                return NotFound($"SLA profile with ID {id} not found");
            }

            // Reassign slices using the network slice service
            await _networkSliceService.ReassignSlicesToProfileAsync(request.SliceIds, request.NewProfileId, cancellationToken);

            return Ok(new { 
                message = $"Successfully reassigned {request.SliceIds.Count} slice(s) to the new SLA profile",
                reassignedSliceCount = request.SliceIds.Count,
                newProfileId = request.NewProfileId
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while reassigning slices for SLA profile ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while reassigning slices");
        }
    }
} 