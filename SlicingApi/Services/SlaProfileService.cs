using AutoMapper;
using SlicingApi.Models;
using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;
using SlicingApi.Repositories;

namespace SlicingApi.Services;

/// <summary>
/// Service for managing SLA profiles with comprehensive business logic including objective management.
/// Handles CRUD operations for SLA profiles and their associated objectives.
/// </summary>
public class SlaProfileService : ISlaProfileService
{
    private readonly ISlaProfileRepository _repository;
    private readonly ISlaObjectiveRepository _objectiveRepository;
    private readonly IMapper _mapper;
    private readonly ILogger<SlaProfileService> _logger;

    /// <summary>
    /// Initializes a new instance of the SlaProfileService with required dependencies
    /// </summary>
    /// <param name="repository">SLA profile repository for data access</param>
    /// <param name="objectiveRepository">SLA objective repository for objective management</param>
    /// <param name="mapper">AutoMapper for object mapping</param>
    /// <param name="logger">Logger for diagnostic information</param>
    public SlaProfileService(ISlaProfileRepository repository, ISlaObjectiveRepository objectiveRepository, IMapper mapper, ILogger<SlaProfileService> logger)
    {
        _repository = repository;
        _objectiveRepository = objectiveRepository;
        _mapper = mapper;
        _logger = logger;
    }

    /// <summary>
    /// Creates a new SLA profile with associated objectives
    /// </summary>
    /// <param name="createDto">SLA profile creation data including optional objectives</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Created SLA profile DTO with objectives</returns>
    /// <exception cref="ArgumentException">Thrown when validation fails</exception>
    public async Task<SlaProfileDto> CreateAsync(CreateSlaProfileDto createDto, CancellationToken cancellationToken = default)
    {
        try
        {
            // Create the SLA profile entity
            var slaProfile = _mapper.Map<SlaProfile>(createDto);
            slaProfile.Id = Guid.NewGuid();
            slaProfile.CreatedAt = DateTime.UtcNow;
            slaProfile.UpdatedAt = DateTime.UtcNow;

            // Create the profile first
            var createdProfile = await _repository.CreateAsync(slaProfile, cancellationToken);
            
            _logger.LogInformation("Created SLA profile with id: {Id}", createdProfile.Id);

            // Create objectives if provided
            var objectives = new List<SlaObjective>();
            if (createDto.Objectives != null && createDto.Objectives.Any())
            {
                foreach (var objectiveDto in createDto.Objectives)
                {
                    var objective = _mapper.Map<SlaObjective>(objectiveDto);
                    objective.Id = Guid.NewGuid();
                    objective.SlaProfileId = createdProfile.Id;
                    objective.CreatedAt = DateTime.UtcNow;
                    objective.UpdatedAt = DateTime.UtcNow;

                    await _objectiveRepository.CreateAsync(objective, cancellationToken);
                    objectives.Add(objective);
                    
                    _logger.LogInformation("Created SLA objective with id: {ObjectiveId} for profile: {ProfileId}", 
                        objective.Id, createdProfile.Id);
                }
            }

            // Update the created profile with objectives for return
            createdProfile.Objectives = objectives;
            
            return _mapper.Map<SlaProfileDto>(createdProfile);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating SLA profile");
            throw;
        }
    }

    /// <summary>
    /// Retrieves a specific SLA profile by its unique identifier
    /// </summary>
    /// <param name="id">Unique identifier of the SLA profile</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>SLA profile DTO if found, null otherwise</returns>
    public async Task<SlaProfileDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            var slaProfile = await _repository.GetByIdAsync(id, cancellationToken);
            
            if (slaProfile == null)
            {
                _logger.LogWarning("SLA profile not found with id: {Id}", id);
                return null;
            }
            
            return _mapper.Map<SlaProfileDto>(slaProfile);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving SLA profile with id: {Id}", id);
            throw;
        }
    }

    /// <summary>
    /// Retrieves all SLA profiles from the repository
    /// </summary>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Collection of SLA profile DTOs</returns>
    public async Task<IEnumerable<SlaProfileDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            var slaProfiles = await _repository.GetAllAsync(cancellationToken);
            return _mapper.Map<IEnumerable<SlaProfileDto>>(slaProfiles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all SLA profiles");
            throw;
        }
    }

    public async Task<IEnumerable<SlaProfileDto>> GetByStatusAsync(SlaProfileStatus status, CancellationToken cancellationToken = default)
    {
        try
        {
            var slaProfiles = await _repository.GetByStatusAsync(status, cancellationToken);
            return _mapper.Map<IEnumerable<SlaProfileDto>>(slaProfiles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving SLA profiles by status: {Status}", status);
            throw;
        }
    }

    public async Task<IEnumerable<NetworkSliceDto>> GetSlicesByProfileIdAsync(Guid profileId, CancellationToken cancellationToken = default)
    {
        EnsureValidId(profileId, nameof(profileId));
        
        try
        {
            var slices = await _repository.GetSlicesByProfileIdAsync(profileId, cancellationToken);
            return _mapper.Map<IEnumerable<NetworkSliceDto>>(slices);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving slices for profile: {ProfileId}", profileId);
            throw;
        }
    }

    public async Task<IEnumerable<SlaObjectiveDto>> GetObjectivesByProfileIdAsync(Guid profileId, CancellationToken cancellationToken = default)
    {
        EnsureValidId(profileId, nameof(profileId));
        
        try
        {
            var objectives = await _repository.GetObjectivesByProfileIdAsync(profileId, cancellationToken);
            return _mapper.Map<IEnumerable<SlaObjectiveDto>>(objectives);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving objectives for profile: {ProfileId}", profileId);
            throw;
        }
    }

    public async Task<SlaProfileDto?> UpdateAsync(Guid id, UpdateSlaProfileDto updateDto, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            var existingProfile = await _repository.GetByIdAsync(id, cancellationToken);
            if (existingProfile == null)
            {
                _logger.LogWarning("SLA profile not found with id: {Id}", id);
                return null;
            }

            // Validate status transition if status is being changed
            if (updateDto.Status.HasValue && updateDto.Status.Value != existingProfile.Status)
            {
                ValidateStatusTransition(existingProfile.Status, updateDto.Status.Value);
            }

            // Map updates to existing profile
            _mapper.Map(updateDto, existingProfile);
            existingProfile.UpdatedAt = DateTime.UtcNow;

            var result = await _repository.UpdateAsync(existingProfile, cancellationToken);
            
            if (result != null)
            {
                _logger.LogInformation("Updated SLA profile with id: {Id}", id);
                return _mapper.Map<SlaProfileDto>(result);
            }
            
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating SLA profile with id: {Id}", id);
            throw;
        }
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            var deleted = await _repository.DeleteAsync(id, cancellationToken);
            
            if (deleted)
            {
                _logger.LogInformation("Deleted SLA profile with id: {Id}", id);
            }
            else
            {
                _logger.LogWarning("SLA profile not found with id: {Id}", id);
            }
            
            return deleted;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting SLA profile with id: {Id}", id);
            throw;
        }
    }

    public async Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            return await _repository.ExistsAsync(id, cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking existence of SLA profile with id: {Id}", id);
            throw;
        }
    }

    private static void EnsureValidId(Guid id, string parameterName)
    {
        if (id == Guid.Empty)
        {
            throw new ArgumentException("ID cannot be empty", parameterName);
        }
    }

    /// <summary>
    /// Validates status transitions according to business rules
    /// </summary>
    /// <param name="currentStatus">Current status</param>
    /// <param name="newStatus">New status to transition to</param>
    private static void ValidateStatusTransition(SlaProfileStatus currentStatus, SlaProfileStatus newStatus)
    {
        // If status is not changing, allow it
        if (currentStatus == newStatus)
            return;

        // Business rules for status transitions
        var isValidTransition = currentStatus switch
        {
            SlaProfileStatus.ACTIVE => newStatus == SlaProfileStatus.INACTIVE || newStatus == SlaProfileStatus.DEPRECATED,
            SlaProfileStatus.INACTIVE => newStatus == SlaProfileStatus.ACTIVE || newStatus == SlaProfileStatus.DEPRECATED,
            SlaProfileStatus.DEPRECATED => false, // Deprecated is a final state
            _ => false
        };

        if (!isValidTransition)
        {
            var validTransitions = currentStatus switch
            {
                SlaProfileStatus.ACTIVE => "INACTIVE, DEPRECATED",
                SlaProfileStatus.INACTIVE => "ACTIVE, DEPRECATED",
                SlaProfileStatus.DEPRECATED => "None (final state)",
                _ => "None"
            };

            throw new InvalidOperationException($"Invalid status transition from '{currentStatus}' to '{newStatus}'. " +
                $"Valid transitions from '{currentStatus}' are: {validTransitions}");
        }
    }
} 