using SlicingApi.Models;
using SlicingApi.Models.Enums;

namespace SlicingApi.Repositories;

public interface ISlaProfileRepository
{
    Task<SlaProfile?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaProfile>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaProfile>> GetByStatusAsync(SlaProfileStatus status, CancellationToken cancellationToken = default);
    Task<IEnumerable<NetworkSlice>> GetSlicesByProfileIdAsync(Guid profileId, CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaObjective>> GetObjectivesByProfileIdAsync(Guid profileId, CancellationToken cancellationToken = default);
    Task<SlaProfile> CreateAsync(SlaProfile slaProfile, CancellationToken cancellationToken = default);
    Task<SlaProfile?> UpdateAsync(SlaProfile slaProfile, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default);
} 