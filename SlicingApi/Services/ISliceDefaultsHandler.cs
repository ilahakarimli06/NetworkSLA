using SlicingApi.Models.DTOs;

namespace SlicingApi.Services;

/// <summary>
/// Interface for slice defaults handler service
/// </summary>
public interface ISliceDefaultsHandler
{
    /// <summary>
    /// Applies automatic QoS defaults to slice creation DTO
    /// </summary>
    /// <param name="createDto">Slice creation DTO</param>
    void ApplyDefaults(CreateNetworkSliceDto createDto);
} 