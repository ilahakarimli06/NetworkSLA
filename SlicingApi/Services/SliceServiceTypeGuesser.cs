namespace SlicingApi.Services;

/// <summary>
/// Service for guessing slice service type based on application type and slice name
/// </summary>
public class SliceServiceTypeGuesser : ISliceServiceTypeGuesser
{
    private readonly ILogger<SliceServiceTypeGuesser> _logger;

    private static readonly HashSet<string> _embbApplicationTypes = new()
    {
        "hd_video",
        "cloud_gaming",
        "vr",
        "remote_education",
        "voice_over_nr"
    };

    private static readonly HashSet<string> _urllcApplicationTypes = new()
    {
        "factory_automation",
        "remote_surgery",
        "autonomous_car",
        "autonomous_vehicle",
        "emergency_services",
        "mission_critical",
        "secure_communication"
    };

    private static readonly HashSet<string> _mmtcApplicationTypes = new()
    {
        "smart_metering",
        "smart_city",
        "agriculture_monitoring",
        "smart_home",
        "logistics_tracking",
        "massive_connectivity",
        "surveillance_camera"
    };

    private static readonly Dictionary<int, List<string>> _serviceTypeKeywords = new()
    {
        { 1, new List<string> { "video", "stream", "vod", "broadcast", "hd", "4k", "8k", "game", "gaming", "cloud", "vr", "ar", "virtual", "augmented", "reality", "metaverse", "education", "lecture", "voice", "call", "telephony" } },
        { 2, new List<string> { "factory", "automation", "robot", "plc", "industrial", "manufacturing", "surgery", "remote", "health", "medical", "operation", "robotic", "hospital", "autonomous", "vehicle", "car", "driving", "v2x", "tesla", "lidar", "self-driving", "emergency", "ambulance", "police", "fire", "rescue", "disaster", "priority", "911", "critical", "safety", "mission", "control", "low_latency", "reliability", "safety_critical" } },
        { 3, new List<string> { "meter", "utility", "iot", "smart", "energy", "power", "traffic", "light", "signal", "intersection", "road", "city", "parking", "pollution", "waste", "surveillance", "urban", "agriculture", "farming", "soil", "drone", "crop", "irrigation", "precision", "home", "appliance", "lighting", "thermostat", "security", "domotic", "logistics", "tracking", "shipment", "fleet", "delivery", "supply", "warehouse", "sensor", "massive", "low_power", "nbiot", "mmtc", "sensor_network", "camera", "cctv", "watch" } }
    };

    public SliceServiceTypeGuesser(ILogger<SliceServiceTypeGuesser> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// Guesses slice service type based on application type and slice name
    /// </summary>
    /// <param name="applicationType">Detected application type</param>
    /// <param name="sliceName">Name of the slice</param>
    /// <returns>Suggested slice service type (1=eMBB, 2=URLLC, 3=mMTC)</returns>
    public int GuessSliceServiceType(string applicationType, string sliceName)
    {
        if (string.IsNullOrWhiteSpace(applicationType))
        {
            _logger.LogWarning("Application type is null or empty, using keyword-based detection");
            return GuessFromKeywords(sliceName);
        }

        if (_embbApplicationTypes.Contains(applicationType))
        {
            _logger.LogDebug("Application type '{ApplicationType}' maps to eMBB (1)", applicationType);
            return 1;
        }

        if (_urllcApplicationTypes.Contains(applicationType))
        {
            _logger.LogDebug("Application type '{ApplicationType}' maps to URLLC (2)", applicationType);
            return 2;
        }

        if (_mmtcApplicationTypes.Contains(applicationType))
        {
            _logger.LogDebug("Application type '{ApplicationType}' maps to mMTC (3)", applicationType);
            return 3;
        }

        _logger.LogDebug("Application type '{ApplicationType}' not in predefined lists, using keyword-based detection", applicationType);
        return GuessFromKeywords(sliceName);
    }

    /// <summary>
    /// Guesses service type from slice name keywords
    /// </summary>
    /// <param name="sliceName">Name of the slice</param>
    /// <returns>Suggested slice service type</returns>
    private int GuessFromKeywords(string sliceName)
    {
        if (string.IsNullOrWhiteSpace(sliceName))
        {
            _logger.LogWarning("Slice name is null or empty, defaulting to eMBB (1)");
            return 1;
        }

        var lower = sliceName.ToLowerInvariant();
        var scores = new Dictionary<int, int> { { 1, 0 }, { 2, 0 }, { 3, 0 } };

        foreach (var kvp in _serviceTypeKeywords)
        {
            var serviceType = kvp.Key;
            var keywords = kvp.Value;

            foreach (var keyword in keywords)
            {
                if (lower.Contains(keyword))
                {
                    scores[serviceType]++;
                    _logger.LogTrace("Keyword '{Keyword}' found in slice name '{SliceName}' for service type {ServiceType}", keyword, sliceName, serviceType);
                }
            }
        }

        var bestServiceType = scores.OrderByDescending(kvp => kvp.Value).First();
        
        if (bestServiceType.Value == 0)
        {
            _logger.LogDebug("No keywords matched for slice name '{SliceName}', defaulting to eMBB (1)", sliceName);
            return 1;
        }

        var serviceTypeName = bestServiceType.Key switch
        {
            1 => "eMBB",
            2 => "URLLC", 
            3 => "mMTC",
            _ => "Unknown"
        };

        _logger.LogDebug("Slice name '{SliceName}' scored {Score} for {ServiceType} ({ServiceTypeNumber})", 
            sliceName, bestServiceType.Value, serviceTypeName, bestServiceType.Key);

        return bestServiceType.Key;
    }
} 