using AutoMapper;
using SlicingApi.Models;
using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;
using SlicingApi.Repositories;

namespace SlicingApi.Services;

/// <summary>
/// Service for managing resource profiles with comprehensive validation and business logic.
/// Handles CRUD operations for resource profiles including NF capacity management.
/// </summary>
public class ResourceProfileService : IResourceProfileService
{
    private readonly IResourceProfileRepository _repository;
    private readonly IMapper _mapper;
    private readonly ILogger<ResourceProfileService> _logger;

    /// <summary>
    /// Initializes a new instance of the ResourceProfileService with required dependencies
    /// </summary>
    /// <param name="repository">Resource profile repository for data access</param>
    /// <param name="mapper">AutoMapper for object mapping</param>
    /// <param name="logger">Logger for diagnostic information</param>
    public ResourceProfileService(IResourceProfileRepository repository, IMapper mapper, ILogger<ResourceProfileService> logger)
    {
        _repository = repository;
        _mapper = mapper;
        _logger = logger;
    }

    /// <summary>
    /// Retrieves all resource profiles from the repository
    /// </summary>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Collection of resource profile DTOs</returns>
    public async Task<IEnumerable<ResourceProfileDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        _logger.LogDebug("ResourceProfileService.GetAllAsync - Entering method");
        
        try
        {
            _logger.LogDebug("ResourceProfileService.GetAllAsync - Calling repository");
            var profiles = await _repository.GetAllAsync(cancellationToken);
            _logger.LogDebug("ResourceProfileService.GetAllAsync - Repository returned {Count} profiles", profiles?.Count() ?? 0);
            
            _logger.LogDebug("ResourceProfileService.GetAllAsync - Mapping to DTOs");
            var dtos = _mapper.Map<IEnumerable<ResourceProfileDto>>(profiles);
            _logger.LogDebug("ResourceProfileService.GetAllAsync - Mapping completed, returning {Count} DTOs", dtos?.Count() ?? 0);
            
            return dtos;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ResourceProfileService.GetAllAsync - Error occurred");
            _logger.LogError(ex, "Error retrieving all resource profiles");
            throw;
        }
    }

    /// <summary>
    /// Retrieves a specific resource profile by its unique identifier
    /// </summary>
    /// <param name="id">Unique identifier of the resource profile</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Resource profile DTO if found, null otherwise</returns>
    public async Task<ResourceProfileDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            var profile = await _repository.GetByIdAsync(id, cancellationToken);
            return profile != null ? _mapper.Map<ResourceProfileDto>(profile) : null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving resource profile with id: {Id}", id);
            throw;
        }
    }

    /// <summary>
    /// Creates a new resource profile with validation and NF capacity mapping
    /// </summary>
    /// <param name="createDto">Resource profile creation data</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Created resource profile DTO</returns>
    /// <exception cref="ArgumentException">Thrown when validation fails or name already exists</exception>
    public async Task<ResourceProfileDto> CreateAsync(CreateResourceProfileDto createDto, CancellationToken cancellationToken = default)
    {
        try
        {
            // Validation
            ValidateResourceProfile(createDto);
            
            // Check if name already exists (case-insensitive)
            var nameExists = await _repository.ExistsByNameAsync(createDto.Name, cancellationToken);
            if (nameExists)
            {
                throw new ArgumentException($"A resource profile with the name '{createDto.Name}' already exists.");
            }
            
            var profile = _mapper.Map<ResourceProfile>(createDto);
            profile.Id = Guid.NewGuid();
            profile.CreatedAt = DateTime.UtcNow;

            // Map NF capacities
            profile.NfCapacities = createDto.NfCapacities.Select(nc => new ResourceProfileNfCapacity
            {
                ResourceProfileId = profile.Id,
                NfType = nc.NfType,
                MaxInstances = nc.MaxInstances,
                ResourceProfile = profile
            }).ToList();

            await _repository.CreateAsync(profile, cancellationToken);

            _logger.LogInformation("Created resource profile with id: {Id}", profile.Id);
            return _mapper.Map<ResourceProfileDto>(profile);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating resource profile");
            throw;
        }
    }

    public async Task<ResourceProfileDto?> UpdateAsync(Guid id, UpdateResourceProfileDto updateDto, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            // First check existing profile
            var existingProfileDto = await GetByIdAsync(id, cancellationToken);
            if (existingProfileDto == null)
                return null;

            // Validation - sadece değişen alanları kontrol et
            ValidateResourceProfileForUpdate(updateDto, existingProfileDto);
            
            // Check if name is being changed and if it already exists
            if (!string.IsNullOrEmpty(updateDto.Name) && updateDto.Name != existingProfileDto.Name)
            {
                var nameExists = await _repository.ExistsByNameAsync(updateDto.Name, cancellationToken);
                if (nameExists)
                {
                    throw new ArgumentException($"A resource profile with the name '{updateDto.Name}' already exists.");
                }
            }
            
            var profile = _mapper.Map<ResourceProfile>(existingProfileDto);
            _mapper.Map(updateDto, profile); // Partial update

            // Update NF capacities if provided
            if (updateDto.NfCapacities != null)
            {
                // Remove existing NF capacities
                profile.NfCapacities.Clear();
                
                // Add new NF capacities
                profile.NfCapacities = updateDto.NfCapacities.Select(nc => new ResourceProfileNfCapacity
                {
                    ResourceProfileId = profile.Id,
                    NfType = nc.NfType,
                    MaxInstances = nc.MaxInstances,
                    ResourceProfile = profile
                }).ToList();
            }

            await _repository.UpdateAsync(profile, cancellationToken);
            
            _logger.LogInformation("Updated resource profile with id: {Id}", id);
            return _mapper.Map<ResourceProfileDto>(profile);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating resource profile with id: {Id}", id);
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
            _logger.LogError(ex, "Error checking existence of resource profile with id: {Id}", id);
            throw;
        }
    }

    #region Private Validation Methods

    private static void EnsureValidId(Guid id, string parameterName)
    {
        if (id == Guid.Empty)
        {
            throw new ArgumentException("ID cannot be empty.", parameterName);
        }
    }

    private void ValidateResourceProfile(CreateResourceProfileDto profile)
    {
        if (string.IsNullOrWhiteSpace(profile.Name))
        {
            throw new ArgumentException("Name is required.");
        }

        if (profile.TotalBandwidthMhz <= 0)
        {
            throw new ArgumentException("Total bandwidth must be greater than 0.");
        }

        if (profile.MaxRanChannels <= 0)
        {
            throw new ArgumentException("Max RAN channels must be greater than 0.");
        }

        if (profile.NfCapacities == null || !profile.NfCapacities.Any())
        {
            throw new ArgumentException("At least one NF capacity must be specified.");
        }

        // Validate each NF capacity
        var nfTypes = new HashSet<string>();
        foreach (var nfCapacity in profile.NfCapacities)
        {
            if (string.IsNullOrWhiteSpace(nfCapacity.NfType))
            {
                throw new ArgumentException("NF type is required for all NF capacities.");
            }

            if (nfCapacity.MaxInstances <= 0)
            {
                throw new ArgumentException("Max instances must be greater than 0 for all NF capacities.");
            }

            if (!nfTypes.Add(nfCapacity.NfType))
            {
                throw new ArgumentException($"Duplicate NF type '{nfCapacity.NfType}' found. Each NF type can only be specified once.");
            }
        }
    }

    private void ValidateResourceProfileForUpdate(UpdateResourceProfileDto updateDto, ResourceProfileDto existingProfile)
    {
        var name = updateDto.Name ?? existingProfile.Name;
        var bandwidth = updateDto.TotalBandwidthMhz ?? existingProfile.TotalBandwidthMhz;
        var ranChannels = updateDto.MaxRanChannels ?? existingProfile.MaxRanChannels;
        var nfCapacities = updateDto.NfCapacities ?? existingProfile.NfCapacities.Select(nc => new CreateResourceProfileNfCapacityDto
        {
            NfType = nc.NfType,
            MaxInstances = nc.MaxInstances
        }).ToList();

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new ArgumentException("Name is required.");
        }

        if (bandwidth <= 0)
        {
            throw new ArgumentException("Total bandwidth must be greater than 0.");
        }

        if (ranChannels <= 0)
        {
            throw new ArgumentException("Max RAN channels must be greater than 0.");
        }

        if (nfCapacities == null || !nfCapacities.Any())
        {
            throw new ArgumentException("At least one NF capacity must be specified.");
        }

        // Validate each NF capacity
        var nfTypes = new HashSet<string>();
        foreach (var nfCapacity in nfCapacities)
        {
            if (string.IsNullOrWhiteSpace(nfCapacity.NfType))
            {
                throw new ArgumentException("NF type is required for all NF capacities.");
            }

            if (nfCapacity.MaxInstances <= 0)
            {
                throw new ArgumentException("Max instances must be greater than 0 for all NF capacities.");
            }

            if (!nfTypes.Add(nfCapacity.NfType))
            {
                throw new ArgumentException($"Duplicate NF type '{nfCapacity.NfType}' found. Each NF type can only be specified once.");
            }
        }
    }

    #endregion
} 