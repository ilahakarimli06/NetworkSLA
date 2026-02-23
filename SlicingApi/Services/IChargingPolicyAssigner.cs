using SlicingApi.Models.Enums;

namespace SlicingApi.Services;

public interface IChargingPolicyAssigner
{
    Task<ChargingPolicyType> AssignChargingPolicyAsync(Guid sliceId, int sliceServiceType, PriorityLevel priority, IsolationLevel isolation, TrafficProfile trafficProfile, CancellationToken cancellationToken = default);
    Task<ChargingPolicyType> AssignChargingPolicyAsync(Guid sliceId, int sliceServiceType, Guid? slaProfileId, CancellationToken cancellationToken = default);
} 