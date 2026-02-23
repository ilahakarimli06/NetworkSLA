using AutoMapper;
using SlicingApi.Models;
using SlicingApi.Models.DTOs;
using SlicingApi.Repositories;

namespace SlicingApi.Services;

public class SlaObjectiveService : ISlaObjectiveService
{
    private readonly ISlaObjectiveRepository _repository;
    private readonly IMapper _mapper;
    private readonly ILogger<SlaObjectiveService> _logger;

    public SlaObjectiveService(ISlaObjectiveRepository repository, IMapper mapper, ILogger<SlaObjectiveService> logger)
    {
        _repository = repository;
        _mapper = mapper;
        _logger = logger;
    }

    public async Task<SlaObjectiveDto> CreateAsync(Guid slaProfileId, CreateSlaObjectiveDto createDto, CancellationToken cancellationToken = default)
    {
        EnsureValidId(slaProfileId, nameof(slaProfileId));
        
        try
        {
            // Validation
            await ValidateCreateSlaObjectiveAsync(slaProfileId, createDto, cancellationToken);

            var slaObjective = _mapper.Map<SlaObjective>(createDto);
            slaObjective.Id = Guid.NewGuid();
            slaObjective.SlaProfileId = slaProfileId;
            slaObjective.CreatedAt = DateTime.UtcNow;
            slaObjective.UpdatedAt = DateTime.UtcNow;

            await _repository.CreateAsync(slaObjective, cancellationToken);
            
            _logger.LogInformation("Created SLA objective with id: {Id} for profile: {ProfileId}", 
                slaObjective.Id, slaObjective.SlaProfileId);
            
            return _mapper.Map<SlaObjectiveDto>(slaObjective);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating SLA objective for profile: {ProfileId}", slaProfileId);
            throw;
        }
    }

    public async Task<SlaObjectiveDto?> UpdateAsync(Guid id, UpdateSlaObjectiveDto updateDto, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            // First check existing objective
            var existingObjective = await GetByIdAsync(id, cancellationToken);
            if (existingObjective == null)
                return null;

            // Validation
            ValidateUpdateSlaObjective(updateDto, existingObjective);

            var slaObjective = _mapper.Map<SlaObjective>(existingObjective);
            _mapper.Map(updateDto, slaObjective); // Partial update
            slaObjective.UpdatedAt = DateTime.UtcNow;

            await _repository.UpdateAsync(slaObjective, cancellationToken);
            
            _logger.LogInformation("Updated SLA objective with id: {Id}", id);
            return _mapper.Map<SlaObjectiveDto>(slaObjective);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating SLA objective with id: {Id}", id);
            throw;
        }
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            var exists = await _repository.ExistsAsync(id, cancellationToken);
            if (!exists)
                return false;

            await _repository.DeleteAsync(id, cancellationToken);
            
            _logger.LogInformation("Deleted SLA objective with id: {Id}", id);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting SLA objective with id: {Id}", id);
            throw;
        }
    }

    public async Task<SlaObjectiveDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        EnsureValidId(id, nameof(id));
        
        try
        {
            var objective = await _repository.GetByIdAsync(id, cancellationToken);
            return objective != null ? _mapper.Map<SlaObjectiveDto>(objective) : null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving SLA objective with id: {Id}", id);
            throw;
        }
    }

    public async Task<IEnumerable<SlaObjectiveDto>> GetBySlaProfileIdAsync(Guid slaProfileId, CancellationToken cancellationToken = default)
    {
        EnsureValidId(slaProfileId, nameof(slaProfileId));
        
        try
        {
            var objectives = await _repository.GetBySlaProfileIdAsync(slaProfileId, cancellationToken);
            return _mapper.Map<IEnumerable<SlaObjectiveDto>>(objectives);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving SLA objectives for profile: {ProfileId}", slaProfileId);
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
            _logger.LogError(ex, "Error checking existence of SLA objective with id: {Id}", id);
            throw;
        }
    }

    public async Task<IEnumerable<SlaObjectiveDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            var objectives = await _repository.GetAllAsync(cancellationToken);
            return _mapper.Map<IEnumerable<SlaObjectiveDto>>(objectives);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all SLA objectives");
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

    private async Task ValidateCreateSlaObjectiveAsync(Guid slaProfileId, CreateSlaObjectiveDto createDto, CancellationToken cancellationToken)
    {
        // Check if SLA Profile exists
        var slaProfileExists = await _repository.SlaProfileExistsAsync(slaProfileId, cancellationToken);
        if (!slaProfileExists)
        {
            throw new InvalidOperationException($"SLA Profile with id {slaProfileId} does not exist");
        }

        // MetricType validation
        if (!Enum.IsDefined(typeof(Models.Enums.MetricType), createDto.MetricType))
        {
            throw new InvalidOperationException("MetricType is required and must be a valid enum value");
        }
        
        // Unit validation  
        if (string.IsNullOrWhiteSpace(createDto.Unit))
        {
            throw new InvalidOperationException("Unit cannot be empty or whitespace");
        }

        // DTO validation
        ValidateSlaObjective(createDto.MetricName, createDto.TargetValue, createDto.MeasurementInterval);
    }

    private void ValidateUpdateSlaObjective(UpdateSlaObjectiveDto updateDto, SlaObjectiveDto existingObjective)
    {
        var metricName = updateDto.MetricName ?? existingObjective.MetricName;
        var targetValue = updateDto.TargetValue ?? existingObjective.TargetValue;
        var measurementInterval = updateDto.MeasurementInterval ?? existingObjective.MeasurementInterval;

        ValidateSlaObjective(metricName, targetValue, measurementInterval);
    }

    private void ValidateSlaObjective(string metricName, decimal targetValue, TimeSpan measurementInterval)
    {
        // MetricName boş olmasın
        if (string.IsNullOrWhiteSpace(metricName))
        {
            throw new InvalidOperationException("MetricName cannot be empty or whitespace");
        }

        // TargetValue > 0 olsun
        if (targetValue <= 0)
        {
            throw new InvalidOperationException("TargetValue must be greater than 0");
        }

        // MeasurementInterval sıfırdan büyük olsun
        if (measurementInterval <= TimeSpan.Zero)
        {
            throw new InvalidOperationException("MeasurementInterval must be greater than zero");
        }
    }

    #endregion
} 