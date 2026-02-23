using Microsoft.AspNetCore.Mvc;
using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;
using SlicingApi.Services;

namespace SlicingApi.Controllers;

[ApiController]
[Route("api/resource-profiles")]
public class ResourceProfilesController : ControllerBase
{
    private readonly IResourceProfileService _resourceProfileService;
    private readonly ILogger<ResourceProfilesController> _logger;

    public ResourceProfilesController(IResourceProfileService resourceProfileService, ILogger<ResourceProfilesController> logger)
    {
        _resourceProfileService = resourceProfileService;
        _logger = logger;
    }

    /// <summary>
    /// Health check endpoint for testing
    /// </summary>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Simple ping response</returns>
    [HttpGet("ping")]
    [ProducesResponseType(typeof(string), StatusCodes.Status200OK)]
    public ActionResult<string> Ping(CancellationToken cancellationToken = default) => Ok("pong");

    /// <summary>
    /// Gets all resource profiles with their current status (Draft, Active, Deactive, Terminated)
    /// </summary>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of resource profiles including status information</returns>
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<ResourceProfileDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<ResourceProfileDto>>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        _logger.LogDebug("Entering GetAllAsync");
        
        try
        {
            _logger.LogDebug("Calling _resourceProfileService.GetAllAsync");
            var profiles = await _resourceProfileService.GetAllAsync(cancellationToken);
            _logger.LogDebug("GetAllAsync completed successfully, returned {Count} profiles", profiles?.Count() ?? 0);
            return Ok(profiles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in GetAllAsync");
            _logger.LogError(ex, "Error occurred while retrieving all resource profiles");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving resource profiles");
        }
    }

    /// <summary>
    /// Gets resource profiles filtered by status
    /// </summary>
    /// <param name="status">Status to filter by (Draft, Active, Deactive, Terminated)</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of resource profiles with the specified status</returns>
    [HttpGet("status/{status}")]
    [ProducesResponseType(typeof(IEnumerable<ResourceProfileDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<ResourceProfileDto>>> GetByStatusAsync(string status, CancellationToken cancellationToken = default)
    {
        try
        {
            if (!Enum.TryParse<Status>(status, true, out var statusEnum))
            {
                return BadRequest($"Invalid status: {status}. Valid values are: Draft, Active, Deactive, Terminated");
            }

            var profiles = await _resourceProfileService.GetAllAsync(cancellationToken);
            var filteredProfiles = profiles.Where(p => p.Status == statusEnum);
            return Ok(filteredProfiles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving resource profiles by status: {Status}", status);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving resource profiles by status");
        }
    }

    /// <summary>
    /// Gets a specific resource profile by ID including its status
    /// </summary>
    /// <param name="id">Resource profile ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Resource profile with status information if found</returns>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(ResourceProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ResourceProfileDto>> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        try
        {
            var profile = await _resourceProfileService.GetByIdAsync(id, cancellationToken);
            
            if (profile == null)
            {
                return NotFound($"Resource profile with ID {id} not found");
            }

            return Ok(profile);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving resource profile with ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving the resource profile");
        }
    }

    /// <summary>
    /// Creates a new resource profile with specified status (Draft, Active, Deactive, Terminated).
    /// Default status is Draft if not specified.
    /// </summary>
    /// <param name="createDto">Resource profile creation data including optional status</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Created resource profile with assigned status</returns>
    [HttpPost]
    [ProducesResponseType(typeof(ResourceProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ResourceProfileDto>> CreateAsync([FromBody] CreateResourceProfileDto createDto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var createdProfile = await _resourceProfileService.CreateAsync(createDto, cancellationToken);
            
            return Ok(createdProfile);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while creating resource profile");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while creating the resource profile");
        }
    }

    /// <summary>
    /// Updates an existing resource profile
    /// </summary>
    /// <param name="id">Resource profile ID</param>
    /// <param name="updateDto">Resource profile update data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Updated resource profile</returns>
    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(ResourceProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ResourceProfileDto>> UpdateAsync(Guid id, [FromBody] UpdateResourceProfileDto updateDto, CancellationToken cancellationToken = default)
    {
        try
        {
            var updatedProfile = await _resourceProfileService.UpdateAsync(id, updateDto, cancellationToken);
            
            if (updatedProfile == null)
            {
                return NotFound($"Resource profile with ID {id} not found");
            }
            
            return Ok(updatedProfile);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while updating resource profile with ID {ProfileId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while updating the resource profile");
        }
    }
} 