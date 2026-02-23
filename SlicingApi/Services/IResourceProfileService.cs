using SlicingApi.Models.DTOs;

namespace SlicingApi.Services;

public interface IResourceProfileService
{
    Task<IEnumerable<ResourceProfileDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<ResourceProfileDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<ResourceProfileDto> CreateAsync(CreateResourceProfileDto dto, CancellationToken cancellationToken = default);
    Task<ResourceProfileDto?> UpdateAsync(Guid id, UpdateResourceProfileDto dto, CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default);
} 