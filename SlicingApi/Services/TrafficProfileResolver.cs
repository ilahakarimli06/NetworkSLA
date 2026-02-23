using SlicingApi.Models.Enums;

namespace SlicingApi.Services;

/// <summary>
/// Traffic profile önerisini slice service type'a göre belirler
/// </summary>
public class TrafficProfileResolver : ITrafficProfileResolver
{
    /// <summary>
    /// Slice service type'a göre uygun traffic profile'ı döner
    /// </summary>
    /// <param name="sliceServiceType">
    /// 1: eMBB (Enhanced Mobile Broadband)
    /// 2: URLLC (Ultra-Reliable Low Latency Communication) 
    /// 3: mMTC (Massive Machine Type Communication)
    /// </param>
    /// <returns>Önerilen traffic profile</returns>
    public TrafficProfile ResolveTrafficProfile(int sliceServiceType)
    {
        return sliceServiceType switch
        {
            1 => TrafficProfile.eMBB,
            2 => TrafficProfile.URLLC,
            3 => TrafficProfile.mMTC,
            _ => TrafficProfile.eMBB
        };
    }
} 