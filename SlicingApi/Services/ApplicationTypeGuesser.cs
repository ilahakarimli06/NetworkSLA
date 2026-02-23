namespace SlicingApi.Services;

/// <summary>
/// Service for guessing application type based on slice name keywords (score-based matching)
/// </summary>
public class ApplicationTypeGuesser : IApplicationTypeGuesser
{
    private static readonly Dictionary<string, List<string>> _keywordMap = new()
    {
        { "hd_video", new() { "video", "stream", "vod", "broadcast", "hd", "4k", "8k" } },
        { "cloud_gaming", new() { "game", "gaming", "cloud", "xbox", "playstation", "nvidia" } },
        { "factory_automation", new() { "factory", "automation", "robot", "plc", "industrial", "manufacturing" } },
        { "smart_metering", new() { "meter", "utility", "iot", "energy", "power" } },
        { "vr", new() { "vr", "ar", "virtual_reality", "augmented_reality", "metaverse" } },
        { "remote_surgery", new() { "surgery", "remote", "health", "medical", "operation", "robotic", "hospital" } },
        { "autonomous_car", new() { "autonomous", "vehicle", "car", "driving", "v2x", "tesla", "lidar", "self-driving" } },
        { "autonomous_vehicle", new() { "autonomous", "vehicle", "car", "driving", "v2x", "tesla", "lidar", "self-driving" } },
        { "surveillance_camera", new() { "surveillance", "camera", "security", "monitoring", "cctv", "watch" } },
        { "voice_over_nr", new() { "voice", "call", "telephony", "voip", "nr", "5g", "voice_comm", "voicecomm", "voice_communication" } },
        { "smart_city", new() { "city", "traffic", "light", "signal", "intersection", "road", "parking", "pollution", "smartlight", "waste", "surveillance", "urban" } },
        { "emergency_services", new() { "emergency", "ambulance", "police", "fire", "rescue", "disaster", "priority", "911" } },
        { "remote_education", new() { "education", "remote", "elearning", "class", "lecture", "student", "teacher", "online" } },
        { "agriculture_monitoring", new() { "agriculture", "farming", "soil", "drone", "crop", "irrigation", "precision" } },
        { "smart_home", new() { "home", "smart", "appliance", "lighting", "thermostat", "security", "domotic" } },
        { "logistics_tracking", new() { "logistics", "tracking", "shipment", "fleet", "delivery", "supply", "warehouse" } },
        { "massive_connectivity", new() { "iot", "sensor", "massive", "low_power", "nbiot", "mmtc", "sensor_network" } },
        { "mission_critical", new() { "critical", "safety", "industrial", "mission", "control", "low_latency", "reliability", "safety_critical" } },
        { "secure_communication", new() { "secure", "security", "encrypted", "private", "confidential", "protected", "vpn", "tunnel", "encryption", "secure_comm", "securecomm", "sec_comm", "seccomm" } }
    };

    /// <summary>
    /// Guesses application type based on the most matching keywords (score-based)
    /// </summary>
    /// <param name="sliceName">Name of the slice</param>
    /// <returns>Best matched application type or "generic" if no match</returns>
    public string GuessApplicationType(string sliceName)
    {
        if (string.IsNullOrWhiteSpace(sliceName))
            return "generic";

        var lower = sliceName.ToLowerInvariant();
        string bestMatch = "generic";
        int bestScore = 0;

        foreach (var pair in _keywordMap)
        {
            int score = pair.Value.Count(keyword => lower.Contains(keyword));
            if (score > bestScore)
            {
                bestScore = score;
                bestMatch = pair.Key;
            }
        }

        return bestMatch;
    }
} 