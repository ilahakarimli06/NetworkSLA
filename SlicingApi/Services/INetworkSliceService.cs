using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;

namespace SlicingApi.Services;

public interface INetworkSliceService
{
    Task<NetworkSliceDto> CreateAsync(CreateNetworkSliceDto createDto, CancellationToken cancellationToken = default);
    Task<NetworkSliceDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IEnumerable<NetworkSliceDto>> GetAllAsync(CancellationToken cancellationToken = default);
    /// <summary>
    /// Gets all network slices including terminated ones (for admin/filter purposes)
    /// </summary>
    Task<IEnumerable<NetworkSliceDto>> GetAllIncludingTerminatedAsync(CancellationToken cancellationToken = default);
    Task<IEnumerable<NetworkSliceDto>> GetByStatusAsync(Status status, CancellationToken cancellationToken = default);
    Task<NetworkSliceDto?> UpdateAsync(Guid id, UpdateNetworkSliceDto updateDto, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default);
    Task<NetworkSliceDto?> UpdateStatusAsync(Guid id, Status newStatus, CancellationToken cancellationToken = default);
    Task<IEnumerable<string>> GetValidStatusTransitionsAsync(Status currentStatus, CancellationToken cancellationToken = default);
    /// <summary>
    /// Reassigns multiple network slices to a new SLA profile
    /// </summary>
    /// <param name="sliceIds">List of slice identifiers to reassign</param>
    /// <param name="newProfileId">New SLA profile identifier</param>
    /// <param name="cancellationToken">Cancellation token for async operation</param>
    /// <returns>Task representing the asynchronous operation</returns>
    Task ReassignSlicesToProfileAsync(List<Guid> sliceIds, Guid newProfileId, CancellationToken cancellationToken = default);
    Task<string> GenerateSliceDifferentiatorAsync(string sliceName, int sliceServiceType);
    string GenerateSliceDifferentiator(string sliceName, int sliceServiceType);
    Task<bool> ExistsSliceWithNameAndServiceTypeAsync(string name, int sliceServiceType, CancellationToken cancellationToken = default);
} 