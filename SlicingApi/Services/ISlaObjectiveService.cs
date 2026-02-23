using SlicingApi.Models;
using SlicingApi.Models.DTOs;

namespace SlicingApi.Services;

public interface ISlaObjectiveService
{
    Task<SlaObjectiveDto> CreateAsync(Guid slaProfileId, CreateSlaObjectiveDto createDto, CancellationToken cancellationToken = default);
    Task<SlaObjectiveDto?> UpdateAsync(Guid id, UpdateSlaObjectiveDto updateDto, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default);
    Task<SlaObjectiveDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaObjectiveDto>> GetBySlaProfileIdAsync(Guid slaProfileId, CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaObjectiveDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default);
} 