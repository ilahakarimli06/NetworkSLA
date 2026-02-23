using SlicingApi.Models;

namespace SlicingApi.Repositories;

public interface IResourceProfileNfCapacityRepository
{
    Task<IEnumerable<ResourceProfileNfCapacity>> GetByResourceProfileIdAsync(Guid resourceProfileId, CancellationToken cancellationToken = default);
    Task<ResourceProfileNfCapacity?> GetByResourceProfileIdAndNfTypeAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default);
    Task CreateAsync(ResourceProfileNfCapacity nfCapacity, CancellationToken cancellationToken = default);
    Task UpdateAsync(ResourceProfileNfCapacity nfCapacity, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default);
    Task DeleteAllByResourceProfileIdAsync(Guid resourceProfileId, CancellationToken cancellationToken = default);
} 