using SlicingApi.Models;

namespace SlicingApi.Repositories;

public interface ISlaObjectiveRepository
{
    Task<SlaObjective?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaObjective>> GetBySlaProfileIdAsync(Guid slaProfileId, CancellationToken cancellationToken = default);
    Task<IEnumerable<SlaObjective>> GetAllAsync(CancellationToken cancellationToken = default);
    Task CreateAsync(SlaObjective slaObjective, CancellationToken cancellationToken = default);
    Task UpdateAsync(SlaObjective slaObjective, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> SlaProfileExistsAsync(Guid slaProfileId, CancellationToken cancellationToken = default);
} 