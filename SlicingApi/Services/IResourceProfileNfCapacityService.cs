using SlicingApi.Models.DTOs;

namespace SlicingApi.Services;

public interface IResourceProfileNfCapacityService
{
    Task<IEnumerable<ResourceProfileNfCapacityDto>> GetByResourceProfileIdAsync(Guid resourceProfileId, CancellationToken cancellationToken = default);
    Task<ResourceProfileNfCapacityDto?> GetByResourceProfileIdAndNfTypeAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default);
    Task<ResourceProfileNfCapacityDto> CreateAsync(Guid resourceProfileId, CreateResourceProfileNfCapacityDto createDto, CancellationToken cancellationToken = default);
    Task<ResourceProfileNfCapacityDto?> UpdateAsync(Guid resourceProfileId, string nfType, CreateResourceProfileNfCapacityDto updateDto, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default);
} 