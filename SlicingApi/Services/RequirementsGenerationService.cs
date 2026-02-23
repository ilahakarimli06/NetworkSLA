using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using SlicingApi.Models.DTOs;
using SlicingApi.Services;

namespace SlicingApi.Services;

/// <summary>
/// Service for generating slice requirements using AI/LLM via Python service.py HTTP API
/// </summary>
public class RequirementsGenerationService : IRequirementsGenerationService
{
    private readonly ILogger<RequirementsGenerationService> _logger;
    private readonly HttpClient _httpClient;
    private readonly IProfileMatchingService _profileMatchingService;

    public RequirementsGenerationService(
        ILogger<RequirementsGenerationService> logger, 
        HttpClient httpClient,
        IProfileMatchingService profileMatchingService)
    {
        _logger = logger;
        _httpClient = httpClient;
        _profileMatchingService = profileMatchingService;
    }

    public async Task<GenerateRequirementsResponseDto> GenerateRequirementsAsync(
        GenerateRequirementsRequestDto request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("Generating requirements for slice: {SliceName}", request.SliceName);
            _logger.LogInformation("Received request - UserPrompt: '{UserPrompt}', DetectedApplicationType: '{DetectedApplicationType}', DetectedSliceType: '{DetectedSliceType}'", 
                request.UserPrompt, request.DetectedApplicationType, request.DetectedSliceType);

            var payload = new
            {
                slice_name = request.SliceName,
                application_type = request.DetectedApplicationType,
                slice_type = request.DetectedSliceType,
                userPrompt = request.UserPrompt,
                additional_inputs = new
                {
                    predictedUserCount = request.AutoDetectionResults?.PredictedUserCount,
                    isolation = request.AutoDetectionResults?.Isolation,
                    scheduler = request.AutoDetectionResults?.Scheduler
                }
            };

            var json = JsonSerializer.Serialize(payload);
            _logger.LogInformation("Sending request to Python service.py: {Payload}", json);
            _logger.LogInformation("Payload breakdown - userPrompt: '{UserPrompt}'", payload.userPrompt);
            
            // Debug: Detaylı payload analizi
            _logger.LogInformation("=== DEBUG PAYLOAD ANALYSIS ===");
            _logger.LogInformation("Request.UserPrompt: '{UserPrompt}'", request.UserPrompt);
            _logger.LogInformation("Payload.userPrompt: '{UserPrompt}'", payload.userPrompt);
            _logger.LogInformation("Payload JSON: {Json}", json);
            _logger.LogInformation("===============================");

            var content = new StringContent(json, Encoding.UTF8, "application/json");

            // Create a linked cancellation token with additional timeout
            using var linkedCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            linkedCts.CancelAfter(TimeSpan.FromMinutes(15)); // Additional safety timeout

            var response = await _httpClient.PostAsync("http://172.19.145.168:8000/infer", content, linkedCts.Token);

            response.EnsureSuccessStatusCode();

            var rawJson = await response.Content.ReadAsStringAsync(linkedCts.Token);
            _logger.LogInformation("Received response from Python service.py: {Response}", rawJson);

            var result = JsonSerializer.Deserialize<GenerateRequirementsResponseDto>(rawJson);
            
            if (result == null)
            {
                throw new InvalidOperationException("Failed to deserialize response from Python API");
            }

            // Automatically perform profile matching after requirements generation
            if (result.SelectedMetrics.Any())
            {
                try
                {
                    _logger.LogInformation("Performing automatic profile matching for generated requirements");
                    
                    var profileMatchingRequest = new ProfileMatchingRequestDto
                    {
                        RequiredMetrics = result.SelectedMetrics.Select(m => new RequiredMetricDto
                        {
                            Name = m.MetricName ?? m.MetricType,
                            RequiredValue = m.TargetValue,
                            Direction = m.Direction ?? "meet",
                            Unit = m.Unit
                        }).ToList(),
                        SliceType = request.DetectedSliceType,
                        ApplicationType = request.DetectedApplicationType
                    };

                    var profileMatchingResults = await _profileMatchingService.FindBestMatchingProfilesAsync(
                        profileMatchingRequest, 
                        cancellationToken);

                    result.ProfileMatchingResults = profileMatchingResults;
                    result.ProfileMatchingPerformed = true;

                    _logger.LogInformation("Profile matching completed. Found {MatchCount} matching profiles", 
                        profileMatchingResults.Results.Count);
                }
                catch (Exception profileMatchingEx)
                {
                    _logger.LogWarning(profileMatchingEx, "Profile matching failed, but requirements generation succeeded");
                    result.ProfileMatchingPerformed = false;
                    // Don't fail the entire request if profile matching fails
                }
            }

            return result;
        }
        catch (TaskCanceledException ex) when (ex.InnerException is OperationCanceledException)
        {
            _logger.LogError(ex, "Request was canceled due to timeout for slice: {SliceName}. This may indicate the Python service is overloaded or unresponsive.", request.SliceName);
            throw new InvalidOperationException($"Requirements generation timed out for slice '{request.SliceName}'. The Python service may be overloaded. Please try again later.");
        }
        catch (TaskCanceledException ex)
        {
            _logger.LogError(ex, "Request was canceled for slice: {SliceName}. This may indicate a connection issue.", request.SliceName);
            throw new InvalidOperationException($"Requirements generation was canceled for slice '{request.SliceName}'. Please check the Python service connection and try again.");
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "HTTP request failed when calling Python service.py for slice: {SliceName}. Status: {StatusCode}", request.SliceName, ex.StatusCode);
            throw new InvalidOperationException($"Python service.py request failed for slice '{request.SliceName}': {ex.Message}. Please ensure the Python service is running and accessible.");
        }
        catch (JsonException ex)
        {
            _logger.LogError(ex, "Failed to deserialize response from Python service.py for slice: {SliceName}. Response may be malformed.", request.SliceName);
            throw new InvalidOperationException($"Failed to parse Python service.py response for slice '{request.SliceName}': {ex.Message}. The Python service may be returning invalid JSON.");
        }
        catch (OperationCanceledException ex)
        {
            _logger.LogError(ex, "Operation was canceled for slice: {SliceName}. This may indicate a timeout or cancellation.", request.SliceName);
            throw new InvalidOperationException($"Requirements generation was canceled for slice '{request.SliceName}'. Please try again.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error generating requirements for slice: {SliceName}", request.SliceName);
            throw new InvalidOperationException($"An unexpected error occurred while generating requirements for slice '{request.SliceName}': {ex.Message}");
        }
    }
}
