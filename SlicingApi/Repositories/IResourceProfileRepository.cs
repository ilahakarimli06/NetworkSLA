using SlicingApi.Models;

namespace SlicingApi.Repositories;

public interface IResourceProfileRepository
{
    Task<IEnumerable<ResourceProfile>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<ResourceProfile?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task CreateAsync(ResourceProfile profile, CancellationToken cancellationToken = default);
    Task UpdateAsync(ResourceProfile profile, CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> ExistsByNameAsync(string name, CancellationToken cancellationToken = default);
} 