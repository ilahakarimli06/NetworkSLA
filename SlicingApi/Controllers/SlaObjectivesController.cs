using Microsoft.AspNetCore.Mvc;
using SlicingApi.Models.DTOs;
using SlicingApi.Services;

namespace SlicingApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SlaObjectivesController : ControllerBase
{
    private readonly ISlaObjectiveService _slaObjectiveService;
    private readonly ILogger<SlaObjectivesController> _logger;

    public SlaObjectivesController(ISlaObjectiveService slaObjectiveService, ILogger<SlaObjectivesController> logger)
    {
        _slaObjectiveService = slaObjectiveService;
        _logger = logger;
    }

    /// <summary>
    /// Gets all SLA objectives
    /// </summary>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of all SLA objectives</returns>
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<SlaObjectiveDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<SlaObjectiveDto>>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            var objectives = await _slaObjectiveService.GetAllAsync(cancellationToken);
            return Ok(objectives);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving all SLA objectives");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving SLA objectives");
        }
    }

    /// <summary>
    /// Gets a specific SLA objective by ID
    /// </summary>
    /// <param name="id">SLA objective ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>SLA objective if found</returns>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(SlaObjectiveDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<SlaObjectiveDto>> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        try
        {
            var objective = await _slaObjectiveService.GetByIdAsync(id, cancellationToken);
            
            if (objective == null)
            {
                return NotFound($"SLA objective with ID {id} not found");
            }

            return Ok(objective);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving SLA objective with ID {ObjectiveId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving the SLA objective");
        }
    }

    /// <summary>
    /// Gets all SLA objectives for a specific SLA profile
    /// </summary>
    /// <param name="profileId">SLA profile ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of SLA objectives</returns>
    [HttpGet("profile/{profileId:guid}")]
    [ProducesResponseType(typeof(IEnumerable<SlaObjectiveDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<SlaObjectiveDto>>> GetBySlaProfileIdAsync(Guid profileId, CancellationToken cancellationToken = default)
    {
        try
        {
            var objectives = await _slaObjectiveService.GetBySlaProfileIdAsync(profileId, cancellationToken);
            return Ok(objectives);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving SLA objectives for profile ID {ProfileId}", profileId);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving SLA objectives");
        }
    }

    /// <summary>
    /// Creates a new SLA objective for a specific SLA profile
    /// </summary>
    /// <param name="profileId">SLA profile ID</param>
    /// <param name="createDto">SLA objective creation data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Created SLA objective</returns>
    [HttpPost("profile/{profileId:guid}")]
    [ProducesResponseType(typeof(SlaObjectiveDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<SlaObjectiveDto>> CreateAsync(Guid profileId, [FromBody] CreateSlaObjectiveDto createDto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var createdObjective = await _slaObjectiveService.CreateAsync(profileId, createDto, cancellationToken);
            
            return Ok(createdObjective);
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
            _logger.LogError(ex, "Error occurred while creating SLA objective for profile ID {ProfileId}", profileId);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while creating the SLA objective");
        }
    }

    /// <summary>
    /// Updates an existing SLA objective
    /// </summary>
    /// <param name="id">SLA objective ID</param>
    /// <param name="updateDto">SLA objective update data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Updated SLA objective</returns>
    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(SlaObjectiveDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<SlaObjectiveDto>> UpdateAsync(Guid id, [FromBody] UpdateSlaObjectiveDto updateDto, CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var updatedObjective = await _slaObjectiveService.UpdateAsync(id, updateDto, cancellationToken);
            
            if (updatedObjective == null)
            {
                return NotFound($"SLA objective with ID {id} not found");
            }

            return Ok(updatedObjective);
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
            _logger.LogError(ex, "Error occurred while updating SLA objective with ID {ObjectiveId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while updating the SLA objective");
        }
    }

    /// <summary>
    /// Deletes an SLA objective
    /// </summary>
    /// <param name="id">SLA objective ID</param>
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
            var deleted = await _slaObjectiveService.DeleteAsync(id, cancellationToken);
            
            if (!deleted)
            {
                return NotFound($"SLA objective with ID {id} not found");
            }

            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while deleting SLA objective with ID {ObjectiveId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while deleting the SLA objective");
        }
    }

    /// <summary>
    /// Checks if an SLA objective exists
    /// </summary>
    /// <param name="id">SLA objective ID</param>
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
            var exists = await _slaObjectiveService.ExistsAsync(id, cancellationToken);
            
            return exists ? Ok() : NotFound();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while checking existence of SLA objective with ID {ObjectiveId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while checking the SLA objective existence");
        }
    }
} 