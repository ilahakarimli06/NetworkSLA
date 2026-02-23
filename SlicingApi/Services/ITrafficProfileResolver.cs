using SlicingApi.Models.Enums;

namespace SlicingApi.Services;

public interface ITrafficProfileResolver
{
    TrafficProfile ResolveTrafficProfile(int sliceServiceType);
} 