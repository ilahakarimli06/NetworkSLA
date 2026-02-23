using Npgsql;
using SlicingApi.Models;
using SlicingApi.Models.Enums;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace SlicingApi.Repositories;

public class NetworkSliceRepository : INetworkSliceRepository
{
    private readonly string _connectionString;
    private readonly ILogger<NetworkSliceRepository> _logger;

    public NetworkSliceRepository(IConfiguration configuration, ILogger<NetworkSliceRepository> logger)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection") 
            ?? throw new ArgumentNullException(nameof(configuration), "Connection string not found");
        _logger = logger;
    }

    public async Task<IEnumerable<NetworkSlice>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT 
                id, name, slice_service_type, slice_differentiator, bandwidth_mhz, 
                gbr_kbps, mbr_kbps, latency_requirement_ms, reliability, packet_loss_rate,
                priority, isolation, coverage_areas, traffic_profile, charging_policy,
                scheduler, created_at, updated_at,
                status, sla_profile_id, user_count, application_type
            FROM network_slices 
            WHERE status != 'Terminated'
            ORDER BY created_at DESC";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var slices = new List<NetworkSlice>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                var slice = MapReaderToNetworkSlice(reader);
                slices.Add(slice);
            }
            
            return slices;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all network slices from database");
            throw;
        }
    }

    public async Task<IEnumerable<NetworkSlice>> GetByStatusAsync(Status status, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT 
                id, name, slice_service_type, slice_differentiator, bandwidth_mhz, 
                gbr_kbps, mbr_kbps, latency_requirement_ms, reliability, packet_loss_rate,
                priority, isolation, coverage_areas, traffic_profile, charging_policy,
                scheduler, created_at, updated_at,
                status, sla_profile_id, user_count, application_type
            FROM network_slices 
            WHERE status = @status
            ORDER BY created_at DESC";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            var statusParam = command.Parameters.Add("@status", NpgsqlTypes.NpgsqlDbType.Unknown);
            statusParam.Value = status.ToString();
            statusParam.DataTypeName = "status_enum";
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var slices = new List<NetworkSlice>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                var slice = MapReaderToNetworkSlice(reader);
                slices.Add(slice);
            }
            
            _logger.LogInformation("Retrieved {Count} network slices with status: {Status}", slices.Count, status);
            return slices;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving network slices by status: {Status} from database", status);
            throw;
        }
    }

    public async Task<IEnumerable<NetworkSlice>> GetAllIncludingTerminatedAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT 
                id, name, slice_service_type, slice_differentiator, bandwidth_mhz, 
                gbr_kbps, mbr_kbps, latency_requirement_ms, reliability, packet_loss_rate,
                priority, isolation, coverage_areas, traffic_profile, charging_policy,
                scheduler, created_at, updated_at,
                status, sla_profile_id, user_count, application_type
            FROM network_slices 
            ORDER BY created_at DESC";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var slices = new List<NetworkSlice>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                slices.Add(MapReaderToNetworkSlice(reader));
            }
            
            _logger.LogDebug("Retrieved {Count} network slices (including terminated) from database", slices.Count);
            return slices;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all network slices (including terminated) from database");
            throw;
        }
    }

    public async Task<NetworkSlice?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT 
                id, name, slice_service_type, slice_differentiator, bandwidth_mhz, 
                gbr_kbps, mbr_kbps, latency_requirement_ms, reliability, packet_loss_rate,
                priority, isolation, coverage_areas, traffic_profile, charging_policy,
                scheduler, created_at, updated_at,
                status, sla_profile_id, user_count, application_type
            FROM network_slices 
            WHERE id = @id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@id", id);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            if (await reader.ReadAsync(cancellationToken))
            {
                return MapReaderToNetworkSlice(reader);
            }
            
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving network slice with id: {Id} from database", id);
            throw;
        }
    }

    public async Task CreateAsync(NetworkSlice slice, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO network_slices (
                id, name, slice_service_type, slice_differentiator, bandwidth_mhz, 
                gbr_kbps, mbr_kbps, latency_requirement_ms, reliability, packet_loss_rate,
                priority, isolation, coverage_areas, traffic_profile, charging_policy,
                scheduler, created_at, updated_at,
                status, sla_profile_id, user_count, application_type
            ) VALUES (
                @id, @name, @slice_service_type, @slice_differentiator, @bandwidth_mhz, 
                @gbr_kbps, @mbr_kbps, @latency_requirement_ms, @reliability, @packet_loss_rate,
                @priority, @isolation, @coverage_areas, @traffic_profile, @charging_policy,
                @scheduler, @created_at, @updated_at,
                @status, @sla_profile_id, @user_count, @application_type
            )";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            
            _logger.LogInformation("🔍 DEBUG: Repository CreateAsync - slice.UserCount: {UserCount}, slice.ApplicationType: {ApplicationType}", 
                slice.UserCount, slice.ApplicationType);
            
            AddSliceParameters(command, slice);
            
            await command.ExecuteNonQueryAsync(cancellationToken);
            
            _logger.LogInformation("Created network slice with id: {Id} in database", slice.Id);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating network slice in database");
            throw;
        }
    }

    public async Task UpdateAsync(NetworkSlice slice, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE network_slices SET 
                name = @name, slice_service_type = @slice_service_type, 
                slice_differentiator = @slice_differentiator, bandwidth_mhz = @bandwidth_mhz, 
                gbr_kbps = @gbr_kbps, mbr_kbps = @mbr_kbps, 
                latency_requirement_ms = @latency_requirement_ms, reliability = @reliability, 
                packet_loss_rate = @packet_loss_rate, priority = @priority, 
                isolation = @isolation, coverage_areas = @coverage_areas, 
                traffic_profile = @traffic_profile, charging_policy = @charging_policy,
                scheduler = @scheduler, updated_at = @updated_at,
                status = @status, sla_profile_id = @sla_profile_id,
                user_count = @user_count, application_type = @application_type
            WHERE id = @id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            AddSliceParameters(command, slice);
            
            var rowsAffected = await command.ExecuteNonQueryAsync(cancellationToken);
            
            if (rowsAffected > 0)
            {
                _logger.LogInformation("Updated network slice with id: {Id} in database", slice.Id);
            }
            else
            {
                _logger.LogWarning("No network slice found with id: {Id} to update", slice.Id);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating network slice with id: {Id} in database", slice.Id);
            throw;
        }
    }

    public async Task UpdateStatusAsync(Guid id, Status newStatus, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE network_slices SET 
                status = @status, 
                updated_at = @updated_at
            WHERE id = @id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@id", id);
            command.Parameters.AddWithValue("@updated_at", DateTime.UtcNow);
            
            // PostgreSQL enum parameter için explicit tip belirtme
            var statusParam = command.Parameters.Add("@status", NpgsqlTypes.NpgsqlDbType.Unknown);
            statusParam.Value = newStatus.ToString();
            statusParam.DataTypeName = "status_enum";
            
            var rowsAffected = await command.ExecuteNonQueryAsync(cancellationToken);
            
            if (rowsAffected > 0)
            {
                _logger.LogInformation("Updated network slice status with id: {Id} to {NewStatus} in database", id, newStatus);
            }
            else
            {
                _logger.LogWarning("No network slice found with id: {Id} to update status", id);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating network slice status with id: {Id} to {NewStatus} in database", id, newStatus);
            throw;
        }
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        // Soft delete: Set status to Terminated instead of hard delete
        await UpdateStatusAsync(id, Status.Terminated, cancellationToken);
        _logger.LogInformation("Soft deleted network slice with id: {Id} (set status to Terminated)", id);
    }

    public async Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = "SELECT 1 FROM network_slices WHERE id = @id";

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
            _logger.LogError(ex, "Error checking existence of network slice with id: {Id} in database", id);
            throw;
        }
    }

    public async Task<bool> ExistsSliceWithServiceTypeAndDifferentiatorAsync(int sliceServiceType, string differentiator, CancellationToken cancellationToken = default)
    {
        // Defensive programming: null and whitespace checking
        if (string.IsNullOrWhiteSpace(differentiator))
        {
            _logger.LogWarning("Differentiator is null or whitespace, returning false for existence check");
            return false;
        }

        if (sliceServiceType <= 0)
        {
            _logger.LogWarning("Invalid slice service type: {SliceServiceType}, returning false for existence check", sliceServiceType);
            return false;
        }

        const string sql = "SELECT 1 FROM network_slices WHERE slice_service_type = @slice_service_type AND slice_differentiator = @slice_differentiator";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@slice_service_type", sliceServiceType);
            command.Parameters.AddWithValue("@slice_differentiator", differentiator);
            
            var result = await command.ExecuteScalarAsync(cancellationToken);
            
            var exists = result != null;
            _logger.LogDebug("Existence check for SST={SliceServiceType}, SD={Differentiator}: {Exists}", 
                sliceServiceType, differentiator, exists);
            
            return exists;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking existence of network slice with service type: {SliceServiceType} and differentiator: {Differentiator} in database", 
                sliceServiceType, differentiator);
            throw;
        }
    }

    public async Task<bool> ExistsSliceWithNameAndServiceTypeAsync(string name, int sliceServiceType, CancellationToken cancellationToken = default)
    {
        // Defensive programming: null and whitespace checking
        if (string.IsNullOrWhiteSpace(name))
        {
            _logger.LogWarning("Slice name is null or whitespace, returning false for existence check");
            return false;
        }

        if (sliceServiceType <= 0)
        {
            _logger.LogWarning("Invalid slice service type: {SliceServiceType}, returning false for existence check", sliceServiceType);
            return false;
        }

        const string sql = "SELECT 1 FROM network_slices WHERE LOWER(name) = LOWER(@name) AND slice_service_type = @slice_service_type";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@name", name);
            command.Parameters.AddWithValue("@slice_service_type", sliceServiceType);
            
            var result = await command.ExecuteScalarAsync(cancellationToken);
            
            var exists = result != null;
            _logger.LogDebug("Name existence check for name='{Name}', SST={SliceServiceType}: {Exists}", 
                name, sliceServiceType, exists);
            
            return exists;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking existence of network slice with name: {Name} and service type: {SliceServiceType} in database", 
                name, sliceServiceType);
            throw;
        }
    }

    #region Private Helper Methods

    private NetworkSlice MapReaderToNetworkSlice(NpgsqlDataReader reader)
    {
        return new NetworkSlice
        {
            Id = reader.GetGuid(0),                                            // id
            Name = reader.GetString(1),                                        // name
            SliceServiceType = reader.GetInt32(2),                             // slice_service_type
            SliceDifferentiator = reader.GetString(3),                         // slice_differentiator
            BandwidthMhz = reader.GetDecimal(4),                               // bandwidth_mhz
            GbrKbps = reader.GetInt32(5),                                      // gbr_kbps
            MbrKbps = reader.GetInt32(6),                                      // mbr_kbps
            LatencyRequirementMs = reader.GetDecimal(7),                       // latency_requirement_ms
            Reliability = reader.GetDecimal(8),                                // reliability
            PacketLossRate = reader.GetDecimal(9),                             // packet_loss_rate
            Priority = Enum.Parse<PriorityLevel>(reader.GetString(10)),        // priority
            Isolation = Enum.Parse<IsolationLevel>(reader.GetString(11)),      // isolation
            CoverageAreas = reader.GetFieldValue<string[]>(12)?.ToList() ?? new List<string>(), // coverage_areas
            TrafficProfile = Enum.Parse<TrafficProfile>(reader.GetString(13)), // traffic_profile
            ChargingPolicy = Enum.Parse<ChargingPolicyType>(reader.GetString(14)), // charging_policy
            Scheduler = Enum.Parse<SchedulerAlgorithm>(reader.GetString(15)),  // scheduler
            CreatedAt = reader.GetDateTime(16),                                // created_at
            UpdatedAt = reader.GetDateTime(17),                                // updated_at
            Status = Enum.Parse<Status>(reader.GetString(18)),                 // status
            SlaProfileId = reader.IsDBNull(19) ? null : reader.GetGuid(19), // sla_profile_id
            UserCount = reader.IsDBNull(20) ? 0 : reader.GetInt32(20),      // user_count
            ApplicationType = reader.IsDBNull(21) ? null : reader.GetString(21) // application_type
        };
    }

    private void AddSliceParameters(NpgsqlCommand command, NetworkSlice slice)
    {
        command.Parameters.AddWithValue("@id", slice.Id);
        command.Parameters.AddWithValue("@name", slice.Name);
        command.Parameters.AddWithValue("@slice_service_type", slice.SliceServiceType);
        command.Parameters.AddWithValue("@slice_differentiator", slice.SliceDifferentiator);
        command.Parameters.AddWithValue("@bandwidth_mhz", slice.BandwidthMhz);
        command.Parameters.AddWithValue("@gbr_kbps", slice.GbrKbps);
        command.Parameters.AddWithValue("@mbr_kbps", slice.MbrKbps);
        command.Parameters.AddWithValue("@latency_requirement_ms", slice.LatencyRequirementMs);
        command.Parameters.AddWithValue("@reliability", slice.Reliability);
        command.Parameters.AddWithValue("@packet_loss_rate", slice.PacketLossRate);
        
        // PostgreSQL enum parametreleri için explicit tip belirtme
        var priorityParam = command.Parameters.Add("@priority", NpgsqlTypes.NpgsqlDbType.Unknown);
        priorityParam.Value = slice.Priority.ToString();
        priorityParam.DataTypeName = "priority_level";
        
        var isolationParam = command.Parameters.Add("@isolation", NpgsqlTypes.NpgsqlDbType.Unknown);
        isolationParam.Value = slice.Isolation.ToString();
        isolationParam.DataTypeName = "isolation_level";
        
        command.Parameters.AddWithValue("@coverage_areas", slice.CoverageAreas);
        
        var trafficParam = command.Parameters.Add("@traffic_profile", NpgsqlTypes.NpgsqlDbType.Unknown);
        trafficParam.Value = slice.TrafficProfile.ToString();
        trafficParam.DataTypeName = "traffic_profile";
        
        var chargingParam = command.Parameters.Add("@charging_policy", NpgsqlTypes.NpgsqlDbType.Unknown);
        chargingParam.Value = slice.ChargingPolicy.ToString();
        chargingParam.DataTypeName = "charging_policy_type";
        
        var schedulerParam = command.Parameters.Add("@scheduler", NpgsqlTypes.NpgsqlDbType.Unknown);
        schedulerParam.Value = slice.Scheduler.ToString();
        schedulerParam.DataTypeName = "scheduler_algorithm";
        command.Parameters.AddWithValue("@created_at", slice.CreatedAt);
        command.Parameters.AddWithValue("@updated_at", slice.UpdatedAt);
        
        var statusParam = command.Parameters.Add("@status", NpgsqlTypes.NpgsqlDbType.Unknown);
        statusParam.Value = slice.Status.ToString();
        statusParam.DataTypeName = "status_enum";
        
        command.Parameters.AddWithValue("@sla_profile_id", slice.SlaProfileId.HasValue ? slice.SlaProfileId.Value : DBNull.Value);
        command.Parameters.AddWithValue("@user_count", slice.UserCount);
        command.Parameters.AddWithValue("@application_type", slice.ApplicationType ?? (object)DBNull.Value);
    }

    #endregion
} 