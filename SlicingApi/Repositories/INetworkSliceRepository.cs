using SlicingApi.Models;
using SlicingApi.Models.Enums;

namespace SlicingApi.Repositories;

public interface INetworkSliceRepository
{
    /// <summary>
    /// Gets all network slices excluding terminated ones (soft deleted)
    /// </summary>
    Task<IEnumerable<NetworkSlice>> GetAllAsync(CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Gets all network slices including terminated ones (for admin purposes)
    /// </summary>
    Task<IEnumerable<NetworkSlice>> GetAllIncludingTerminatedAsync(CancellationToken cancellationToken = default);
    
    Task<IEnumerable<NetworkSlice>> GetByStatusAsync(Status status, CancellationToken cancellationToken = default);
    Task<NetworkSlice?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task CreateAsync(NetworkSlice slice, CancellationToken cancellationToken = default);
    Task UpdateAsync(NetworkSlice slice, CancellationToken cancellationToken = default);
    Task UpdateStatusAsync(Guid id, Status newStatus, CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Soft deletes a network slice by setting its status to Terminated
    /// </summary>
    Task DeleteAsync(Guid id, CancellationToken cancellationToken = default);
    
    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Checks if a slice with the given service type and differentiator already exists
    /// </summary>
    /// <param name="sliceServiceType">The slice service type (SST)</param>
    /// <param name="differentiator">The slice differentiator (SD)</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>True if a slice with the given SST+SD combination exists, false otherwise</returns>
    Task<bool> ExistsSliceWithServiceTypeAndDifferentiatorAsync(int sliceServiceType, string differentiator, CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Checks if a slice with the given name and service type already exists (case-insensitive)
    /// </summary>
    /// <param name="name">The slice name</param>
    /// <param name="sliceServiceType">The slice service type (SST)</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>True if a slice with the given name and service type exists, false otherwise</returns>
    Task<bool> ExistsSliceWithNameAndServiceTypeAsync(string name, int sliceServiceType, CancellationToken cancellationToken = default);
} 