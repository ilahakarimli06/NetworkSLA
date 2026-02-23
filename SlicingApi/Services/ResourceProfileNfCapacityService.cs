using AutoMapper;
using SlicingApi.Models;
using SlicingApi.Models.DTOs;
using SlicingApi.Repositories;

namespace SlicingApi.Services;

public class ResourceProfileNfCapacityService : IResourceProfileNfCapacityService
{
    private readonly IResourceProfileNfCapacityRepository _nfCapacityRepository;
    private readonly IResourceProfileRepository _resourceProfileRepository;
    private readonly IMapper _mapper;
    private readonly ILogger<ResourceProfileNfCapacityService> _logger;

    public ResourceProfileNfCapacityService(
        IResourceProfileNfCapacityRepository nfCapacityRepository,
        IResourceProfileRepository resourceProfileRepository,
        IMapper mapper,
        ILogger<ResourceProfileNfCapacityService> logger)
    {
        _nfCapacityRepository = nfCapacityRepository;
        _resourceProfileRepository = resourceProfileRepository;
        _mapper = mapper;
        _logger = logger;
    }

    /// <summary>
    /// Gets all NF capacities for a specific resource profile
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of NF capacities</returns>
    public async Task<IEnumerable<ResourceProfileNfCapacityDto>> GetByResourceProfileIdAsync(Guid resourceProfileId, CancellationToken cancellationToken = default)
    {
        EnsureValidId(resourceProfileId, nameof(resourceProfileId));
        
        try
        {
            // Verify resource profile exists
            await ValidateResourceProfileExists(resourceProfileId, cancellationToken);
            
            var nfCapacities = await _nfCapacityRepository.GetByResourceProfileIdAsync(resourceProfileId, cancellationToken);
            return _mapper.Map<IEnumerable<ResourceProfileNfCapacityDto>>(nfCapacities);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving NF capacities for resource profile: {ResourceProfileId}", resourceProfileId);
            throw;
        }
    }

    /// <summary>
    /// Gets a specific NF capacity by resource profile ID and NF type
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="nfType">NF type</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>NF capacity if found</returns>
    public async Task<ResourceProfileNfCapacityDto?> GetByResourceProfileIdAndNfTypeAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default)
    {
        EnsureValidId(resourceProfileId, nameof(resourceProfileId));
        EnsureValidNfType(nfType, nameof(nfType));
        
        try
        {
            // Verify resource profile exists
            await ValidateResourceProfileExists(resourceProfileId, cancellationToken);
            
            var nfCapacity = await _nfCapacityRepository.GetByResourceProfileIdAndNfTypeAsync(resourceProfileId, nfType, cancellationToken);
            return nfCapacity != null ? _mapper.Map<ResourceProfileNfCapacityDto>(nfCapacity) : null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", resourceProfileId, nfType);
            throw;
        }
    }

    /// <summary>
    /// Creates a new NF capacity for a resource profile
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="createDto">NF capacity creation data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Created NF capacity</returns>
    public async Task<ResourceProfileNfCapacityDto> CreateAsync(Guid resourceProfileId, CreateResourceProfileNfCapacityDto createDto, CancellationToken cancellationToken = default)
    {
        EnsureValidId(resourceProfileId, nameof(resourceProfileId));
        
        try
        {
            // Validation
            ValidateNfCapacity(createDto);
            await ValidateResourceProfileExists(resourceProfileId, cancellationToken);
            
            // Check if NF capacity already exists
            var existingCapacity = await _nfCapacityRepository.ExistsAsync(resourceProfileId, createDto.NfType, cancellationToken);
            if (existingCapacity)
            {
                throw new InvalidOperationException($"NF capacity for type '{createDto.NfType}' already exists for this resource profile.");
            }
            
            var nfCapacity = _mapper.Map<ResourceProfileNfCapacity>(createDto);
            nfCapacity.ResourceProfileId = resourceProfileId;
            
            await _nfCapacityRepository.CreateAsync(nfCapacity, cancellationToken);
            
            _logger.LogInformation("Created NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfCapacity.NfType);
            
            return _mapper.Map<ResourceProfileNfCapacityDto>(nfCapacity);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating NF capacity for resource profile: {ResourceProfileId}", resourceProfileId);
            throw;
        }
    }

    /// <summary>
    /// Updates an existing NF capacity
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="nfType">NF type</param>
    /// <param name="updateDto">NF capacity update data</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Updated NF capacity if found</returns>
    public async Task<ResourceProfileNfCapacityDto?> UpdateAsync(Guid resourceProfileId, string nfType, CreateResourceProfileNfCapacityDto updateDto, CancellationToken cancellationToken = default)
    {
        EnsureValidId(resourceProfileId, nameof(resourceProfileId));
        EnsureValidNfType(nfType, nameof(nfType));
        
        try
        {
            // Validation
            ValidateNfCapacity(updateDto);
            await ValidateResourceProfileExists(resourceProfileId, cancellationToken);
            
            // Check if NF capacity exists
            var existingCapacity = await _nfCapacityRepository.GetByResourceProfileIdAndNfTypeAsync(resourceProfileId, nfType, cancellationToken);
            if (existingCapacity == null)
            {
                return null;
            }
            
            // If NF type is being changed, check if new type already exists
            if (nfType != updateDto.NfType)
            {
                var newTypeExists = await _nfCapacityRepository.ExistsAsync(resourceProfileId, updateDto.NfType, cancellationToken);
                if (newTypeExists)
                {
                    throw new InvalidOperationException($"NF capacity for type '{updateDto.NfType}' already exists for this resource profile.");
                }
                
                // Delete old and create new (since NF type is part of primary key)
                await _nfCapacityRepository.DeleteAsync(resourceProfileId, nfType, cancellationToken);
                
                var newNfCapacity = _mapper.Map<ResourceProfileNfCapacity>(updateDto);
                newNfCapacity.ResourceProfileId = resourceProfileId;
                
                await _nfCapacityRepository.CreateAsync(newNfCapacity, cancellationToken);
                
                _logger.LogInformation("Updated NF capacity for resource profile: {ResourceProfileId}, changed NF type from {OldNfType} to {NewNfType}", 
                    resourceProfileId, nfType, updateDto.NfType);
                
                return _mapper.Map<ResourceProfileNfCapacityDto>(newNfCapacity);
            }
            else
            {
                // Just update max instances
                existingCapacity.MaxInstances = updateDto.MaxInstances;
                await _nfCapacityRepository.UpdateAsync(existingCapacity, cancellationToken);
                
                _logger.LogInformation("Updated NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                    resourceProfileId, nfType);
                
                return _mapper.Map<ResourceProfileNfCapacityDto>(existingCapacity);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
            throw;
        }
    }

    /// <summary>
    /// Deletes an NF capacity
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="nfType">NF type</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>True if deleted successfully</returns>
    public async Task<bool> DeleteAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default)
    {
        EnsureValidId(resourceProfileId, nameof(resourceProfileId));
        EnsureValidNfType(nfType, nameof(nfType));
        
        try
        {
            await ValidateResourceProfileExists(resourceProfileId, cancellationToken);
            
            var exists = await _nfCapacityRepository.ExistsAsync(resourceProfileId, nfType, cancellationToken);
            if (!exists)
                return false;
            
            await _nfCapacityRepository.DeleteAsync(resourceProfileId, nfType, cancellationToken);
            
            _logger.LogInformation("Deleted NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
            throw;
        }
    }

    /// <summary>
    /// Checks if an NF capacity exists
    /// </summary>
    /// <param name="resourceProfileId">Resource profile ID</param>
    /// <param name="nfType">NF type</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>True if exists</returns>
    public async Task<bool> ExistsAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default)
    {
        EnsureValidId(resourceProfileId, nameof(resourceProfileId));
        EnsureValidNfType(nfType, nameof(nfType));
        
        try
        {
            return await _nfCapacityRepository.ExistsAsync(resourceProfileId, nfType, cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking existence of NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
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

    private static void EnsureValidNfType(string nfType, string parameterName)
    {
        if (string.IsNullOrWhiteSpace(nfType))
        {
            throw new ArgumentException("NF type cannot be empty.", parameterName);
        }
    }

    private void ValidateNfCapacity(CreateResourceProfileNfCapacityDto nfCapacity)
    {
        if (string.IsNullOrWhiteSpace(nfCapacity.NfType))
        {
            throw new ArgumentException("NF type is required.");
        }

        if (nfCapacity.MaxInstances <= 0)
        {
            throw new ArgumentException("Max instances must be greater than 0.");
        }
    }

    private async Task ValidateResourceProfileExists(Guid resourceProfileId, CancellationToken cancellationToken)
    {
        var resourceProfileExists = await _resourceProfileRepository.ExistsAsync(resourceProfileId, cancellationToken);
        if (!resourceProfileExists)
        {
            throw new ArgumentException($"Resource profile with ID {resourceProfileId} does not exist.");
        }
    }

    #endregion
} 