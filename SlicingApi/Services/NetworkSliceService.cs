using AutoMapper;
using SlicingApi.Models;
using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;
using SlicingApi.Repositories;
using System.Text.RegularExpressions;
using System.ComponentModel.DataAnnotations;

namespace SlicingApi.Services;

/// <summary>
/// Service for managing network slices with comprehensive business logic including validation,
/// automatic defaults application, rule-based NF instance selection, and status management.
/// Supports both simple and advanced slice creation modes with hybrid capabilities.
/// </summary>
public class NetworkSliceService : INetworkSliceService
{
    private readonly INetworkSliceRepository _repository;
    private readonly IResourceProfileService _resourceProfileService;
    private readonly IResourceProfileNfCapacityService _nfCapacityService;
    private readonly ISlaProfileService _slaProfileService;
    private readonly IMapper _mapper;
    private readonly ILogger<NetworkSliceService> _logger;
    private readonly ITrafficProfileResolver _trafficProfileResolver;
    private readonly IChargingPolicyAssigner _chargingPolicyAssigner;
    private readonly ISliceDefaultsHandler _sliceDefaultsHandler;
    private readonly ISliceDifferentiatorGenerator _sliceDifferentiatorGenerator;
    private readonly IApplicationPerformanceGuesser _applicationPerformanceGuesser;
    private readonly SlicingValidator _slicingValidator;

    /// <summary>
    /// Initializes a new instance of the NetworkSliceService with required dependencies
    /// </summary>
    /// <param name="repository">Network slice repository for data access</param>
    /// <param name="resourceProfileService">Resource profile service for capacity management</param>
    /// <param name="nfCapacityService">NF capacity service for network function management</param>
    /// <param name="slaProfileService">SLA profile service for quality of service management</param>
    /// <param name="mapper">AutoMapper for object mapping</param>
    /// <param name="logger">Logger for diagnostic information</param>
    /// <param name="trafficProfileResolver">Traffic profile resolver for QoS determination</param>
    /// <param name="chargingPolicyAssigner">Charging policy assigner for billing configuration</param>
    /// <param name="sliceDefaultsHandler">Slice defaults handler for automatic parameter setting</param>
    /// <param name="sliceDifferentiatorGenerator">Slice differentiator generator for unique identifiers</param>
    /// <param name="applicationPerformanceGuesser">Application performance guesser for NF instance selection</param>
    /// <param name="slicingValidator">Slicing validator for business rule validation</param>
    public NetworkSliceService(
        INetworkSliceRepository repository, 
        IResourceProfileService resourceProfileService,
        IResourceProfileNfCapacityService nfCapacityService,
        ISlaProfileService slaProfileService,
        IMapper mapper, 
        ILogger<NetworkSliceService> logger,
        ITrafficProfileResolver trafficProfileResolver,
        IChargingPolicyAssigner chargingPolicyAssigner,
        ISliceDefaultsHandler sliceDefaultsHandler,
        ISliceDifferentiatorGenerator sliceDifferentiatorGenerator,
        IApplicationPerformanceGuesser applicationPerformanceGuesser,
        SlicingValidator slicingValidator)
    {
        _repository = repository;
        _resourceProfileService = resourceProfileService;
        _nfCapacityService = nfCapacityService;
        _slaProfileService = slaProfileService;
        _mapper = mapper;
        _logger = logger;
        _trafficProfileResolver = trafficProfileResolver;
        _chargingPolicyAssigner = chargingPolicyAssigner;
        _sliceDefaultsHandler = sliceDefaultsHandler;
        _sliceDifferentiatorGenerator = sliceDifferentiatorGenerator;
        _applicationPerformanceGuesser = applicationPerformanceGuesser;
        _slicingValidator = slicingValidator;
    }

    /// <summary>
    /// Retrieves all network slices from the repository (excludes terminated)
    /// </summary>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Collection of network slice DTOs</returns>
    public async Task<IEnumerable<NetworkSliceDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            var slices = await _repository.GetAllAsync(cancellationToken);
            return _mapper.Map<IEnumerable<NetworkSliceDto>>(slices);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all network slices");
            throw;
        }
    }

    /// <summary>
    /// Retrieves all network slices including terminated ones (for admin/filter purposes)
    /// </summary>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Collection of all network slice DTOs including terminated</returns>
    public async Task<IEnumerable<NetworkSliceDto>> GetAllIncludingTerminatedAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            var slices = await _repository.GetAllIncludingTerminatedAsync(cancellationToken);
            return _mapper.Map<IEnumerable<NetworkSliceDto>>(slices);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all network slices including terminated");
            throw;
        }
    }

    /// <summary>
    /// Retrieves network slices filtered by their current status
    /// </summary>
    /// <param name="status">Status to filter by (Draft, Active, Deactive, Terminated)</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Collection of network slice DTOs with the specified status</returns>
    public async Task<IEnumerable<NetworkSliceDto>> GetByStatusAsync(Status status, CancellationToken cancellationToken = default)
    {
        try
        {
            var slices = await _repository.GetAllAsync(cancellationToken);
            var filteredSlices = slices.Where(s => s.Status == status);
            return _mapper.Map<IEnumerable<NetworkSliceDto>>(filteredSlices);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving network slices by status: {Status}", status);
            throw;
        }
    }

    /// <summary>
    /// Retrieves a specific network slice by its unique identifier
    /// </summary>
    /// <param name="id">Unique identifier of the network slice</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Network slice DTO if found, null otherwise</returns>
    public async Task<NetworkSliceDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            var slice = await _repository.GetByIdAsync(id, cancellationToken);
            return slice != null ? _mapper.Map<NetworkSliceDto>(slice) : null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving network slice with id: {Id}", id);
            throw;
        }
    }

    /// <summary>
    /// Creates a new network slice with comprehensive validation and automatic defaults application.
    /// Supports both simple mode (basic fields) and advanced mode (with QoS parameters and rule-based NF instance selection).
    /// </summary>
    /// <param name="createDto">Network slice creation data with hybrid capabilities</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Created network slice DTO</returns>
    /// <exception cref="ArgumentException">Thrown when validation fails or required parameters are missing</exception>
    /// <exception cref="InvalidOperationException">Thrown when business rules are violated</exception>
    public async Task<NetworkSliceDto> CreateAsync(CreateNetworkSliceDto createDto, CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("🔍 DEBUG: NetworkSliceService.CreateAsync called with UserCount: {UserCount}", createDto.UserCount);
            _logger.LogInformation("🔍 DEBUG: NetworkSliceService.CreateAsync called with SliceServiceType: {SliceServiceType}", createDto.SliceServiceType);
            
            // Step 1: Apply automatic QoS defaults based on slice name and application type
            _sliceDefaultsHandler.ApplyDefaults(createDto);
            
            _logger.LogInformation("🔍 DEBUG: After ApplyDefaults - UserCount: {UserCount}", createDto.UserCount);
            _logger.LogInformation("🔍 DEBUG: After ApplyDefaults - SliceServiceType: {SliceServiceType}", createDto.SliceServiceType);
            
                    // Step 2: Validate DTO against business rules and constraints
        _logger.LogInformation("🔍 DEBUG: Before ValidateSlice - UserCount: {UserCount}", createDto.UserCount);
        ValidateSlice(createDto);
        _logger.LogInformation("🔍 DEBUG: After ValidateSlice - UserCount: {UserCount}", createDto.UserCount);
            
            // Step 2.1: Additional validation using SlicingValidator
            var slicingValidationResult = _slicingValidator.ValidateSliceCreation(createDto);
            if (!slicingValidationResult.IsValid)
            {
                throw new ArgumentException(string.Join("; ", slicingValidationResult.Errors));
            }
            
            // Step 3: Generate unique slice differentiator if not provided
            if (string.IsNullOrWhiteSpace(createDto.SliceDifferentiator))
            {
                if (!createDto.SliceServiceType.HasValue)
                {
                    throw new ArgumentException("SliceServiceType is required to generate slice differentiator");
                }
                createDto.SliceDifferentiator = await GenerateSliceDifferentiatorAsync(createDto.Name, createDto.SliceServiceType.Value);
            }
            
            // Step 4: Handle Rule-based NF Instance Selection for advanced mode
            if (createDto.IsAdvancedMode && !string.IsNullOrWhiteSpace(createDto.ApplicationType))
            {
                // Map slice service type to slice type string for NF instance selection
                var sliceType = createDto.SliceServiceType switch
                {
                    1 => "eMBB",
                    2 => "URLLC",
                    3 => "mMTC",
                    _ => "eMBB" // Default to eMBB for unknown service types
                };

                // Use ApplicationPerformanceGuesser to determine optimal NF instance counts
                var performanceProfile = _applicationPerformanceGuesser.Predict(sliceType, createDto.SliceDifferentiator, createDto.ApplicationType);
                
                _logger.LogInformation("Rule-based NF instance selection for {SliceType}+{ApplicationType}: AMF={AMF}, SMF={SMF}, UPF={UPF}", 
                    sliceType, createDto.ApplicationType, 
                    performanceProfile.NfInstances["AMF"], 
                    performanceProfile.NfInstances["SMF"], 
                    performanceProfile.NfInstances["UPF"]);
            }

            // Step 5: Map DTO to entity and set system-generated fields
            _logger.LogInformation("🔍 DEBUG: Before mapping - DTO UserCount: {UserCount}, DTO ApplicationType: {ApplicationType}", 
                createDto.UserCount, createDto.ApplicationType);
            
            var slice = _mapper.Map<NetworkSlice>(createDto);
            
            _logger.LogInformation("🔍 DEBUG: After mapping - Entity UserCount: {UserCount}, Entity ApplicationType: {ApplicationType}", 
                slice.UserCount, slice.ApplicationType);
            
            slice.Id = Guid.NewGuid();
            slice.CreatedAt = DateTime.UtcNow;
            slice.UpdatedAt = DateTime.UtcNow;
            
            _logger.LogInformation("🔍 DEBUG: After setting system fields - Entity UserCount: {UserCount}, Entity ApplicationType: {ApplicationType}", 
                slice.UserCount, slice.ApplicationType);
            
            // Step 6: Apply remaining business logic defaults (non-QoS related)
            await ApplyRemainingDefaultsAsync(slice, createDto, cancellationToken);
            
            _logger.LogInformation("🔍 DEBUG: Before repository save - Entity UserCount: {UserCount}, Entity ApplicationType: {ApplicationType}", 
                slice.UserCount, slice.ApplicationType);
            
            // Step 7: Persist the slice to the repository
            await _repository.CreateAsync(slice, cancellationToken);
            
            _logger.LogInformation("Created network slice with id: {Id}", slice.Id);
            
            // Step 8: Return the created slice as DTO
            return _mapper.Map<NetworkSliceDto>(slice);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating network slice");
            throw;
        }
    }

    /// <summary>
    /// Updates an existing network slice with partial update support and status transition validation.
    /// Only allows updates to slices that are not in a final state (Terminated).
    /// </summary>
    /// <param name="id">Unique identifier of the network slice to update</param>
    /// <param name="updateDto">Update data containing the fields to modify</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Updated network slice DTO if successful, null if slice not found</returns>
    /// <exception cref="ArgumentException">Thrown when validation fails</exception>
    /// <exception cref="InvalidOperationException">Thrown when status transition is invalid</exception>
    public async Task<NetworkSliceDto?> UpdateAsync(Guid id, UpdateNetworkSliceDto updateDto, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            // First check existing slice
            var existingSliceDto = await GetByIdAsync(id, cancellationToken);
            if (existingSliceDto == null)
                return null;

            // Validation - sadece değişen alanları kontrol et
            ValidateSliceForUpdate(updateDto, existingSliceDto);
            
            // Additional validation using SlicingValidator
            var slicingValidationResult = _slicingValidator.ValidateSliceUpdate(updateDto, existingSliceDto);
            if (!slicingValidationResult.IsValid)
            {
                throw new ArgumentException(string.Join("; ", slicingValidationResult.Errors));
            }
            
            // Status transition validation
            if (updateDto.Status.HasValue)
            {
                ValidateStatusTransition(existingSliceDto.Status, updateDto.Status.Value);
            }

            // Resource profile validation is no longer needed - rule-based NF instance selection is used instead

            var slice = _mapper.Map<NetworkSlice>(existingSliceDto);
            _mapper.Map(updateDto, slice); // Partial update
            slice.UpdatedAt = DateTime.UtcNow;

            await _repository.UpdateAsync(slice, cancellationToken);
            
            _logger.LogInformation("Updated network slice with id: {Id}", id);
            return _mapper.Map<NetworkSliceDto>(slice);
        }

        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating network slice with id: {Id}", id);
            throw;
        }
    }

    /// <summary>
    /// Deletes a network slice. Only Draft status slices can be deleted to maintain data integrity.
    /// </summary>
    /// <param name="id">Unique identifier of the network slice to delete</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>True if slice was deleted successfully, false if slice not found</returns>
    /// <exception cref="InvalidOperationException">Thrown when attempting to delete a non-Draft slice</exception>
    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            var slice = await GetByIdAsync(id, cancellationToken);
            if (slice == null)
                return false;

            // Business rule: Only Draft and Deactive slices can be deleted
            if (!CanSliceBeDeleted(slice))
            {
                throw new InvalidOperationException($"Cannot delete slice with status '{slice.Status}'. Only Draft and Deactive slices can be deleted.");
            }

            // Soft delete: Repository will set status to Terminated
            await _repository.DeleteAsync(id, cancellationToken);
            
            _logger.LogInformation("Soft deleted network slice with id: {Id} (status set to Terminated)", id);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting network slice with id: {Id}", id);
            throw;
        }
    }

    /// <summary>
    /// Checks if a network slice exists with the specified identifier
    /// </summary>
    /// <param name="id">Unique identifier to check</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>True if slice exists, false otherwise</returns>
    public async Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            return await _repository.ExistsAsync(id, cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking existence of network slice with id: {Id}", id);
            throw;
        }
    }

    /// <summary>
    /// Updates the status of a network slice with transition validation.
    /// Validates that the status transition is allowed according to business rules.
    /// </summary>
    /// <param name="id">Unique identifier of the network slice</param>
    /// <param name="newStatus">New status to assign to the slice</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Updated network slice DTO if successful, null if slice not found</returns>
    /// <exception cref="ArgumentException">Thrown when status transition is invalid</exception>
    public async Task<NetworkSliceDto?> UpdateStatusAsync(Guid id, Status newStatus, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            var existingSliceDto = await GetByIdAsync(id, cancellationToken);
            if (existingSliceDto == null)
                return null;

            // Validate status transition
            ValidateStatusTransition(existingSliceDto.Status, newStatus);

            var slice = _mapper.Map<NetworkSlice>(existingSliceDto);
            slice.Status = newStatus;
            slice.UpdatedAt = DateTime.UtcNow;

            await _repository.UpdateAsync(slice, cancellationToken);
            
            _logger.LogInformation("Updated status of network slice with id: {Id} from {OldStatus} to {NewStatus}", 
                id, existingSliceDto.Status, newStatus);
            
            return _mapper.Map<NetworkSliceDto>(slice);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating status of network slice with id: {Id} to {NewStatus}", id, newStatus);
            throw;
        }
    }

    /// <summary>
    /// Gets the list of valid status transitions for a given current status.
    /// Used by the frontend to determine which status options should be available.
    /// </summary>
    /// <param name="currentStatus">Current status of the network slice</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Collection of valid status transition options</returns>
    public async Task<IEnumerable<string>> GetValidStatusTransitionsAsync(Status currentStatus, CancellationToken cancellationToken = default)
    {
        try
        {
            var validTransitions = GetValidTransitionsForStatus(currentStatus);
            return await Task.FromResult(validTransitions);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting valid status transitions for status: {Status}", currentStatus);
            throw;
        }
    }

    /// <summary>
    /// Reassigns multiple network slices to a new SLA profile.
    /// This operation is used for bulk management of slice SLA profile assignments.
    /// </summary>
    /// <param name="sliceIds">List of slice identifiers to reassign</param>
    /// <param name="newProfileId">New SLA profile identifier</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <exception cref="ArgumentException">Thrown when validation fails</exception>
    public async Task ReassignSlicesToProfileAsync(List<Guid> sliceIds, Guid newProfileId, CancellationToken cancellationToken = default)
    {
        try
        {
            if (sliceIds == null || !sliceIds.Any())
            {
                throw new ArgumentException("Slice IDs list cannot be null or empty");
            }

            if (newProfileId == Guid.Empty)
            {
                throw new ArgumentException("New profile ID cannot be empty");
            }

            // Validate that the new SLA profile exists
            var profileExists = await _slaProfileService.ExistsAsync(newProfileId, cancellationToken);
            if (!profileExists)
            {
                throw new ArgumentException($"SLA profile with ID {newProfileId} does not exist");
            }

            // Reassign each slice to the new profile
            foreach (var sliceId in sliceIds)
            {
                var slice = await _repository.GetByIdAsync(sliceId, cancellationToken);
                if (slice != null)
                {
                    // Update the slice's SLA profile ID
                    slice.SlaProfileId = newProfileId;
                    slice.UpdatedAt = DateTime.UtcNow;
                    
                    // Update the slice in the database
                    await _repository.UpdateAsync(slice, cancellationToken);
                    
                    _logger.LogInformation("Successfully reassigned slice {SliceId} to SLA profile {ProfileId}", sliceId, newProfileId);
                }
                else
                {
                    _logger.LogWarning("Slice with ID {SliceId} not found during reassignment", sliceId);
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error reassigning slices to profile {ProfileId}", newProfileId);
            throw;
        }
    }

    #region Private Validation Methods

    /// <summary>
    /// Ensures that a GUID parameter is not empty
    /// </summary>
    /// <param name="id">The GUID to validate</param>
    /// <param name="parameterName">Name of the parameter for error reporting</param>
    /// <exception cref="ArgumentException">Thrown when the GUID is empty</exception>
    private static void EnsureValidId(Guid id, string parameterName)
    {
        if (id == Guid.Empty)
        {
            throw new ArgumentException($"{parameterName} cannot be empty", parameterName);
        }
    }

    /// <summary>
    /// Validates a network slice creation DTO against business rules and constraints
    /// </summary>
    /// <param name="slice">The slice DTO to validate</param>
    /// <exception cref="ArgumentException">Thrown when validation fails</exception>
    private void ValidateSlice(CreateNetworkSliceDto slice)
    {
        if (string.IsNullOrWhiteSpace(slice.Name))
        {
            throw new ArgumentException("Slice name is required");
        }

        if (slice.Name.Length > 255)
        {
            throw new ArgumentException("Slice name cannot exceed 255 characters");
        }

        if (slice.SliceServiceType.HasValue && (slice.SliceServiceType.Value < 0 || slice.SliceServiceType.Value > 255))
        {
            throw new ArgumentException("Slice service type must be between 0 and 255");
        }

        if (string.IsNullOrWhiteSpace(slice.SliceDifferentiator))
        {
            throw new ArgumentException("Slice differentiator is required");
        }

        if (!Regex.IsMatch(slice.SliceDifferentiator, @"^[0-9A-Fa-f]{1,6}$"))
        {
            throw new ArgumentException("Slice differentiator must be a valid hex string (1-6 characters)");
        }

        // UserCount validation - allow 0 for auto-detection, but validate if provided
        if (slice.UserCount > 0 && slice.UserCount > 1000000)
        {
            throw new ArgumentException("User count cannot exceed 1,000,000");
        }
        
        // If UserCount is 0 or negative, it will be auto-detected by SliceDefaultsHandler
        if (slice.UserCount < 0)
        {
            throw new ArgumentException("User count cannot be negative");
        }

        // ========== MANTIKSAL TUTARLILIK KONTROLLERİ ==========
        
        // MBR >= GBR validation
        if (slice.GbrKbps.HasValue && slice.MbrKbps.HasValue && slice.MbrKbps.Value < slice.GbrKbps.Value)
        {
            throw new ArgumentException("MBR (Maximum Bit Rate) must be greater than or equal to GBR (Guaranteed Bit Rate)");
        }

        // Bandwidth validation - must be positive if provided
        if (slice.BandwidthMhz.HasValue && slice.BandwidthMhz.Value <= 0)
        {
            throw new ArgumentException("Bandwidth must be greater than 0");
        }

        // GBR validation - must be positive if provided
        if (slice.GbrKbps.HasValue && slice.GbrKbps.Value <= 0)
        {
            throw new ArgumentException("GBR (Guaranteed Bit Rate) must be greater than 0");
        }

        // MBR validation - must be positive if provided
        if (slice.MbrKbps.HasValue && slice.MbrKbps.Value <= 0)
        {
            throw new ArgumentException("MBR (Maximum Bit Rate) must be greater than 0");
        }

        // Latency validation - must be positive if provided
        if (slice.LatencyRequirementMs.HasValue && slice.LatencyRequirementMs.Value <= 0)
        {
            throw new ArgumentException("Latency requirement must be greater than 0");
        }

        // Reliability validation - must be between 0 and 100
        if (slice.Reliability.HasValue && (slice.Reliability.Value < 0 || slice.Reliability.Value > 100))
        {
            throw new ArgumentException("Reliability must be between 0 and 100");
        }

        // Packet Loss Rate validation - must be between 0 and 100
        if (slice.PacketLossRate.HasValue && (slice.PacketLossRate.Value < 0 || slice.PacketLossRate.Value > 100))
        {
            throw new ArgumentException("Packet Loss Rate must be between 0 and 100");
        }

        // Reliability + Packet Loss Rate validation - combined should not exceed threshold (150% with 50% tolerance)
        // DISABLED - Validation commented out
        /*
        if (slice.Reliability.HasValue && slice.PacketLossRate.HasValue)
        {
            var expectedPacketLoss = 100m - slice.Reliability.Value;
            var toleranceLimit = expectedPacketLoss * 1.5m; // 50% tolerance like backend logic
            var maxAllowedCombined = 100m + toleranceLimit;
            
            if ((slice.Reliability.Value + slice.PacketLossRate.Value) > maxAllowedCombined)
            {
                throw new ArgumentException($"Reliability and Packet Loss Rate combined cannot exceed {maxAllowedCombined:F1}% (100% + 50% tolerance)");
            }
        }
        */



        // Coverage Areas validation
        var isActiveSlice = slice.Status.HasValue && slice.Status.Value == Status.Active;
        var coverageValidation = CoverageAreaValidator.ValidateForActiveSlice(slice.CoverageAreas, isActiveSlice);
        if (!coverageValidation.IsValid)
        {
            throw new ArgumentException(coverageValidation.ErrorMessage!);
        }
    }

    /// <summary>
    /// Validates a network slice update DTO against business rules and existing slice constraints
    /// </summary>
    /// <param name="updateDto">The update DTO to validate</param>
    /// <param name="existingSlice">The existing slice for comparison</param>
    /// <exception cref="ArgumentException">Thrown when validation fails</exception>
    private void ValidateSliceForUpdate(UpdateNetworkSliceDto updateDto, NetworkSliceDto existingSlice)
    {
        if (!string.IsNullOrWhiteSpace(updateDto.Name) && updateDto.Name.Length > 255)
        {
            throw new ArgumentException("Slice name cannot exceed 255 characters");
        }

        if (updateDto.SliceServiceType.HasValue && (updateDto.SliceServiceType.Value < 0 || updateDto.SliceServiceType.Value > 255))
        {
            throw new ArgumentException("Slice service type must be between 0 and 255");
        }

        if (!string.IsNullOrWhiteSpace(updateDto.SliceDifferentiator) && !Regex.IsMatch(updateDto.SliceDifferentiator, @"^[0-9A-Fa-f]{1,6}$"))
        {
            throw new ArgumentException("Slice differentiator must be a valid hex string (1-6 characters)");
        }

        if (updateDto.UserCount.HasValue && (updateDto.UserCount.Value < 1 || updateDto.UserCount.Value > 1000000))
        {
            throw new ArgumentException("User count must be between 1 and 1,000,000");
        }

        // ========== MANTIKSAL TUTARLILIK KONTROLLERİ ==========
        
        // MBR >= GBR validation
        if (updateDto.GbrKbps.HasValue && updateDto.MbrKbps.HasValue && updateDto.MbrKbps.Value < updateDto.GbrKbps.Value)
        {
            throw new ArgumentException("MBR (Maximum Bit Rate) must be greater than or equal to GBR (Guaranteed Bit Rate)");
        }

        // Bandwidth validation - must be positive if provided
        if (updateDto.BandwidthMhz.HasValue && updateDto.BandwidthMhz.Value <= 0)
        {
            throw new ArgumentException("Bandwidth must be greater than 0");
        }

        // GBR validation - must be positive if provided
        if (updateDto.GbrKbps.HasValue && updateDto.GbrKbps.Value <= 0)
        {
            throw new ArgumentException("GBR (Guaranteed Bit Rate) must be greater than 0");
        }

        // MBR validation - must be positive if provided
        if (updateDto.MbrKbps.HasValue && updateDto.MbrKbps.Value <= 0)
        {
            throw new ArgumentException("MBR (Maximum Bit Rate) must be greater than 0");
        }

        // Latency validation - must be positive if provided
        if (updateDto.LatencyRequirementMs.HasValue && updateDto.LatencyRequirementMs.Value <= 0)
        {
            throw new ArgumentException("Latency requirement must be greater than 0");
        }

        // Reliability validation - must be between 0 and 100
        if (updateDto.Reliability.HasValue && (updateDto.Reliability.Value < 0 || updateDto.Reliability.Value > 100))
        {
            throw new ArgumentException("Reliability must be between 0 and 100");
        }

        // Packet Loss Rate validation - must be between 0 and 100
        if (updateDto.PacketLossRate.HasValue && (updateDto.PacketLossRate.Value < 0 || updateDto.PacketLossRate.Value > 100))
        {
            throw new ArgumentException("Packet Loss Rate must be between 0 and 100");
        }

        // Reliability + Packet Loss Rate validation - combined should not exceed threshold (150% with 50% tolerance)
        // DISABLED - Validation commented out
        /*
        if (updateDto.Reliability.HasValue && updateDto.PacketLossRate.HasValue)
        {
            var expectedPacketLoss = 100m - updateDto.Reliability.Value;
            var toleranceLimit = expectedPacketLoss * 1.5m; // 50% tolerance like backend logic
            var maxAllowedCombined = 100m + toleranceLimit;
            
            if ((updateDto.Reliability.Value + updateDto.PacketLossRate.Value) > maxAllowedCombined)
            {
                throw new ArgumentException($"Reliability and Packet Loss Rate combined cannot exceed {maxAllowedCombined:F1}% (100% + 50% tolerance)");
            }
        }
        */



        // Coverage Areas validation
        var isUpdatingToActive = updateDto.Status.HasValue && updateDto.Status.Value == Status.Active;
        var coverageValidation = CoverageAreaValidator.ValidateForActiveSlice(updateDto.CoverageAreas, isUpdatingToActive);
        if (!coverageValidation.IsValid)
        {
            throw new ArgumentException(coverageValidation.ErrorMessage!);
        }
    }

    /// <summary>
    /// Validates slice parameters against technical constraints and business rules
    /// </summary>
    /// <param name="sliceServiceType">Slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="sliceDifferentiator">Slice differentiator hex string</param>
    /// <param name="gbrKbps">Guaranteed bit rate in Kbps</param>
    /// <param name="mbrKbps">Maximum bit rate in Kbps</param>
    /// <param name="latencyRequirementMs">Latency requirement in milliseconds</param>
    /// <returns>True if slice parameters are valid</returns>
    private bool IsValidSlice(int sliceServiceType, string sliceDifferentiator, 
        int gbrKbps, int mbrKbps, decimal latencyRequirementMs)
    {
        // Validate slice service type
        if (sliceServiceType < 1 || sliceServiceType > 3)
        {
            _logger.LogWarning("Invalid slice service type: {SliceServiceType}", sliceServiceType);
            return false;
        }

        // Validate slice differentiator format
        if (string.IsNullOrWhiteSpace(sliceDifferentiator) || !Regex.IsMatch(sliceDifferentiator, @"^[0-9A-Fa-f]{1,6}$"))
        {
            _logger.LogWarning("Invalid slice differentiator format: {SliceDifferentiator}", sliceDifferentiator);
            return false;
        }

        // Validate QoS parameters based on slice service type
        switch (sliceServiceType)
        {
            case 1: // eMBB - Enhanced Mobile Broadband
                if (gbrKbps < 100 || gbrKbps > 1000000) // 100 Kbps to 1 Gbps
                {
                    _logger.LogWarning("eMBB GBR out of range: {GbrKbps} Kbps", gbrKbps);
                    return false;
                }
                if (mbrKbps < gbrKbps || mbrKbps > 1000000)
                {
                    _logger.LogWarning("eMBB MBR must be >= GBR and <= 1Gbps: {MbrKbps} Kbps", mbrKbps);
                    return false;
                }
                if (latencyRequirementMs < 1 || latencyRequirementMs > 100) // 1-100ms
                {
                    _logger.LogWarning("eMBB latency out of range: {LatencyMs} ms", latencyRequirementMs);
                    return false;
                }
                break;

            case 2: // URLLC - Ultra-Reliable Low-Latency Communication
                if (gbrKbps < 10 || gbrKbps > 100000) // 10 Kbps to 100 Mbps
                {
                    _logger.LogWarning("URLLC GBR out of range: {GbrKbps} Kbps", gbrKbps);
                    return false;
                }
                if (mbrKbps < gbrKbps || mbrKbps > 100000)
                {
                    _logger.LogWarning("URLLC MBR must be >= GBR and <= 100Mbps: {MbrKbps} Kbps", mbrKbps);
                    return false;
                }
                if (latencyRequirementMs < 0.1m || latencyRequirementMs > 10) // 0.1-10ms
                {
                    _logger.LogWarning("URLLC latency out of range: {LatencyMs} ms", latencyRequirementMs);
                    return false;
                }
                break;

            case 3: // mMTC - Massive Machine Type Communication
                if (gbrKbps < 1 || gbrKbps > 10000) // 1 Kbps to 10 Mbps
                {
                    _logger.LogWarning("mMTC GBR out of range: {GbrKbps} Kbps", gbrKbps);
                    return false;
                }
                if (mbrKbps < gbrKbps || mbrKbps > 10000)
                {
                    _logger.LogWarning("mMTC MBR must be >= GBR and <= 10Mbps: {MbrKbps} Kbps", mbrKbps);
                    return false;
                }
                if (latencyRequirementMs < 10 || latencyRequirementMs > 1000) // 10-1000ms
                {
                    _logger.LogWarning("mMTC latency out of range: {LatencyMs} ms", latencyRequirementMs);
                    return false;
                }
                break;

            default:
                _logger.LogWarning("Unknown slice service type: {SliceServiceType}", sliceServiceType);
                return false;
        }

        return true;
    }

    /// <summary>
    /// Validates that a status transition is allowed according to business rules
    /// </summary>
    /// <param name="currentStatus">Current status of the slice</param>
    /// <param name="newStatus">New status to transition to</param>
    /// <exception cref="ArgumentException">Thrown when the status transition is invalid</exception>
    private static void ValidateStatusTransition(Status currentStatus, Status newStatus)
    {
        if (!IsValidStatusTransition(currentStatus, newStatus))
        {
            var validTransitions = GetValidTransitionsForStatus(currentStatus);
            throw new ArgumentException($"Invalid status transition from {currentStatus} to {newStatus}. Valid transitions: {string.Join(", ", validTransitions)}");
        }
    }

    /// <summary>
    /// Determines if a network slice can be deleted based on its current status
    /// </summary>
    /// <param name="slice">The slice to check</param>
    /// <returns>True if the slice can be deleted, false otherwise</returns>
    private static bool CanSliceBeDeleted(NetworkSliceDto slice)
    {
        // Business rule for soft delete:
        // - Draft and Deactive slices can be deleted (will be set to Terminated)
        // - Active slices cannot be deleted (must be deactivated first)
        // - Terminated slices are already "deleted" (no need to delete again)
        return slice.Status == Status.Draft || slice.Status == Status.Deactive;
    }

    /// <summary>
    /// Checks if a status transition is valid according to business rules
    /// </summary>
    /// <param name="fromStatus">Current status</param>
    /// <param name="toStatus">Target status</param>
    /// <returns>True if the transition is valid, false otherwise</returns>
    private static bool IsValidStatusTransition(Status fromStatus, Status toStatus)
    {
        if (fromStatus == toStatus)
            return true;

        return fromStatus switch
        {
            Status.Draft => toStatus == Status.Active || toStatus == Status.Terminated,
            Status.Active => toStatus == Status.Deactive || toStatus == Status.Terminated,
            Status.Deactive => toStatus == Status.Active || toStatus == Status.Terminated,
            Status.Terminated => false, // Terminated is final state
            _ => false
        };
    }

    /// <summary>
    /// Gets the list of valid status transitions for a given current status
    /// </summary>
    /// <param name="status">Current status</param>
    /// <returns>List of valid transition options</returns>
    private static List<string> GetValidTransitionsForStatus(Status status)
    {
        return status switch
        {
            Status.Draft => new List<string> { "Active", "Terminated" },
            Status.Active => new List<string> { "Deactive", "Terminated" },
            Status.Deactive => new List<string> { "Active", "Terminated" },
            Status.Terminated => new List<string>(), // No valid transitions from terminated
            _ => new List<string>()
        };
    }

    #endregion

    #region Default Value Business Logic (Non-QoS)

    // Note: Most defaults are now handled by SliceDefaultsHandler based on application type
    // Only traffic profile, charging policy, and status defaults remain here

    /// <summary>
    /// Applies remaining business logic defaults to the slice entity (non-QoS related)
    /// </summary>
    /// <param name="slice">The slice entity to apply defaults to</param>
    /// <param name="createDto">The original create DTO for reference</param>
    /// <param name="cancellationToken">Cancellation token</param>
    private async Task ApplyRemainingDefaultsAsync(NetworkSlice slice, CreateNetworkSliceDto createDto, CancellationToken cancellationToken)
    {
        // Apply traffic profile if not set
        if (slice.TrafficProfile == TrafficProfile.eMBB) // Default value
        {
            slice.TrafficProfile = _trafficProfileResolver.ResolveTrafficProfile(createDto.SliceServiceType ?? 1);
        }

        // Apply charging policy if not set
        if (slice.ChargingPolicy == ChargingPolicyType.Subscription) // Default value
        {
            slice.ChargingPolicy = await _chargingPolicyAssigner.AssignChargingPolicyAsync(
                slice.Id, 
                createDto.SliceServiceType ?? 1, 
                slice.Priority, 
                slice.Isolation, 
                slice.TrafficProfile, 
                cancellationToken);
        }

        // Apply status if not set (default is Draft)
        if (slice.Status == Status.Draft) // Default value
        {
            // Status remains Draft unless explicitly set to Active
            // Active status requires SLA Profile and coverage areas
            if (createDto.Status.HasValue && createDto.Status.Value == Status.Active)
            {
                if (!createDto.SlaProfileId.HasValue)
                {
                    throw new ArgumentException("SLA Profile ID is required when creating an Active slice");
                }
                if (!createDto.CoverageAreas.Any())
                {
                    throw new ArgumentException("Coverage areas are required when creating an Active slice");
                }
                slice.Status = Status.Active;
            }
            // If Status is null or not Active, keep it as Draft (default)
        }

        // Apply userCount if not set (use auto-detected value from SliceDefaultsHandler)
        _logger.LogInformation("🔍 DEBUG: ApplyRemainingDefaultsAsync - slice.UserCount: {SliceUserCount}, createDto.UserCount: {DtoUserCount}", 
            slice.UserCount, createDto.UserCount);
        
        if (slice.UserCount <= 0 && createDto.UserCount > 0)
        {
            slice.UserCount = createDto.UserCount;
            _logger.LogInformation("🔍 DEBUG: Set UserCount from DTO: {UserCount}", slice.UserCount);
        }

        // Apply applicationType if not set (use auto-detected value from SliceDefaultsHandler)
        _logger.LogInformation("🔍 DEBUG: ApplyRemainingDefaultsAsync - slice.ApplicationType: {SliceApplicationType}, createDto.ApplicationType: {DtoApplicationType}", 
            slice.ApplicationType, createDto.ApplicationType);
        
        if (string.IsNullOrWhiteSpace(slice.ApplicationType) && !string.IsNullOrWhiteSpace(createDto.ApplicationType))
        {
            slice.ApplicationType = createDto.ApplicationType;
            _logger.LogInformation("🔍 DEBUG: Set ApplicationType from DTO: {ApplicationType}", slice.ApplicationType);
        }

        _logger.LogDebug("Applied remaining defaults for slice: TrafficProfile={TrafficProfile}, ChargingPolicy={ChargingPolicy}, Status={Status}, UserCount={UserCount}, ApplicationType={ApplicationType}", 
            slice.TrafficProfile, slice.ChargingPolicy, slice.Status, slice.UserCount, slice.ApplicationType);
    }

    #endregion

    /// <summary>
    /// Generates a unique Slice Differentiator based on slice name and service type
    /// </summary>
    /// <param name="sliceName">The name of the slice</param>
    /// <param name="sliceServiceType">The service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <returns>A unique 6-character hexadecimal string</returns>
    public async Task<string> GenerateSliceDifferentiatorAsync(string sliceName, int sliceServiceType)
    {
        if (string.IsNullOrWhiteSpace(sliceName) || sliceServiceType <= 0)
        {
            throw new ArgumentException("Slice name and service type are required for generating slice differentiator");
        }

        int attempt = 0;
        string differentiator;

        do
        {
            // Generate base differentiator
            differentiator = await _sliceDifferentiatorGenerator.GenerateUniqueSliceDifferentiatorAsync(sliceName, sliceServiceType);
            
            // If not first attempt, add salt to make it unique
            if (attempt > 0)
            {
                string saltedInput = $"{sliceName.ToLowerInvariant()}_{sliceServiceType}_salt{attempt}";
                int hash = 0;
                foreach (var c in saltedInput)
                {
                    hash = ((hash << 5) - hash) + c;
                    hash = hash & hash;
                }
                differentiator = Math.Abs(hash).ToString("X").PadLeft(6, '0').Substring(0, 6);
            }

            attempt++;

            _logger.LogDebug("Generated slice differentiator attempt {Attempt}: {Differentiator} for slice: {SliceName}, service type: {SliceServiceType}", 
                attempt, differentiator, sliceName, sliceServiceType);

        } while (await _repository.ExistsSliceWithServiceTypeAndDifferentiatorAsync(sliceServiceType, differentiator) && attempt < 100);

        if (attempt >= 100)
        {
            _logger.LogError("Could not generate a unique slice differentiator after 100 attempts for slice: {SliceName}, service type: {SliceServiceType}", 
                sliceName, sliceServiceType);
            throw new Exception("Could not generate a unique slice differentiator after 100 attempts.");
        }

        _logger.LogInformation("Successfully generated unique slice differentiator: {Differentiator} for slice: {SliceName}, service type: {SliceServiceType} after {Attempt} attempts", 
            differentiator, sliceName, sliceServiceType, attempt);

        return differentiator;
    }
    
    /// <summary>
    /// Synchronous version for backward compatibility
    /// </summary>
    /// <param name="sliceName">The name of the slice</param>
    /// <param name="sliceServiceType">The service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <returns>A 6-character hexadecimal string</returns>
    public string GenerateSliceDifferentiator(string sliceName, int sliceServiceType)
    {
        // For sync version, we can't do uniqueness checking efficiently
        // So we just generate the base differentiator without uniqueness guarantee
        return _sliceDifferentiatorGenerator.GenerateUniqueSliceDifferentiator(sliceName, sliceServiceType);
    }

    /// <summary>
    /// Checks if a slice with the given name and service type already exists (case-insensitive)
    /// </summary>
    /// <param name="name">The slice name</param>
    /// <param name="sliceServiceType">The service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>True if a slice with the given name and service type exists</returns>
    public async Task<bool> ExistsSliceWithNameAndServiceTypeAsync(string name, int sliceServiceType, CancellationToken cancellationToken = default)
    {
        try
        {
            return await _repository.ExistsSliceWithNameAndServiceTypeAsync(name, sliceServiceType, cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking if slice exists with name: {Name} and service type: {SliceServiceType}", name, sliceServiceType);
            throw;
        }
    }

} 