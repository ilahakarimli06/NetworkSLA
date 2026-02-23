using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;

namespace SlicingApi.Services;

public interface ISlaProfileService
{
    Task<SlaProfileDto> CreateAsync(CreateSlaProfileDto createDto, CancellationToken cancellationToken = default);
    Task<SlaProfileDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaProfileDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaProfileDto>> GetByStatusAsync(SlaProfileStatus status, CancellationToken cancellationToken = default);
    Task<IEnumerable<NetworkSliceDto>> GetSlicesByProfileIdAsync(Guid profileId, CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaObjectiveDto>> GetObjectivesByProfileIdAsync(Guid profileId, CancellationToken cancellationToken = default);
    Task<SlaProfileDto?> UpdateAsync(Guid id, UpdateSlaProfileDto updateDto, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default);
} 