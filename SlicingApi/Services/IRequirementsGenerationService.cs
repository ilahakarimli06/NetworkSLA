using SlicingApi.Models.DTOs;

namespace SlicingApi.Services;

/// <summary>
/// Interface for generating slice requirements using AI/LLM via Python service.py HTTP API
/// </summary>
public interface IRequirementsGenerationService
{
    /// <summary>
    /// Generates slice requirements using AI/LLM via Python service.py HTTP API based on user input and auto-detection results
    /// </summary>
    /// <param name="request">Request containing slice information and auto-detection results</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Generated requirements response with selected metrics</returns>
    Task<GenerateRequirementsResponseDto> GenerateRequirementsAsync(
        GenerateRequirementsRequestDto request,
        CancellationToken cancellationToken = default);
}
