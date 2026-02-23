using System.Text.Json;
using System.Text.Json.Serialization;
using System.Xml;

namespace SlicingApi.Converters;

public class TimeSpanConverter : JsonConverter<TimeSpan>
{
    public override TimeSpan Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var value = reader.GetString();
        if (string.IsNullOrEmpty(value))
            return TimeSpan.Zero;

        try
        {
            // Try to parse as ISO 8601 duration (PT5M, PT1H, etc.)
            return XmlConvert.ToTimeSpan(value);
        }
        catch
        {
            // Fallback: try to parse as standard TimeSpan format (hh:mm:ss)
            if (TimeSpan.TryParse(value, out var timeSpan))
                return timeSpan;
            
            throw new JsonException($"Unable to convert \"{value}\" to TimeSpan.");
        }
    }

    public override void Write(Utf8JsonWriter writer, TimeSpan value, JsonSerializerOptions options)
    {
        // Write as ISO 8601 duration string
        writer.WriteStringValue(XmlConvert.ToString(value));
    }
} 