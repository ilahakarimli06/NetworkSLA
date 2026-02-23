using Npgsql;
using SlicingApi.Models;
using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace SlicingApi.Repositories;

public class SlaProfileRepository : ISlaProfileRepository
{
    private readonly string _connectionString;
    private readonly ILogger<SlaProfileRepository> _logger;

    public SlaProfileRepository(IConfiguration configuration, ILogger<SlaProfileRepository> logger)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection") 
            ?? throw new ArgumentNullException(nameof(configuration), "Connection string not found");
        _logger = logger;
    }

    private static void EnsureValidId(Guid id, string parameterName)
    {
        if (id == Guid.Empty)
        {
            throw new ArgumentException("ID cannot be empty", parameterName);
        }
    }

    private static T ParseEnumSafely<T>(string value) where T : struct, Enum
    {
        if (string.IsNullOrEmpty(value))
            return default(T);
            
        // Try to parse the enum value, ignoring case
        if (Enum.TryParse<T>(value, true, out T result))
            return result;
            
        // If parsing fails, return default value
        return default(T);
    }

    public async Task<SlaProfile?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT sp.id, sp.name, sp.adjustment_frequency, sp.category, sp.status, sp.created_at, sp.updated_at,
                   so.id as objective_id, so.metric_name, so.target_value, so.unit, 
                   so.measurement_interval, so.metric_type, so.status as objective_status,
                   so.created_at as objective_created_at, so.updated_at as objective_updated_at
            FROM sla_profiles sp
            LEFT JOIN sla_objectives so ON sp.id = so.sla_profile_id
            WHERE sp.id = @profile_id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@profile_id", id);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            SlaProfile? slaProfile = null;
            var objectives = new List<SlaObjective>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                if (slaProfile == null)
                {
                    slaProfile = new SlaProfile
                    {
                        Id = reader.GetGuid(0),               // sp.id
                        Name = reader.GetString(1),           // sp.name
                        AdjustmentFrequency = reader.GetTimeSpan(2), // sp.adjustment_frequency
                        Category = ParseEnumSafely<SLAProfileCategory>(reader.GetString(3)), // sp.category
                        Status = ParseEnumSafely<SlaProfileStatus>(reader.GetString(4)), // sp.status
                        CreatedAt = reader.GetDateTime(5),    // sp.created_at
                        UpdatedAt = reader.GetDateTime(6),    // sp.updated_at
                        Objectives = new List<SlaObjective>()
                    };
                }
                
                // SLA Objective varsa ekle
                if (!reader.IsDBNull(7)) // objective_id
                {
                    var objective = new SlaObjective
                    {
                        Id = reader.GetGuid(7),               // so.id (objective_id)
                        SlaProfileId = slaProfile.Id,
                        MetricName = reader.GetString(8),     // so.metric_name
                        TargetValue = reader.GetDecimal(9),   // so.target_value
                        Unit = reader.GetString(10),           // so.unit
                        MeasurementInterval = reader.GetTimeSpan(11), // so.measurement_interval
                        MetricType = Enum.Parse<Models.Enums.MetricType>(reader.GetString(12)), // so.metric_type
                        Status = Enum.Parse<Models.Enums.ObjectiveStatus>(reader.GetString(13)), // so.status as objective_status
                        CreatedAt = reader.GetDateTime(14),   // so.created_at (objective_created_at)
                        UpdatedAt = reader.GetDateTime(15)    // so.updated_at (objective_updated_at)
                    };
                    objectives.Add(objective);
                }
            }
            
            if (slaProfile != null)
            {
                slaProfile.Objectives = objectives;
            }
            
            return slaProfile;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving SLA profile with id: {ProfileId} from database", id);
            throw;
        }
    }

    public async Task<IEnumerable<SlaProfile>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT sp.id, sp.name, sp.adjustment_frequency, sp.category, sp.status, sp.created_at, sp.updated_at
            FROM sla_profiles sp
            ORDER BY sp.created_at DESC";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var profiles = new List<SlaProfile>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                var profile = new SlaProfile
                {
                    Id = reader.GetGuid(0),               // sp.id
                    Name = reader.GetString(1),           // sp.name
                    AdjustmentFrequency = reader.GetTimeSpan(2), // sp.adjustment_frequency
                    Category = Enum.Parse<SLAProfileCategory>(reader.GetString(3)), // sp.category
                    Status = Enum.Parse<SlaProfileStatus>(reader.GetString(4)), // sp.status
                    CreatedAt = reader.GetDateTime(5),    // sp.created_at
                    UpdatedAt = reader.GetDateTime(6),    // sp.updated_at
                };
                profiles.Add(profile);
            }
            
            return profiles;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all SLA profiles from database");
            throw;
        }
    }

    public async Task<IEnumerable<SlaProfile>> GetByStatusAsync(SlaProfileStatus status, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT sp.id, sp.name, sp.adjustment_frequency, sp.category, sp.status, sp.created_at, sp.updated_at
            FROM sla_profiles sp
            WHERE sp.status::text = @status
            ORDER BY sp.created_at DESC";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@status", NpgsqlTypes.NpgsqlDbType.Unknown, status.ToString());
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var profiles = new List<SlaProfile>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                var profile = new SlaProfile
                {
                    Id = reader.GetGuid(0),               // sp.id
                    Name = reader.GetString(1),           // sp.name
                    AdjustmentFrequency = reader.GetTimeSpan(2), // sp.adjustment_frequency
                    Category = Enum.Parse<SLAProfileCategory>(reader.GetString(3)), // sp.category
                    Status = Enum.Parse<SlaProfileStatus>(reader.GetString(4)), // sp.status
                    CreatedAt = reader.GetDateTime(5),    // sp.created_at
                    UpdatedAt = reader.GetDateTime(6),    // sp.updated_at
                };
                profiles.Add(profile);
            }
            
            return profiles;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving SLA profiles by status: {Status} from database", status);
            throw;
        }
    }

    public async Task<IEnumerable<NetworkSlice>> GetSlicesByProfileIdAsync(Guid profileId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT ns.id, ns.name, ns.slice_service_type, ns.slice_differentiator,
                   ns.bandwidth_mhz, ns.gbr_kbps, ns.mbr_kbps, ns.latency_requirement_ms,
                   ns.reliability, ns.packet_loss_rate, ns.priority, ns.isolation,
                   ns.coverage_areas, ns.traffic_profile, ns.charging_policy,
                   ns.scheduler, ns.created_at, ns.updated_at, ns.status, ns.sla_profile_id
            FROM network_slices ns
            WHERE ns.sla_profile_id = @profile_id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@profile_id", profileId);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var slices = new List<NetworkSlice>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                var slice = new NetworkSlice
                {
                    Id = reader.GetGuid(0),
                    Name = reader.GetString(1),
                    SliceServiceType = reader.GetInt32(2),
                    SliceDifferentiator = reader.GetString(3),
                    BandwidthMhz = reader.GetDecimal(4),
                    GbrKbps = reader.GetInt32(5),
                    MbrKbps = reader.GetInt32(6),
                    LatencyRequirementMs = reader.GetDecimal(7),
                    Reliability = reader.GetDecimal(8),
                    PacketLossRate = reader.GetDecimal(9),
                    Priority = Enum.Parse<PriorityLevel>(reader.GetString(10)),
                    Isolation = Enum.Parse<IsolationLevel>(reader.GetString(11)),
                    CoverageAreas = reader.GetFieldValue<string[]>(12).ToList(),
                    TrafficProfile = Enum.Parse<TrafficProfile>(reader.GetString(13)),
                    ChargingPolicy = Enum.Parse<ChargingPolicyType>(reader.GetString(14)),
                    Scheduler = Enum.Parse<SchedulerAlgorithm>(reader.GetString(15)),
                    CreatedAt = reader.GetDateTime(16),
                    UpdatedAt = reader.GetDateTime(17),
                    Status = Enum.Parse<Status>(reader.GetString(18)),
                    SlaProfileId = reader.IsDBNull(19) ? null : reader.GetGuid(19)
                };
                slices.Add(slice);
            }
            
            return slices;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving slices for profile: {ProfileId} from database", profileId);
            throw;
        }
    }

    public async Task<IEnumerable<SlaObjective>> GetObjectivesByProfileIdAsync(Guid profileId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT id, sla_profile_id, metric_name, target_value, unit, 
                   measurement_interval, metric_type, status, created_at, updated_at
            FROM sla_objectives
            WHERE sla_profile_id = @profile_id
            ORDER BY created_at DESC";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@profile_id", profileId);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var objectives = new List<SlaObjective>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                var objective = new SlaObjective
                {
                    Id = reader.GetGuid(0),
                    SlaProfileId = reader.GetGuid(1),
                    MetricName = reader.GetString(2),
                    TargetValue = reader.GetDecimal(3),
                    Unit = reader.GetString(4),
                    MeasurementInterval = reader.GetTimeSpan(5),
                    MetricType = Enum.Parse<Models.Enums.MetricType>(reader.GetString(6)),
                    Status = Enum.Parse<Models.Enums.ObjectiveStatus>(reader.GetString(7)),
                    CreatedAt = reader.GetDateTime(8),
                    UpdatedAt = reader.GetDateTime(9)
                };
                objectives.Add(objective);
            }
            
            return objectives;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving objectives for profile: {ProfileId} from database", profileId);
            throw;
        }
    }

    public async Task<SlaProfile> CreateAsync(SlaProfile slaProfile, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO sla_profiles (id, name, adjustment_frequency, category, status, created_at, updated_at) 
            VALUES (@id, @name, @adjustment_frequency, @category, @status, @created_at, @updated_at)
            RETURNING id, name, adjustment_frequency, category, status, created_at, updated_at";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@id", slaProfile.Id);
            command.Parameters.AddWithValue("@name", slaProfile.Name);
            command.Parameters.AddWithValue("@adjustment_frequency", slaProfile.AdjustmentFrequency);
            var categoryParam = command.Parameters.Add("@category", NpgsqlTypes.NpgsqlDbType.Unknown);
            categoryParam.Value = slaProfile.Category.ToString();
            categoryParam.DataTypeName = "sla_profile_category";
            var statusParam = command.Parameters.Add("@status", NpgsqlTypes.NpgsqlDbType.Unknown);
            statusParam.Value = slaProfile.Status.ToString();
            statusParam.DataTypeName = "profile_status_enum";
            command.Parameters.AddWithValue("@created_at", slaProfile.CreatedAt);
            command.Parameters.AddWithValue("@updated_at", slaProfile.UpdatedAt);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            if (await reader.ReadAsync(cancellationToken))
            {
                slaProfile.Id = reader.GetGuid(0);
                slaProfile.Name = reader.GetString(1);
                slaProfile.AdjustmentFrequency = reader.GetTimeSpan(2);
                slaProfile.Category = Enum.Parse<SLAProfileCategory>(reader.GetString(3));
                slaProfile.Status = Enum.Parse<SlaProfileStatus>(reader.GetString(4));
                slaProfile.CreatedAt = reader.GetDateTime(5);
                slaProfile.UpdatedAt = reader.GetDateTime(6);
            }
            
            _logger.LogInformation("Created SLA profile with id: {Id} in database", slaProfile.Id);
            return slaProfile;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating SLA profile in database");
            throw;
        }
    }

    public async Task<SlaProfile?> UpdateAsync(SlaProfile slaProfile, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE sla_profiles 
            SET name = @name, adjustment_frequency = @adjustment_frequency, category = @category, status = @status, updated_at = @updated_at
            WHERE id = @id
            RETURNING id, name, adjustment_frequency, category, status, created_at, updated_at";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@id", slaProfile.Id);
            command.Parameters.AddWithValue("@name", slaProfile.Name);
            command.Parameters.AddWithValue("@adjustment_frequency", slaProfile.AdjustmentFrequency);
            var categoryParam = command.Parameters.Add("@category", NpgsqlTypes.NpgsqlDbType.Unknown);
            categoryParam.Value = slaProfile.Category.ToString();
            categoryParam.DataTypeName = "sla_profile_category";
            var statusParam = command.Parameters.Add("@status", NpgsqlTypes.NpgsqlDbType.Unknown);
            statusParam.Value = slaProfile.Status.ToString();
            statusParam.DataTypeName = "profile_status_enum";
            command.Parameters.AddWithValue("@updated_at", DateTime.UtcNow);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            if (await reader.ReadAsync(cancellationToken))
            {
                slaProfile.Id = reader.GetGuid(0);
                slaProfile.Name = reader.GetString(1);
                slaProfile.AdjustmentFrequency = reader.GetTimeSpan(2);
                slaProfile.Category = Enum.Parse<SLAProfileCategory>(reader.GetString(3));
                slaProfile.Status = Enum.Parse<SlaProfileStatus>(reader.GetString(4));
                slaProfile.CreatedAt = reader.GetDateTime(5);
                slaProfile.UpdatedAt = reader.GetDateTime(6);
                
                _logger.LogInformation("Updated SLA profile with id: {Id} in database", slaProfile.Id);
                return slaProfile;
            }
            
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating SLA profile with id: {Id} in database", slaProfile.Id);
            throw;
        }
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = "DELETE FROM sla_profiles WHERE id = @id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@id", id);
            
            var rowsAffected = await command.ExecuteNonQueryAsync(cancellationToken);
            
            if (rowsAffected > 0)
            {
                _logger.LogInformation("Deleted SLA profile with id: {Id} from database", id);
                return true;
            }
            else
            {
                _logger.LogWarning("No SLA profile found with id: {Id} to delete", id);
                return false;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting SLA profile with id: {Id} from database", id);
            throw;
        }
    }

    public async Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = "SELECT 1 FROM sla_profiles WHERE id = @id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@id", id);
            
            var result = await command.ExecuteScalarAsync(cancellationToken);
            return result != null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking existence of SLA profile with id: {Id} in database", id);
            throw;
        }
    }
} 