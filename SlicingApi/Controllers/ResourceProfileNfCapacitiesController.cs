using Microsoft.AspNetCore.Mvc;
using SlicingApi.Models.DTOs;
using SlicingApi.Services;

namespace SlicingApi.Controllers;

[ApiController]
[Route("api/resource-profiles/{resourceProfileId:guid}/nf-capacities")]
public class ResourceProfileNfCapacitiesController : ControllerBase
{
    private readonly IResourceProfileNfCapacityService _nfCapacityService;
    private readonly ILogger<ResourceProfileNfCapacitiesController> _logger;

    public ResourceProfileNfCapacitiesController(
        IResourceProfileNfCapacityService nfCapacityService,
        ILogger<ResourceProfileNfCapacitiesController> logger)
    {
        _nfCapacityService = nfCapacityService;
        _logger = logger;
    }

    /// <summary>
    /// Gets all NF capacities for a specific resource profile
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of NF capacities</returns>
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<ResourceProfileNfCapacityDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<ResourceProfileNfCapacityDto>>> GetAllAsync(
        Guid resourceProfileId, 
        CancellationToken cancellationToken = default)
    {
        try
        {
            var nfCapacities = await _nfCapacityService.GetByResourceProfileIdAsync(resourceProfileId, cancellationToken);
            return Ok(nfCapacities);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving NF capacities for resource profile: {ResourceProfileId}", resourceProfileId);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving NF capacities");
        }
    }

    /// <summary>
    /// Gets a specific NF capacity by NF type
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="nfType">NF type</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>NF capacity if found</returns>
    [HttpGet("{nfType}")]
    [ProducesResponseType(typeof(ResourceProfileNfCapacityDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ResourceProfileNfCapacityDto>> GetByNfTypeAsync(
        Guid resourceProfileId, 
        string nfType, 
        CancellationToken cancellationToken = default)
    {
        try
        {
            var nfCapacity = await _nfCapacityService.GetByResourceProfileIdAndNfTypeAsync(resourceProfileId, nfType, cancellationToken);
            
            if (nfCapacity == null)
            {
                return NotFound($"NF capacity for type '{nfType}' not found in resource profile {resourceProfileId}");
            }

            return Ok(nfCapacity);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving the NF capacity");
        }
    }

    /// <summary>
    /// Creates a new NF capacity for a resource profile
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="createDto">NF capacity creation data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Created NF capacity</returns>
    [HttpPost]
    [ProducesResponseType(typeof(ResourceProfileNfCapacityDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ResourceProfileNfCapacityDto>> CreateAsync(
        Guid resourceProfileId,
        [FromBody] CreateResourceProfileNfCapacityDto createDto,
        CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var createdNfCapacity = await _nfCapacityService.CreateAsync(resourceProfileId, createDto, cancellationToken);
            
            return Ok(createdNfCapacity);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("already exists"))
        {
            return Conflict(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while creating NF capacity for resource profile: {ResourceProfileId}", resourceProfileId);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while creating the NF capacity");
        }
    }

    /// <summary>
    /// Updates an existing NF capacity
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="nfType">NF type</param>
    /// <param name="updateDto">NF capacity update data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Updated NF capacity</returns>
    [HttpPut("{nfType}")]
    [ProducesResponseType(typeof(ResourceProfileNfCapacityDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ResourceProfileNfCapacityDto>> UpdateAsync(
        Guid resourceProfileId,
        string nfType,
        [FromBody] CreateResourceProfileNfCapacityDto updateDto,
        CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var updatedNfCapacity = await _nfCapacityService.UpdateAsync(resourceProfileId, nfType, updateDto, cancellationToken);
            
            if (updatedNfCapacity == null)
            {
                return NotFound($"NF capacity for type '{nfType}' not found in resource profile {resourceProfileId}");
            }

            return Ok(updatedNfCapacity);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("already exists"))
        {
            return Conflict(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while updating NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while updating the NF capacity");
        }
    }

    /// <summary>
    /// Deletes an NF capacity
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="nfType">NF type</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>No content if successful</returns>
    [HttpDelete("{nfType}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> DeleteAsync(
        Guid resourceProfileId,
        string nfType,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var deleted = await _nfCapacityService.DeleteAsync(resourceProfileId, nfType, cancellationToken);
            
            if (!deleted)
            {
                return NotFound($"NF capacity for type '{nfType}' not found in resource profile {resourceProfileId}");
            }

            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while deleting NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while deleting the NF capacity");
        }
    }

    /// <summary>
    /// Checks if an NF capacity exists
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="nfType">NF type</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Boolean indicating existence</returns>
    [HttpHead("{nfType}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> ExistsAsync(
        Guid resourceProfileId,
        string nfType,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var exists = await _nfCapacityService.ExistsAsync(resourceProfileId, nfType, cancellationToken);
            
            return exists ? Ok() : NotFound();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while checking existence of NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while checking NF capacity existence");
        }
    }
} 