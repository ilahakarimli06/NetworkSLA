using System.Text.Json;
using System.Text.Json.Serialization;
using SlicingApi.Models.Enums;

namespace SlicingApi.Services;

/// <summary>
/// Service for guessing application-specific performance requirements
/// </summary>
public class ApplicationPerformanceGuesser : IApplicationPerformanceGuesser
{
    private readonly Dictionary<string, ApplicationPerformanceProfile> _profileMap;
    private readonly ILogger<ApplicationPerformanceGuesser> _logger;
    private readonly INfInstanceSelector _nfInstanceSelector;

    public ApplicationPerformanceGuesser(string jsonPath, ILogger<ApplicationPerformanceGuesser> logger, INfInstanceSelector nfInstanceSelector)
    {
        _logger = logger;
        _nfInstanceSelector = nfInstanceSelector;
        
        try
        {
            if (!File.Exists(jsonPath))
            {
                _logger.LogError("Performance profiles file not found at: {JsonPath}", jsonPath);
                _profileMap = new Dictionary<string, ApplicationPerformanceProfile>();
                return;
            }
            
            var json = File.ReadAllText(jsonPath);
            var options = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true,
                Converters = 
                {
                    new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)
                }
            };
            
            _profileMap = JsonSerializer.Deserialize<Dictionary<string, ApplicationPerformanceProfile>>(json, options);
            
            if (_profileMap == null)
            {
                _logger.LogError("Deserialization returned null, using empty dictionary");
                _profileMap = new Dictionary<string, ApplicationPerformanceProfile>();
            }
            
            _logger.LogInformation("Loaded performance profiles for {Count} application types", _profileMap.Count);
            _logger.LogDebug("Loaded application types: {ApplicationTypes}", 
                string.Join(", ", _profileMap.Keys));
        }
        catch (JsonException jsonEx)
        {
            _logger.LogError(jsonEx, "JSON deserialization error: {Message}", jsonEx.Message);
            _profileMap = new Dictionary<string, ApplicationPerformanceProfile>();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to load performance profiles from {JsonPath}", jsonPath);
            _profileMap = new Dictionary<string, ApplicationPerformanceProfile>();
        }
    }

    /// <summary>
    /// Gets performance profile for application type and slice service type
    /// </summary>
    /// <param name="applicationType">Application type</param>
    /// <param name="sliceServiceType">Slice service type</param>
    /// <param name="userCount">Number of users (optional, for priority adjustment)</param>
    /// <returns>Performance profile</returns>
    public ApplicationPerformanceProfile GetPerformanceProfile(string applicationType, int sliceServiceType, int userCount = 0)
    {
        return GetPerformanceProfile(applicationType, sliceServiceType, null, userCount);
    }

    /// <summary>
    /// Gets performance profile for application type and slice service type with optional reliability override
    /// </summary>
    /// <param name="applicationType">Application type</param>
    /// <param name="sliceServiceType">Slice service type</param>
    /// <param name="reliability">Optional reliability override</param>
    /// <param name="userCount">Number of users (optional, for priority adjustment)</param>
    /// <returns>Performance profile</returns>
    public ApplicationPerformanceProfile GetPerformanceProfile(string applicationType, int sliceServiceType, decimal? reliability, int userCount = 0)
    {
        if (string.IsNullOrWhiteSpace(applicationType))
        {
            _logger.LogWarning("Application type is null or empty, using generic default");
            return AdjustForSliceServiceType(GetDefaultGenericProfile(), sliceServiceType, reliability, userCount);
        }

        // Debug: Log available keys
        _logger.LogDebug("Available application types in profile map: {AvailableTypes}", 
            string.Join(", ", _profileMap.Keys));
        _logger.LogDebug("Looking for application type: '{ApplicationType}'", applicationType);

        if (_profileMap.TryGetValue(applicationType, out var profile))
        {
            _logger.LogDebug("Found performance profile for application type '{ApplicationType}' with base latency {BaseLatency}ms", 
                applicationType, profile.LatencyMs);
            return AdjustForSliceServiceType(profile, sliceServiceType, reliability, userCount);
        }

        _logger.LogWarning("No specific performance profile found for '{ApplicationType}', using generic default", applicationType);
        var fallbackProfile = _profileMap.TryGetValue("generic", out var fallback) 
            ? fallback 
            : GetDefaultGenericProfile();
        _logger.LogDebug("Using generic profile with base latency {BaseLatency}ms", fallbackProfile.LatencyMs);
        return AdjustForSliceServiceType(fallbackProfile, sliceServiceType, reliability, userCount);
    }

    /// <summary>
    /// Predicts performance requirements and NF instance counts for a slice
    /// </summary>
    /// <param name="sliceType">Slice type (eMBB, URLLC, mMTC)</param>
    /// <param name="sliceDifferentiator">Slice differentiator</param>
    /// <param name="applicationType">Application type</param>
    /// <returns>Performance profile with NF instance counts</returns>
    public ApplicationPerformanceProfile Predict(string sliceType, string sliceDifferentiator, string applicationType)
    {
        if (string.IsNullOrWhiteSpace(sliceType))
        {
            _logger.LogWarning("Slice type is null or empty, using eMBB as default");
            sliceType = "eMBB";
        }

        if (string.IsNullOrWhiteSpace(applicationType))
        {
            _logger.LogWarning("Application type is null or empty, using generic default");
            applicationType = "generic";
        }

        // Convert slice type string to slice service type integer
        var sliceServiceType = sliceType.ToUpperInvariant() switch
        {
            "EMBB" => 1,
            "URLLC" => 2,
            "MMTC" => 3,
            _ => 1 // Default to eMBB
        };

        // Get performance profile
        var performanceProfile = GetPerformanceProfile(applicationType, sliceServiceType);
        
        // Get NF instance counts
        var nfCounts = _nfInstanceSelector.Select(sliceType, applicationType);
        
        // Populate NF instance counts into the performance profile
        performanceProfile.NfInstances = nfCounts;
        
        _logger.LogDebug("Predicted performance for {SliceType}+{ApplicationType}: NF Counts={NfCounts}", 
            sliceType, applicationType, string.Join(", ", nfCounts.Select(kvp => $"{kvp.Key}={kvp.Value}")));
        
        return performanceProfile;
    }

    /// <summary>
    /// Adjusts performance profile based on slice service type
    /// </summary>
    /// <param name="baseProfile">Base performance profile</param>
    /// <param name="sliceServiceType">Slice service type</param>
    /// <returns>Adjusted performance profile</returns>
    private ApplicationPerformanceProfile AdjustForSliceServiceType(ApplicationPerformanceProfile baseProfile, int sliceServiceType)
    {
        return AdjustForSliceServiceType(baseProfile, sliceServiceType, null);
    }

    /// <summary>
    /// Adjusts performance profile based on slice service type with optional reliability for packet loss rate estimation
    /// </summary>
    /// <param name="baseProfile">Base performance profile</param>
    /// <param name="sliceServiceType">Slice service type</param>
    /// <param name="reliability">Optional reliability value for packet loss rate estimation</param>
    /// <param name="userCount">Number of users (optional, for priority adjustment)</param>
    /// <returns>Adjusted performance profile</returns>
    private ApplicationPerformanceProfile AdjustForSliceServiceType(ApplicationPerformanceProfile baseProfile, int sliceServiceType, decimal? reliability, int userCount = 0)
    {
        var adjustedProfile = new ApplicationPerformanceProfile
        {
            LatencyMs = baseProfile.LatencyMs,
            Reliability = baseProfile.Reliability,
            PacketLossRate = baseProfile.PacketLossRate,
            PacketLossEstimated = false, // Default to false, will be set to true if estimated
            Priority = baseProfile.Priority,
            // Isolation level will be determined by IsolationLevelGuesser, not here
            Scheduler = baseProfile.Scheduler
        };

        // Determine final reliability: prioritize user-provided value over calculated one
        decimal finalReliability;
        if (reliability.HasValue)
        {
            // Use user-provided reliability directly
            finalReliability = Math.Min(reliability.Value, 100m); // Cap at 100%
            _logger.LogDebug("Using user-provided reliability: {UserReliability}% (capped at {FinalReliability}%)", 
                reliability.Value, finalReliability);
        }
        else
        {
            // Calculate reliability based on slice service type
            finalReliability = AdjustReliability(baseProfile.Reliability, sliceServiceType);
            _logger.LogDebug("Using calculated reliability: {CalculatedReliability}%", finalReliability);
        }

        switch (sliceServiceType)
        {
            case 1: // eMBB - Enhanced Mobile Broadband (3GPP: ≤ 10-20 ms)
                adjustedProfile.LatencyMs = CalculateEmbbLatency(baseProfile.LatencyMs);
                adjustedProfile.Reliability = finalReliability;
                adjustedProfile.PacketLossRate = EstimatePacketLossRate("eMBB", sliceServiceType, adjustedProfile.Reliability, baseProfile);
                adjustedProfile.PacketLossEstimated = true; // Always estimated for consistency
                adjustedProfile.Priority = (PriorityLevel)Math.Min((int)baseProfile.Priority, (int)RequiredPriority(sliceServiceType, userCount));
                // Isolation level will be determined by IsolationLevelGuesser, not here
                adjustedProfile.Scheduler = SchedulerAlgorithm.ProportionalFair;
                break;

            case 2: // URLLC - Ultra-Reliable Low-Latency Communications (3GPP: ≤ 1 ms)
                adjustedProfile.LatencyMs = CalculateUrllcLatency(baseProfile.LatencyMs);
                adjustedProfile.Reliability = finalReliability;
                adjustedProfile.PacketLossRate = EstimatePacketLossRate("URLLC", sliceServiceType, adjustedProfile.Reliability, baseProfile);
                adjustedProfile.PacketLossEstimated = true; // Always estimated for consistency
                adjustedProfile.Priority = (PriorityLevel)Math.Min((int)baseProfile.Priority, (int)RequiredPriority(sliceServiceType, userCount));
                // Isolation level will be determined by IsolationLevelGuesser, not here
                adjustedProfile.Scheduler = SchedulerAlgorithm.WeightedRoundRobin;
                break;

            case 3: // mMTC - Massive Machine Type Communications (3GPP: ≤ 100-500 ms)
                adjustedProfile.LatencyMs = Math.Max(Math.Min(baseProfile.LatencyMs, 500.0m), 100.0m);
                adjustedProfile.Reliability = finalReliability;
                adjustedProfile.PacketLossRate = EstimatePacketLossRate("mMTC", sliceServiceType, adjustedProfile.Reliability, baseProfile);
                adjustedProfile.PacketLossEstimated = true; // Always estimated for consistency
                adjustedProfile.Priority = (PriorityLevel)Math.Min((int)baseProfile.Priority, (int)RequiredPriority(sliceServiceType, userCount));
                // Isolation level will be determined by IsolationLevelGuesser, not here
                adjustedProfile.Scheduler = SchedulerAlgorithm.RoundRobin;
                break;

            default:
                _logger.LogWarning("Unknown slice service type {SliceServiceType}, using base profile", sliceServiceType);
                break;
        }

        // Log priority decision logic
        _logger.LogDebug("Priority Decision: App={AppPriority}, Required(SST={SliceType})={Required}, Final={Final}",
            baseProfile.Priority, sliceServiceType, RequiredPriority(sliceServiceType, userCount), adjustedProfile.Priority);

        return adjustedProfile;
    }

    /// <summary>
    /// Calculates eMBB latency according to the specified algorithm
    /// </summary>
    /// <param name="baseLatency">Base latency from application profile</param>
    /// <returns>Calculated eMBB latency</returns>
    private decimal CalculateEmbbLatency(decimal baseLatency)
    {
        // eMBB latency calculation algorithm:
        // 1. If base latency > 20ms, use 15ms as base
        // 2. Reduce by 20% (multiply by 0.8)
        // 3. Ensure result is within 3GPP bounds (10-20ms)
        
        var embbBaseLatency = baseLatency > 20.0m ? 15.0m : baseLatency;
        var embbLatency = embbBaseLatency * 0.8m;
        var finalLatency = Math.Max(Math.Min(embbLatency, 20.0m), 10.0m);
        
        _logger.LogDebug("eMBB Latency: Original={Original}ms, Base={Base}ms, Calculated={Calculated}ms, Final={Final}ms", 
            baseLatency, embbBaseLatency, embbLatency, finalLatency);
        
        return finalLatency;
    }

    /// <summary>
    /// Calculates URLLC latency according to the specified algorithm
    /// </summary>
    /// <param name="baseLatency">Base latency from application profile</param>
    /// <returns>Calculated URLLC latency</returns>
    private decimal CalculateUrllcLatency(decimal baseLatency)
    {
        // URLLC latency calculation algorithm:
        // 1. If base latency > 1ms, use 0.5ms as base
        // 2. Reduce by 50% (multiply by 0.5)
        // 3. Ensure result is within 3GPP bounds (≤ 1ms)
        
        var urllcBaseLatency = baseLatency > 1.0m ? 0.5m : baseLatency;
        var urllcLatency = urllcBaseLatency * 0.5m;
        var finalLatency = Math.Max(Math.Min(urllcLatency, 1.0m), 0.1m);
        
        _logger.LogDebug("URLLC Latency: Original={Original}ms, Base={Base}ms, Calculated={Calculated}ms, Final={Final}ms", 
            baseLatency, urllcBaseLatency, urllcLatency, finalLatency);
        
        return finalLatency;
    }

    /// <summary>
    /// Gets the minimum required priority for a given slice service type and user count
    /// </summary>
    /// <param name="sliceServiceType">Slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="userCount">Number of users (optional, for massive connectivity scenarios)</param>
    /// <returns>Required priority level for the slice service type</returns>
    private PriorityLevel RequiredPriority(int sliceServiceType, int userCount = 0)
    {
        var basePriority = sliceServiceType switch
        {
            1 => PriorityLevel.Level2, // eMBB
            2 => PriorityLevel.Level1, // URLLC
            3 => PriorityLevel.Level3, // mMTC
            _ => PriorityLevel.Level2, // Default to eMBB
        };

        // Adjust priority based on user count for massive connectivity scenarios
        if (userCount >= 100_000)
        {
            // Massive connectivity scenarios get lower priority to prevent resource hogging
            return (PriorityLevel)Math.Min((int)basePriority + 1, 3); // Increase priority level (lower priority)
        }
        else if (userCount >= 10_000)
        {
            // Large user base gets slightly lower priority
            return (PriorityLevel)Math.Min((int)basePriority + 1, 3);
        }

        return basePriority;
    }

    /// <summary>
    /// Adjusts reliability based on slice service type with realistic bounds
    /// </summary>
    /// <param name="baseReliability">Base reliability from application profile</param>
    /// <param name="sliceServiceType">Slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <returns>Adjusted reliability value</returns>
    private decimal AdjustReliability(decimal baseReliability, int sliceServiceType)
    {
        decimal adjustedReliability;
        
        switch (sliceServiceType)
        {
            case 1: // eMBB: base + 0.3, maximum 99.9
                adjustedReliability = Math.Min(baseReliability + 0.3m, 99.9m);
                break;
                
            case 2: // URLLC: max(base, 99.999)
                adjustedReliability = Math.Max(baseReliability, 99.999m);
                break;
                
            case 3: // mMTC: base * 0.98, minimum 95, maximum 99
                adjustedReliability = baseReliability * 0.98m;
                adjustedReliability = Math.Max(Math.Min(adjustedReliability, 99.0m), 95.0m);
                break;
                
            default:
                adjustedReliability = baseReliability;
                _logger.LogWarning("Unknown slice service type {SliceServiceType}, using base reliability: {BaseReliability}%", 
                    sliceServiceType, baseReliability);
                break;
        }
        
        _logger.LogDebug("Reliability Adjustment: Base={Base}%, SST={SliceServiceType}, Adjusted={Adjusted}%", 
            baseReliability, sliceServiceType, adjustedReliability);
        
        return adjustedReliability;
    }

    /// <summary>
    /// Estimates packet loss rate based on application type, slice service type, and reliability
    /// Uses 3GPP standards and application-specific requirements for realistic calculations
    /// </summary>
    /// <param name="applicationType">Application type for logging purposes</param>
    /// <param name="sliceServiceType">Slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <param name="reliability">Calculated reliability value for packet loss rate estimation</param>
    /// <param name="baseProfile">Base performance profile containing application-specific packet loss rate</param>
    /// <returns>Estimated packet loss rate</returns>
    private decimal EstimatePacketLossRate(string applicationType, int sliceServiceType, decimal reliability, ApplicationPerformanceProfile baseProfile)
    {
        // Validate reliability value (should not exceed 100%)
        var validatedReliability = Math.Min(reliability, 100m);
        if (validatedReliability != reliability)
        {
            _logger.LogWarning("Reliability value {OriginalReliability}% exceeds 100%, using 100% for packet loss rate calculation", 
                reliability);
        }

        // Start with application-specific base packet loss rate from JSON profile
        var applicationBasePLR = baseProfile.PacketLossRate;
        
        // Calculate expected packet loss based on reliability
        var expectedPacketLoss = 100m - validatedReliability;
        
        // Apply slice service type adjustments based on 3GPP standards with early clipping for URLLC
        var sliceAdjustedPLR = sliceServiceType switch
        {
            1 => ApplyEmbbAdjustment(applicationBasePLR, expectedPacketLoss), // eMBB
            2 => Math.Min(ApplyUrllcAdjustment(applicationBasePLR, expectedPacketLoss), expectedPacketLoss), // URLLC with early clipping
            3 => ApplyMmtcAdjustment(applicationBasePLR, expectedPacketLoss),  // mMTC
            _ => applicationBasePLR // Default to application base
        };
        
        // Apply final reliability-based tolerance limit (only for non-URLLC cases)
        var toleranceLimit = expectedPacketLoss * 1.5m; // Allow 50% tolerance
        var finalPacketLossRate = sliceServiceType == 2 ? sliceAdjustedPLR : Math.Min(sliceAdjustedPLR, toleranceLimit);
        
        _logger.LogDebug("Packet Loss Rate Estimation for {ApplicationType} (SST={SliceServiceType}): " +
                        "Reliability={Reliability}%, ExpectedLoss={ExpectedLoss}%, ToleranceLimit={ToleranceLimit}%, " +
                        "AppBasePLR={AppBasePLR}%, SliceAdjustedPLR={SliceAdjustedPLR}%, FinalPLR={FinalPLR}%",
                        applicationType, sliceServiceType, validatedReliability, expectedPacketLoss, toleranceLimit, 
                        applicationBasePLR, sliceAdjustedPLR, finalPacketLossRate);
        
        return finalPacketLossRate;
    }

    /// <summary>
    /// Applies eMBB-specific packet loss rate adjustments based on 3GPP standards
    /// eMBB focuses on high data rates with moderate reliability requirements
    /// </summary>
    /// <param name="applicationBasePLR">Application-specific base packet loss rate</param>
    /// <param name="expectedPacketLoss">Expected packet loss based on reliability</param>
    /// <returns>Adjusted packet loss rate for eMBB</returns>
    private decimal ApplyEmbbAdjustment(decimal applicationBasePLR, decimal expectedPacketLoss)
    {
        // eMBB: Balance between data rate and reliability
        // Reduce packet loss by 20-40% compared to application base, but maintain reasonable levels
        var reductionFactor = 0.7m; // 30% reduction
        var adjustedPLR = applicationBasePLR * reductionFactor;
        
        // Ensure minimum reasonable packet loss for eMBB (0.1% - 2%)
        var minPLR = 0.1m;
        var maxPLR = 2.0m;
        
        return Math.Max(Math.Min(adjustedPLR, maxPLR), minPLR);
    }

    /// <summary>
    /// Applies URLLC-specific packet loss rate adjustments based on 3GPP standards
    /// URLLC requires ultra-reliable communications with very low packet loss
    /// </summary>
    /// <param name="applicationBasePLR">Application-specific base packet loss rate</param>
    /// <param name="expectedPacketLoss">Expected packet loss based on reliability</param>
    /// <returns>Adjusted packet loss rate for URLLC</returns>
    private decimal ApplyUrllcAdjustment(decimal applicationBasePLR, decimal expectedPacketLoss)
    {
        // URLLC: Ultra-reliable with very low packet loss
        // Aggressively reduce packet loss by 80-95% compared to application base
        var reductionFactor = 0.1m; // 90% reduction
        var adjustedPLR = applicationBasePLR * reductionFactor;
        
        // URLLC requires extremely low packet loss (0.001% - 0.1%)
        var minPLR = 0.001m;
        var maxPLR = 0.1m;
        
        return Math.Max(Math.Min(adjustedPLR, maxPLR), minPLR);
    }

    /// <summary>
    /// Applies mMTC-specific packet loss rate adjustments based on 3GPP standards
    /// mMTC allows higher packet loss for massive connectivity scenarios
    /// </summary>
    /// <param name="applicationBasePLR">Application-specific base packet loss rate</param>
    /// <param name="expectedPacketLoss">Expected packet loss based on reliability</param>
    /// <returns>Adjusted packet loss rate for mMTC</returns>
    private decimal ApplyMmtcAdjustment(decimal applicationBasePLR, decimal expectedPacketLoss)
    {
        // mMTC: Massive connectivity with relaxed reliability
        // Allow higher packet loss by 50-200% compared to application base
        var increaseFactor = 1.5m; // 50% increase
        var adjustedPLR = applicationBasePLR * increaseFactor;
        
        // mMTC allows higher packet loss (0.5% - 10%)
        var minPLR = 0.5m;
        var maxPLR = 10.0m;
        
        return Math.Max(Math.Min(adjustedPLR, maxPLR), minPLR);
    }

    /// <summary>
    /// Gets default generic performance profile
    /// </summary>
    /// <returns>Default generic profile</returns>
    private static ApplicationPerformanceProfile GetDefaultGenericProfile()
    {
        return new ApplicationPerformanceProfile
        {
            LatencyMs = 10.0m,
            Reliability = 99.9m,
            PacketLossRate = 0.1m,
            PacketLossEstimated = false,
            Priority = PriorityLevel.Level3,
            // Isolation level will be determined by IsolationLevelGuesser, not here
            Scheduler = SchedulerAlgorithm.RoundRobin
        };
    }
}

/// <summary>
/// Application performance profile model
/// </summary>
public class ApplicationPerformanceProfile
{
    [JsonPropertyName("latency_ms")]
    public decimal LatencyMs { get; set; }
    
    [JsonPropertyName("reliability")]
    public decimal Reliability { get; set; }
    
    [JsonPropertyName("packet_loss_rate")]
    public decimal PacketLossRate { get; set; }
    
    [JsonPropertyName("packet_loss_estimated")]
    public bool PacketLossEstimated { get; set; }
    
    [JsonPropertyName("priority")]
    public PriorityLevel Priority { get; set; }
    
    [JsonPropertyName("isolation")]
    public IsolationLevel? Isolation { get; set; }
    
    [JsonPropertyName("scheduler")]
    public SchedulerAlgorithm Scheduler { get; set; }
    
    [JsonPropertyName("nf_instances")]
    public Dictionary<string, int> NfInstances { get; set; } = new();
} 