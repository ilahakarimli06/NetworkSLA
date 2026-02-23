using SlicingApi.Models.DTOs;
using SlicingApi.Models;

namespace SlicingApi.Services;

/// <summary>
/// Validates network slice creation and updates based on application type, slice service type, and user count
/// </summary>
public class SlicingValidator
{
    /// <summary>
    /// Validation result containing validation status, error messages, and warnings
    /// </summary>
    public class ValidationResult
    {
        public bool IsValid { get; set; } = true;
        public List<string> Errors { get; set; } = new();
        public List<string> Warnings { get; set; } = new();
    }

    /// <summary>
    /// Validates network slice creation DTO against business rules and constraints
    /// </summary>
    /// <param name="createDto">The slice creation DTO to validate</param>
    /// <returns>Validation result containing validation status and error messages</returns>
    public ValidationResult ValidateSliceCreation(CreateNetworkSliceDto createDto)
    {
        var result = new ValidationResult();
        
        // Debug logging
        Console.WriteLine($"🔍 DEBUG: SlicingValidator.ValidateSliceCreation - UserCount: {createDto.UserCount}");
        Console.WriteLine($"🔍 DEBUG: SlicingValidator.ValidateSliceCreation - SliceServiceType: {createDto.SliceServiceType}");
        Console.WriteLine($"🔍 DEBUG: SlicingValidator.ValidateSliceCreation - Name: {createDto.Name}");

        // Basic validation checks
        if (string.IsNullOrWhiteSpace(createDto.Name))
        {
            result.IsValid = false;
            result.Errors.Add("Slice name is required");
        }

        if (createDto.Name?.Length > 255)
        {
            result.IsValid = false;
            result.Errors.Add("Slice name cannot exceed 255 characters");
        }

        if (createDto.SliceServiceType.HasValue && (createDto.SliceServiceType.Value < 0 || createDto.SliceServiceType.Value > 255))
        {
            result.IsValid = false;
            result.Errors.Add("Slice service type must be between 0 and 255");
        }

        if (string.IsNullOrWhiteSpace(createDto.SliceDifferentiator))
        {
            result.IsValid = false;
            result.Errors.Add("Slice differentiator is required");
        }

        if (!string.IsNullOrWhiteSpace(createDto.SliceDifferentiator) && 
            !System.Text.RegularExpressions.Regex.IsMatch(createDto.SliceDifferentiator, @"^[0-9A-Fa-f]{1,6}$"))
        {
            result.IsValid = false;
            result.Errors.Add("Slice differentiator must be a valid hex string (1-6 characters)");
        }

        // UserCount validation - allow 0 for auto-detection, but validate if provided
        if (createDto.UserCount > 0 && createDto.UserCount > 1000000)
        {
            result.IsValid = false;
            result.Errors.Add("User count cannot exceed 1,000,000");
        }
        
        // If UserCount is 0 or negative, it will be auto-detected by SliceDefaultsHandler
        if (createDto.UserCount < 0)
        {
            result.IsValid = false;
            result.Errors.Add("User count cannot be negative");
        }



        return result;
    }

    /// <summary>
    /// Validates network slice update DTO against business rules and constraints
    /// </summary>
    /// <param name="updateDto">The slice update DTO to validate</param>
    /// <param name="existingSlice">The existing slice data</param>
    /// <returns>Validation result containing validation status and error messages</returns>
    public ValidationResult ValidateSliceUpdate(UpdateNetworkSliceDto updateDto, NetworkSliceDto existingSlice)
    {
        var result = new ValidationResult();

        // Basic validation checks
        if (!string.IsNullOrWhiteSpace(updateDto.Name) && updateDto.Name.Length > 255)
        {
            result.IsValid = false;
            result.Errors.Add("Slice name cannot exceed 255 characters");
        }

        if (updateDto.SliceServiceType.HasValue && (updateDto.SliceServiceType.Value < 0 || updateDto.SliceServiceType.Value > 255))
        {
            result.IsValid = false;
            result.Errors.Add("Slice service type must be between 0 and 255");
        }

        if (!string.IsNullOrWhiteSpace(updateDto.SliceDifferentiator) && 
            !System.Text.RegularExpressions.Regex.IsMatch(updateDto.SliceDifferentiator, @"^[0-9A-Fa-f]{1,6}$"))
        {
            result.IsValid = false;
            result.Errors.Add("Slice differentiator must be a valid hex string (1-6 characters)");
        }

        if (updateDto.UserCount.HasValue && (updateDto.UserCount.Value < 1 || updateDto.UserCount.Value > 1000000))
        {
            result.IsValid = false;
            result.Errors.Add("User count must be between 1 and 1,000,000");
        }



        return result;
    }


} 