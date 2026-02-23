using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http.Timeouts;
using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;
using SlicingApi.Services;
using SlicingApi.Models;
using System.Linq;

namespace SlicingApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SlicesController : ControllerBase
{
    private readonly INetworkSliceService _networkSliceService;
    private readonly ICitiesService _citiesService;
    private readonly IIsolationLevelGuesser _isolationLevelGuesser;
    private readonly INfInstanceSelector _nfInstanceSelector;
    private readonly IRequirementsGenerationService _requirementsGenerationService;

    private readonly ILogger<SlicesController> _logger;

    public SlicesController(
        INetworkSliceService networkSliceService, 
        ICitiesService citiesService,
        IIsolationLevelGuesser isolationLevelGuesser,
        INfInstanceSelector nfInstanceSelector,
        IRequirementsGenerationService requirementsGenerationService,

        ILogger<SlicesController> logger)
    {
        _networkSliceService = networkSliceService;
        _citiesService = citiesService;
        _isolationLevelGuesser = isolationLevelGuesser;
        _nfInstanceSelector = nfInstanceSelector;
        _requirementsGenerationService = requirementsGenerationService;

        _logger = logger;
    }

    /// <summary>
    /// Test endpoint to verify API is working
    /// </summary>
    /// <returns>Simple test response</returns>
    [HttpGet("test")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public IActionResult Test()
    {
        return Ok(new { 
            message = "API is working!", 
            timestamp = DateTime.UtcNow,
            environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Unknown"
        });
    }

    /// <summary>
    /// Gets list of cities for coverage areas
    /// </summary>
    /// <returns>List of cities</returns>
    [HttpGet("cities/turkish-cities")]
    [ProducesResponseType(typeof(List<string>), StatusCodes.Status200OK)]
    public IActionResult GetTurkishCities()
    {
        try
        {
            var cities = _citiesService.GetTurkishCities().ToList();
            _logger.LogDebug("Retrieved {CityCount} cities for coverage areas", cities.Count);
            return Ok(cities);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving cities");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving cities");
        }
    }



    /// <summary>
    /// Gets all network slices with their current status (Draft, Active, Deactive, Terminated)
    /// </summary>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of network slices including status information</returns>
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<NetworkSliceDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<NetworkSliceDto>>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            var slices = await _networkSliceService.GetAllAsync(cancellationToken);
            return Ok(slices);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while retrieving all network slices");
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving all network slices");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving network slices");
        }
    }

    /// <summary>
    /// Gets network slices filtered by status
    /// </summary>
    /// <param name="status">Status to filter by (Draft, Active, Deactive, Terminated)</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of network slices with the specified status</returns>
    [HttpGet("status/{status}")]
    [ProducesResponseType(typeof(IEnumerable<NetworkSliceDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<NetworkSliceDto>>> GetByStatusAsync(Status status, CancellationToken cancellationToken = default)
    {
        try
        {
            var slices = await _networkSliceService.GetByStatusAsync(status, cancellationToken);
            return Ok(slices);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while retrieving network slices by status: {Status}", status);
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving network slices by status: {Status}", status);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving network slices by status");
        }
    }

    /// <summary>
    /// Gets all network slices including terminated ones (for admin/filter purposes)
    /// </summary>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of all network slices including terminated</returns>
    [HttpGet("all-including-terminated")]
    [ProducesResponseType(typeof(IEnumerable<NetworkSliceDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<IEnumerable<NetworkSliceDto>>> GetAllIncludingTerminatedAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            var slices = await _networkSliceService.GetAllIncludingTerminatedAsync(cancellationToken);
            return Ok(slices);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while retrieving all network slices including terminated");
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving all network slices including terminated");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving network slices");
        }
    }

    /// <summary>
    /// Gets a specific network slice by ID including its status
    /// </summary>
    /// <param name="id">Network slice ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Network slice with status information if found</returns>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(NetworkSliceDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<NetworkSliceDto>> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        try
        {
            var slice = await _networkSliceService.GetByIdAsync(id, cancellationToken);
            
            if (slice == null)
            {
                return NotFound($"Network slice with ID {id} not found");
            }

            return Ok(slice);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while retrieving network slice with ID {SliceId}", id);
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while retrieving network slice with ID {SliceId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while retrieving the network slice");
        }
    }

    /// <summary>
    /// Creates a new network slice with flexible approach.
    /// Supports simple mode (basic fields + SLA profile) and advanced mode (with resource profiles and NF capacities).
    /// Default status is Draft if not specified.
    /// </summary>
    /// <param name="createDto">Network slice creation data with hybrid capabilities</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Created network slice</returns>
    [HttpPost]
    [ProducesResponseType(typeof(NetworkSliceDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<NetworkSliceDto>> CreateAsync([FromBody] CreateNetworkSliceDto createDto, CancellationToken cancellationToken = default)
    {
        _logger.LogInformation("🔍 DEBUG: CreateAsync called with DTO: {@CreateDto}", createDto);
        _logger.LogInformation("🔍 DEBUG: UserCount in DTO: {UserCount}", createDto.UserCount);
        _logger.LogInformation("🔍 DEBUG: SliceServiceType in DTO: {SliceServiceType}", createDto.SliceServiceType);
        _logger.LogInformation("🔍 DEBUG: Name in DTO: {Name}", createDto.Name);
        
        if (!ModelState.IsValid)
        {
            _logger.LogWarning("🔍 DEBUG: ModelState validation failed: {@ModelState}", ModelState);
            return BadRequest(ModelState);
        }

        try
        {
            var createdSlice = await _networkSliceService.CreateAsync(createDto, cancellationToken);
            
            return Ok(createdSlice);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while creating network slice");
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while creating network slice");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while creating the network slice");
        }
    }

    /// <summary>
    /// Creates a test network slice for debugging
    /// </summary>
    /// <returns>Created test slice</returns>
    [HttpPost("test-slice")]
    [ProducesResponseType(typeof(NetworkSliceDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<NetworkSliceDto>> CreateTestSliceAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            var testSlice = new CreateNetworkSliceDto
            {
                Name = "Test Slice " + DateTime.Now.ToString("HH:mm:ss"),
                SliceServiceType = 1, // eMBB
                SliceDifferentiator = "ABCDEF",
                SlaProfileId = Guid.NewGuid(), // Dummy SLA profile ID
                IsAdvancedMode = false
            };

            var createdSlice = await _networkSliceService.CreateAsync(testSlice, cancellationToken);
            
            return Ok(createdSlice);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while creating test slice");
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while creating test slice");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while creating the test slice");
        }
    }

    /// <summary>
    /// Gets auto-detected defaults for slice creation based on slice name and optional parameters
    /// </summary>
    /// <param name="sliceName">Name of the slice</param>
    /// <param name="sliceServiceType">Optional slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="userCount">Optional user count</param>
    /// <param name="reliability">Optional reliability percentage</param>
    /// <param name="slaProfileId">Optional SLA profile ID to check for packet loss rate objectives</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Auto-detected defaults for slice creation</returns>
    [HttpGet("auto-defaults")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<object>> GetAutoDefaultsAsync(
        [FromQuery] string sliceName, 
        [FromQuery] int? sliceServiceType = null, 
        [FromQuery] int? userCount = null,
        [FromQuery] decimal? reliability = null,
        [FromQuery] string? slaProfileId = null,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(sliceName))
            {
                return BadRequest("Slice name is required");
            }

            // Get services from DI container
            var userCountGuesser = HttpContext.RequestServices.GetRequiredService<IUserCountGuesser>();
            var performanceGuesser = HttpContext.RequestServices.GetRequiredService<IApplicationPerformanceGuesser>();
            var qosCalculator = HttpContext.RequestServices.GetRequiredService<IQosCalculator>();
            var sliceServiceTypeGuesser = HttpContext.RequestServices.GetRequiredService<ISliceServiceTypeGuesser>();
            var applicationTypeGuesser = HttpContext.RequestServices.GetRequiredService<IApplicationTypeGuesser>();
            var schedulerGuesser = HttpContext.RequestServices.GetRequiredService<ISchedulerGuesser>();
            var slaProfileService = HttpContext.RequestServices.GetRequiredService<ISlaProfileService>();

            // Guess application type
            var applicationType = applicationTypeGuesser.GuessApplicationType(sliceName);
            
            // Auto-detect slice service type if not provided
            var finalSliceServiceType = sliceServiceType ?? sliceServiceTypeGuesser.GuessSliceServiceType(applicationType, sliceName);
            
            // Get user count (use provided value or guess based on application type)
            var finalUserCount = userCount ?? userCountGuesser.GuessUserCount(applicationType);
            
            // Limit user count to prevent overflow and unrealistic results
            const int maxUserCount = 1000000; // 1 million users max
            if (finalUserCount > maxUserCount)
            {
                _logger.LogWarning("User count {UserCount} exceeds maximum limit {MaxUserCount}, capping to maximum", finalUserCount, maxUserCount);
                finalUserCount = maxUserCount;
            }
            
            // Get performance profile
            var performanceProfile = performanceGuesser.GetPerformanceProfile(applicationType, finalSliceServiceType, finalUserCount);
            
            // Get adjusted performance profile with slice service type adjustments
            var adjustedPerformanceProfile = performanceGuesser.GetPerformanceProfile(applicationType, finalSliceServiceType, finalUserCount);
            
            // Calculate QoS parameters with slice service type
            var (gbr, mbr, bandwidth) = qosCalculator.Calculate(applicationType, finalUserCount, finalSliceServiceType);

            // Determine priority using the same algorithm as ApplicationPerformanceGuesser
            var applicationPriority = adjustedPerformanceProfile.Priority;
            var sliceTypePriority = finalSliceServiceType switch
            {
                1 => Models.Enums.PriorityLevel.Level2, // eMBB
                2 => Models.Enums.PriorityLevel.Level1, // URLLC
                3 => Models.Enums.PriorityLevel.Level3, // mMTC
                _ => Models.Enums.PriorityLevel.Level2, // Default fallback
            };
            
            // Adjust slice type priority based on user count (same logic as ApplicationPerformanceGuesser)
            if (finalUserCount >= 100_000)
            {
                // Massive connectivity scenarios get lower priority to prevent resource hogging
                sliceTypePriority = (Models.Enums.PriorityLevel)Math.Min((int)sliceTypePriority + 1, 3);
            }
            else if (finalUserCount >= 10_000)
            {
                // Large user base gets slightly lower priority
                sliceTypePriority = (Models.Enums.PriorityLevel)Math.Min((int)sliceTypePriority + 1, 3);
            }
            
            var finalPriority = (Models.Enums.PriorityLevel)Math.Min((int)applicationPriority, (int)sliceTypePriority);

            // Check for packet loss rate in SLA profile objectives first
            decimal? packetLossRateFromSla = null;
            bool isPacketLossFromSla = false;
            
            if (!string.IsNullOrEmpty(slaProfileId) && Guid.TryParse(slaProfileId, out var profileId))
            {
                try
                {
                    var slaProfile = await slaProfileService.GetByIdAsync(profileId, cancellationToken);
                    if (slaProfile?.Objectives != null)
                    {
                        var packetLossObjective = slaProfile.Objectives.FirstOrDefault(obj => 
                            obj.MetricName.ToLowerInvariant().Contains("packet") || 
                            obj.MetricName.ToLowerInvariant().Contains("loss") ||
                            obj.MetricType == Models.Enums.MetricType.PACKET_LOSS_RATE);
                        
                        if (packetLossObjective != null)
                        {
                            packetLossRateFromSla = packetLossObjective.TargetValue;
                            isPacketLossFromSla = true;
                            _logger.LogDebug("Found packet loss rate from SLA profile objective: {PacketLoss}%", packetLossRateFromSla);
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to retrieve SLA profile {SlaProfileId} for packet loss rate objective", slaProfileId);
                }
            }

            // Get performance profile with reliability for packet loss rate estimation (only if not found in SLA)
            var finalReliability = reliability ?? adjustedPerformanceProfile.Reliability;
            var performanceProfileWithReliability = performanceGuesser.GetPerformanceProfile(applicationType, finalSliceServiceType, finalReliability, finalUserCount);
            
            // Determine final packet loss rate - prioritize SLA profile objective over calculated value
            var finalPacketLossRate = isPacketLossFromSla && packetLossRateFromSla.HasValue ? packetLossRateFromSla.Value : performanceProfileWithReliability.PacketLossRate;
            var isPacketLossEstimated = !isPacketLossFromSla && performanceProfileWithReliability.PacketLossEstimated;

            // Guess isolation level using the new service
            var (guessedIsolationLevel, isolationReason) = _isolationLevelGuesser.GuessIsolationLevelWithReason(
                finalSliceServiceType, 
                applicationType, 
                (int)adjustedPerformanceProfile.LatencyMs, 
                (double)adjustedPerformanceProfile.Reliability, 
                finalUserCount, 
                false // isMissionCritical - could be made configurable in the future
            );

            // Determine the scheduler algorithm
            var schedulerAlgorithm = schedulerGuesser.GuessScheduler(
                finalSliceServiceType, 
                9, // Default 5QI value (could be made configurable)
                (int)adjustedPerformanceProfile.LatencyMs, 
                (double)adjustedPerformanceProfile.Reliability, 
                finalUserCount, 
                applicationType
            );

            var result = new
            {
                sliceName = sliceName,
                detectedApplicationType = applicationType, // Keep for UI display only
                detectedSliceServiceType = finalSliceServiceType, // Add this field for frontend consistency
                detectedSliceType = finalSliceServiceType switch
                {
                    1 => "eMBB",
                    2 => "URLLC",
                    3 => "mMTC",
                    _ => "Unknown"
                }, // Keep for UI display only
                estimatedUserCount = finalUserCount,
                autoDefaults = new
                {
                    gbrKbps = gbr,
                    mbrKbps = mbr,
                    bandwidthMhz = bandwidth,
                    latencyRequirementMs = adjustedPerformanceProfile.LatencyMs,
                    reliability = adjustedPerformanceProfile.Reliability,
                    packetLossRate = finalPacketLossRate,
                    isEstimated = isPacketLossEstimated,
                    priority = finalPriority.ToString(),
                    isolation = guessedIsolationLevel.ToString(),
                    scheduler = schedulerAlgorithm.ToString()
                },
                sliceServiceType = finalSliceServiceType,
                sliceServiceTypeName = finalSliceServiceType switch
                {
                    1 => "eMBB (Enhanced Mobile Broadband)",
                    2 => "URLLC (Ultra-Reliable Low-Latency)",
                    3 => "mMTC (Massive Machine Type)",
                    _ => "Unknown"
                },
                isolationReason = isolationReason,
                isAutoDetected = !sliceServiceType.HasValue
            };

            return Ok(result);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while getting auto defaults for slice: {SliceName}", sliceName);
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while getting auto defaults for slice: {SliceName}", sliceName);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while getting auto defaults");
        }
    }


    /// <summary>
    /// Updates an existing network slice including status transitions.
    /// Valid transitions: Draft→Active/Terminated, Active→Deactive/Terminated, Deactive→Active/Terminated.
    /// Terminated status is final and cannot be changed.
    /// </summary>
    /// <param name="id">Network slice ID</param>
    /// <param name="updateDto">Network slice update data including optional status change</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Updated network slice with new status</returns>
    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(NetworkSliceDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<NetworkSliceDto>> UpdateAsync(Guid id, [FromBody] UpdateNetworkSliceDto updateDto, CancellationToken cancellationToken = default)
    {
        // Debug logging
        _logger.LogInformation("UpdateAsync called with ID: {Id}", id);
        _logger.LogInformation("UpdateDto: {@UpdateDto}", updateDto);
        _logger.LogInformation("ModelState.IsValid: {IsValid}", ModelState.IsValid);
        
        if (!ModelState.IsValid)
        {
            _logger.LogWarning("ModelState validation failed: {@ModelState}", ModelState);
            return BadRequest(ModelState);
        }

        try
        {
            var updatedSlice = await _networkSliceService.UpdateAsync(id, updateDto, cancellationToken);
            
            if (updatedSlice == null)
            {
                return NotFound($"Network slice with ID {id} not found");
            }

            return Ok(updatedSlice);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while updating network slice with ID {SliceId}", id);
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while updating network slice with ID {SliceId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while updating the network slice");
        }
    }

    /// <summary>
    /// Deletes a network slice. Only Draft slices can be deleted.
    /// </summary>
    /// <param name="id">Network slice ID</param>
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
            var deleted = await _networkSliceService.DeleteAsync(id, cancellationToken);
            
            if (!deleted)
            {
                return NotFound($"Network slice with ID {id} not found");
            }

            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while deleting network slice with ID {SliceId}", id);
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while deleting network slice with ID {SliceId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while deleting the network slice");
        }
    }

    /// <summary>
    /// Updates the status of a network slice.
    /// Valid transitions: Draft→Active/Terminated, Active→Deactive/Terminated, Deactive→Active/Terminated.
    /// Terminated status is final.
    /// </summary>
    /// <param name="id">Network slice ID</param>
    /// <param name="newStatus">New status to set</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Updated network slice with new status</returns>
    [HttpPatch("{id:guid}/status")]
    [ProducesResponseType(typeof(NetworkSliceDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<NetworkSliceDto>> UpdateStatusAsync(Guid id, CancellationToken cancellationToken = default)
    {
        try
        {
            // Request body'yi manuel olarak oku
            using var reader = new StreamReader(Request.Body);
            var requestBody = await reader.ReadToEndAsync();
            _logger.LogInformation("📥 Raw request body: {RequestBody}", requestBody);
            
            // JSON'dan string parse et
            var statusString = System.Text.Json.JsonSerializer.Deserialize<string>(requestBody);
            _logger.LogInformation("📥 Parsed status string: {StatusString}", statusString);
            
            // String'den enum'a çevir
            if (!Enum.TryParse<Status>(statusString, true, out var newStatus))
            {
                _logger.LogWarning("❌ Invalid status value: {StatusString}", statusString);
                return BadRequest($"Invalid status value: {statusString}");
            }
            
            _logger.LogInformation("🔄 UpdateStatusAsync called with ID: {Id}, NewStatus: {NewStatus}", id, newStatus);
            var updatedSlice = await _networkSliceService.UpdateStatusAsync(id, newStatus, cancellationToken);
            
            if (updatedSlice == null)
            {
                return NotFound($"Network slice with ID {id} not found");
            }

            return Ok(updatedSlice);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }

        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Operation was canceled while updating status of network slice with ID {SliceId}", id);
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while updating status of network slice with ID {SliceId}", id);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while updating the network slice status");
        }
    }

    /// <summary>
    /// Checks if a slice with the given name and service type already exists (case-insensitive)
    /// </summary>
    /// <param name="name">The slice name</param>
    /// <param name="serviceType">The service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>True if a slice with the given name and service type exists</returns>
    [HttpGet("check-name")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<bool>> CheckNameExistsAsync(
        [FromQuery] string name,
        [FromQuery] int serviceType,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(name))
            {
                return BadRequest(new { error = "Slice name is required" });
            }

            if (serviceType <= 0 || serviceType > 255)
            {
                return BadRequest(new { error = "Service type must be between 1 and 255" });
            }

            var exists = await _networkSliceService.ExistsSliceWithNameAndServiceTypeAsync(name, serviceType, cancellationToken);
            
            _logger.LogDebug("Name existence check for '{Name}' with service type {ServiceType}: {Exists}", name, serviceType, exists);
            
            return Ok(exists);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Invalid parameters for name existence check: {Name}, {ServiceType}", name, serviceType);
            return BadRequest(new { error = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking name existence for slice: {Name}, service type: {ServiceType}", name, serviceType);
            return StatusCode(StatusCodes.Status500InternalServerError, new { error = "An error occurred while checking name existence" });
        }
    }

    /// <summary>
    /// Generates a unique Slice Differentiator based on slice name and service type
    /// </summary>
    /// <param name="sliceName">The name of the slice</param>
    /// <param name="sliceServiceType">The service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Generated slice differentiator</returns>
    [HttpGet("generate-slice-differentiator")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<object>> GenerateSliceDifferentiatorAsync(
        [FromQuery] string sliceName,
        [FromQuery] int sliceServiceType,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(sliceName))
            {
                return BadRequest(new { error = "Slice name is required" });
            }

            if (sliceServiceType <= 0 || sliceServiceType > 255)
            {
                return BadRequest(new { error = "Slice service type must be between 1 and 255" });
            }

            var sliceDifferentiator = await _networkSliceService.GenerateSliceDifferentiatorAsync(sliceName, sliceServiceType);
            
            var result = new
            {
                sliceName = sliceName,
                sliceServiceType = sliceServiceType,
                sliceDifferentiator = sliceDifferentiator,
                sliceServiceTypeName = sliceServiceType switch
                {
                    1 => "eMBB (Enhanced Mobile Broadband)",
                    2 => "URLLC (Ultra-Reliable Low-Latency)",
                    3 => "mMTC (Massive Machine Type)",
                    _ => "Unknown"
                }
            };
            
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Invalid parameters for slice differentiator generation: {SliceName}, {SliceServiceType}", sliceName, sliceServiceType);
            return BadRequest(new { error = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while generating slice differentiator for slice: {SliceName}, service type: {SliceServiceType}", sliceName, sliceServiceType);
            return StatusCode(StatusCodes.Status500InternalServerError, new { error = "An error occurred while generating slice differentiator" });
        }
    }

    /// <summary>
    /// Recalculates packet loss rate based on updated reliability value
    /// </summary>
    /// <param name="applicationType">Application type</param>
    /// <param name="sliceServiceType">Slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="reliability">Updated reliability value</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Recalculated packet loss rate</returns>
    [HttpGet("recalculate-packet-loss-rate")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public ActionResult<object> RecalculatePacketLossRate(
        [FromQuery] string applicationType,
        [FromQuery] int sliceServiceType,
        [FromQuery] decimal reliability)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(applicationType))
            {
                return BadRequest("Application type is required");
            }

            if (sliceServiceType < 1 || sliceServiceType > 3)
            {
                return BadRequest("Slice service type must be between 1 and 3");
            }

            if (reliability < 0 || reliability >= 100)
            {
                return BadRequest("Reliability must be between 0 and less than 100");
            }

            // Get performance guesser service from DI container
            var performanceGuesser = HttpContext.RequestServices.GetRequiredService<IApplicationPerformanceGuesser>();

            // Get performance profile with the updated reliability for packet loss rate estimation
            var performanceProfile = performanceGuesser.GetPerformanceProfile(applicationType, sliceServiceType, reliability);

            var result = new
            {
                applicationType = applicationType,
                sliceServiceType = sliceServiceType,
                reliability = reliability,
                packetLossRate = performanceProfile.PacketLossRate,
                isEstimated = performanceProfile.PacketLossEstimated,
                sliceServiceTypeName = sliceServiceType switch
                {
                    1 => "eMBB (Enhanced Mobile Broadband)",
                    2 => "URLLC (Ultra-Reliable Low-Latency)",
                    3 => "mMTC (Massive Machine Type)",
                    _ => "Unknown"
                }
            };

            return Ok(result);
        }

        catch (Exception ex)
        {
            _logger.LogError(ex, "Error recalculating packet loss rate for application type: {ApplicationType}, slice service type: {SliceServiceType}, reliability: {Reliability}", 
                applicationType, sliceServiceType, reliability);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while recalculating packet loss rate");
        }
    }

    /// <summary>
    /// Determines the appropriate isolation level for a slice based on technical requirements
    /// </summary>
    /// <param name="sliceServiceType">Slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="applicationType">Application type</param>
    /// <param name="latencyMs">Latency requirement in milliseconds</param>
    /// <param name="reliability">Reliability requirement as percentage (0-100)</param>
    /// <param name="estimatedUserCount">Estimated number of users</param>
    /// <param name="isMissionCritical">Whether the application is mission critical</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Recommended isolation level with explanation</returns>
    [HttpGet("guess-isolation-level")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public ActionResult<object> GuessIsolationLevel(
        [FromQuery] int sliceServiceType,
        [FromQuery] string applicationType,
        [FromQuery] int latencyMs,
        [FromQuery] double reliability,
        [FromQuery] int estimatedUserCount,
        [FromQuery] bool isMissionCritical = false)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(applicationType))
            {
                return BadRequest("Application type is required");
            }

            if (sliceServiceType < 1 || sliceServiceType > 3)
            {
                return BadRequest("Slice service type must be between 1 and 3");
            }

            if (latencyMs < 0)
            {
                return BadRequest("Latency must be non-negative");
            }

            if (reliability < 0 || reliability > 100)
            {
                return BadRequest("Reliability must be between 0 and 100");
            }

            if (estimatedUserCount < 0)
            {
                return BadRequest("Estimated user count must be non-negative");
            }

            // Limit user count to prevent overflow and unrealistic results
            const int maxUserCount = 1000000; // 1 million users max
            if (estimatedUserCount > maxUserCount)
            {
                _logger.LogWarning("User count {UserCount} exceeds maximum limit {MaxUserCount}, capping to maximum", estimatedUserCount, maxUserCount);
                estimatedUserCount = maxUserCount;
            }

            var (level, reason) = _isolationLevelGuesser.GuessIsolationLevelWithReason(
                sliceServiceType, applicationType, latencyMs, reliability, estimatedUserCount, isMissionCritical);
            
            _logger.LogDebug("Isolation level guessed for {ApplicationType}, SST={SliceServiceType}, Latency={LatencyMs}ms, Reliability={Reliability}%, Users={UserCount}, MissionCritical={MissionCritical}: {Level} - {Reason}", 
                applicationType, sliceServiceType, latencyMs, reliability, estimatedUserCount, isMissionCritical, level, reason);
            
            return Ok(new
            {
                isolationLevel = level.ToString(),
                reason = reason,
                parameters = new
                {
                    sliceServiceType,
                    applicationType,
                    latencyMs,
                    reliability,
                    estimatedUserCount,
                    isMissionCritical
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while guessing isolation level");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while guessing isolation level");
        }
    }

    /// <summary>
    /// Determines the appropriate scheduler algorithm for a slice based on QoS and traffic parameters
    /// </summary>
    /// <param name="sliceServiceType">Slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="fiveQi">5G QoS Identifier (1-9, 65-70, 75, 79-80, 82-84)</param>
    /// <param name="latencyMs">Latency requirement in milliseconds</param>
    /// <param name="reliabilityPercent">Reliability requirement as percentage (0-100)</param>
    /// <param name="estimatedUserCount">Estimated number of users</param>
    /// <param name="applicationType">Application type</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Recommended scheduler algorithm with explanation</returns>
    [HttpGet("guess-scheduler")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public ActionResult<object> GuessScheduler(
        [FromQuery] int sliceServiceType,
        [FromQuery] int fiveQi,
        [FromQuery] int latencyMs,
        [FromQuery] double reliabilityPercent,
        [FromQuery] int estimatedUserCount,
        [FromQuery] string applicationType)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(applicationType))
            {
                return BadRequest("Application type is required");
            }

            if (sliceServiceType < 1 || sliceServiceType > 3)
            {
                return BadRequest("Slice service type must be between 1 and 3");
            }

            if (fiveQi < 1 || fiveQi > 84)
            {
                return BadRequest("5QI must be between 1 and 84");
            }

            if (latencyMs < 0)
            {
                return BadRequest("Latency must be non-negative");
            }

            if (reliabilityPercent < 0 || reliabilityPercent > 100)
            {
                return BadRequest("Reliability must be between 0 and 100");
            }

            if (estimatedUserCount < 0)
            {
                return BadRequest("Estimated user count must be non-negative");
            }

            // Limit user count to prevent overflow and unrealistic results
            const int maxUserCount = 1000000; // 1 million users max
            if (estimatedUserCount > maxUserCount)
            {
                _logger.LogWarning("User count {UserCount} exceeds maximum limit {MaxUserCount}, capping to maximum", estimatedUserCount, maxUserCount);
                estimatedUserCount = maxUserCount;
            }

            // Get scheduler guesser service from DI container
            var schedulerGuesser = HttpContext.RequestServices.GetRequiredService<ISchedulerGuesser>();

            var scheduler = schedulerGuesser.GuessScheduler(
                sliceServiceType, fiveQi, latencyMs, reliabilityPercent, estimatedUserCount, applicationType);
            
            _logger.LogDebug("Scheduler guessed for {ApplicationType}, SST={SliceServiceType}, 5QI={FiveQi}, Latency={LatencyMs}ms, Reliability={ReliabilityPercent}%, Users={UserCount}: {Scheduler}", 
                applicationType, sliceServiceType, fiveQi, latencyMs, reliabilityPercent, estimatedUserCount, scheduler);
            
            return Ok(new
            {
                schedulerAlgorithm = scheduler.ToString(),
                parameters = new
                {
                    sliceServiceType,
                    fiveQi,
                    latencyMs,
                    reliabilityPercent,
                    estimatedUserCount,
                    applicationType
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while guessing scheduler");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while guessing scheduler");
        }
    }

    /// <summary>
    /// Gets available application types
    /// </summary>
    /// <returns>List of available application types</returns>
    [HttpGet("application-types")]
    [ProducesResponseType(typeof(List<string>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public ActionResult<List<string>> GetApplicationTypes()
    {
        try
        {
            var applicationTypes = new List<string>
            {
                "hd_video", "cloud_gaming", "vr_ar", "remote_surgery", "factory_automation",
                "smart_grid", "smart_city", "iot_sensors", "autonomous_vehicles", "telemedicine",
                "video_conferencing", "live_streaming", "online_gaming", "file_transfer",
                "web_browsing", "email", "voice_call", "video_call", "messaging", "social_media",
                "secure_communication", "generic"
            };

            return Ok(applicationTypes);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting application types");
            return StatusCode(StatusCodes.Status500InternalServerError, "Internal server error");
        }
    }

    /// <summary>
    /// Gets NF instances based on slice type and application type
    /// </summary>
    /// <param name="sliceType">Slice type (eMBB, URLLC, mMTC)</param>
    /// <param name="applicationType">Application type</param>
    /// <returns>NF instance configuration</returns>
    [HttpGet("nf-instances")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public ActionResult<object> GetNfInstances(
        [FromQuery] string sliceType,
        [FromQuery] string applicationType)
    {
        try
        {
            _logger.LogInformation("Getting NF instances for slice type: {SliceType}, application type: {ApplicationType}", 
                sliceType, applicationType);

            var nfInstances = _nfInstanceSelector.Select(sliceType, applicationType);
            
            _logger.LogDebug("NF instances selected: {@NfInstances}", nfInstances);
            
            return Ok(nfInstances);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Invalid parameters for NF instance selection");
            return BadRequest(new { error = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while getting NF instances");
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while getting NF instances");
        }
    }

    /// <summary>
    /// Generates slice requirements using AI/LLM based on user input and auto-detection results
    /// </summary>
    /// <param name="request">Request containing slice information and auto-detection results</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Generated requirements response with selected metrics</returns>
    [RequestTimeout(900)]
    [HttpPost("generate-requirements")]
    [ProducesResponseType(typeof(GenerateRequirementsResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<GenerateRequirementsResponseDto>> GenerateRequirementsAsync(
        [FromBody] GenerateRequirementsRequestDto request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            _logger.LogInformation("Generating requirements for slice: {SliceName}", request.SliceName);
            _logger.LogInformation("=== CONTROLLER DEBUG ===");
            _logger.LogInformation("Request.UserPrompt: '{UserPrompt}'", request.UserPrompt);
            _logger.LogInformation("Request.DetectedApplicationType: '{DetectedApplicationType}'", request.DetectedApplicationType);
            _logger.LogInformation("Request.DetectedSliceType: '{DetectedSliceType}'", request.DetectedSliceType);
            _logger.LogInformation("Request.AutoDetectionResults: {@AutoDetectionResults}", request.AutoDetectionResults);
            _logger.LogInformation("=========================");
            
            var result = await _requirementsGenerationService.GenerateRequirementsAsync(request, cancellationToken);
            
            return Ok(result);
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogWarning(ex, "Requirements generation was canceled for slice: {SliceName}", request.SliceName);
            return StatusCode(StatusCodes.Status408RequestTimeout, "Request timeout - operation was canceled");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred while generating requirements for slice: {SliceName}", request.SliceName);
            return StatusCode(StatusCodes.Status500InternalServerError, "An error occurred while generating requirements");
        }
    }

} 