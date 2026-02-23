using SlicingApi.Models;

namespace SlicingApi.Services;

/// <summary>
/// Interface for QoS calculation service
/// </summary>
public interface IQosCalculator
{
    /// <summary>
    /// Calculates QoS parameters for given application type and user count
    /// </summary>
    /// <param name="applicationType">Application type (e.g., "hd_video", "cloud_gaming")</param>
    /// <param name="userCount">Number of users</param>
    /// <returns>Tuple of (gbr, mbr, bandwidth)</returns>
    (int gbr, int mbr, decimal bandwidth) Calculate(string applicationType, int userCount);

    /// <summary>
    /// Calculates QoS parameters for given application type, slice service type, and user count
    /// </summary>
    /// <param name="applicationType">Application type (e.g., "hd_video", "cloud_gaming")</param>
    /// <param name="userCount">Number of users</param>
    /// <param name="sliceServiceType">Slice service type (1=eMBB, 2=URLLC, 3=mMTC)</param>
    /// <returns>Tuple of (gbr, mbr, bandwidth)</returns>
    (int gbr, int mbr, decimal bandwidth) Calculate(string applicationType, int userCount, int sliceServiceType);

    /// <summary>
    /// Gets available application types
    /// </summary>
    /// <returns>List of available application types</returns>
    IEnumerable<string> GetAvailableApplicationTypes();
} 