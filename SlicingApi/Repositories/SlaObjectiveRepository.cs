using Npgsql;
using SlicingApi.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace SlicingApi.Repositories;

public class SlaObjectiveRepository : ISlaObjectiveRepository
{
    private readonly string _connectionString;
    private readonly ILogger<SlaObjectiveRepository> _logger;

    public SlaObjectiveRepository(IConfiguration configuration, ILogger<SlaObjectiveRepository> logger)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection") 
            ?? throw new ArgumentNullException(nameof(configuration), "Connection string not found");
        _logger = logger;
    }

    public async Task<SlaObjective?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT id, sla_profile_id, metric_name, target_value, unit, 
                   measurement_interval, metric_type, status, created_at, updated_at,
                   direction, justification, source_hint, confidence
            FROM sla_objectives 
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
                return new SlaObjective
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
                    UpdatedAt = reader.GetDateTime(9),
                    Direction = reader.IsDBNull(10) ? null : reader.GetString(10),
                    Justification = reader.IsDBNull(11) ? null : reader.GetString(11),
                    SourceHint = reader.IsDBNull(12) ? null : reader.GetString(12),
                    Confidence = reader.IsDBNull(13) ? null : reader.GetString(13)
                };
            }
            
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving SLA objective with id: {Id} from database", id);
            throw;
        }
    }

    public async Task<IEnumerable<SlaObjective>> GetBySlaProfileIdAsync(Guid slaProfileId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT id, sla_profile_id, metric_name, target_value, unit, 
                   measurement_interval, metric_type, status, created_at, updated_at,
                   direction, justification, source_hint, confidence
            FROM sla_objectives 
            WHERE sla_profile_id = @sla_profile_id
            ORDER BY created_at DESC";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@sla_profile_id", slaProfileId);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var objectives = new List<SlaObjective>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                objectives.Add(new SlaObjective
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
                    UpdatedAt = reader.GetDateTime(9),
                    Direction = reader.IsDBNull(10) ? null : reader.GetString(10),
                    Justification = reader.IsDBNull(11) ? null : reader.GetString(11),
                    SourceHint = reader.IsDBNull(12) ? null : reader.GetString(12),
                    Confidence = reader.IsDBNull(13) ? null : reader.GetString(13)
                });
            }
            
            return objectives;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving SLA objectives for profile: {ProfileId} from database", slaProfileId);
            throw;
        }
    }

    public async Task<IEnumerable<SlaObjective>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT id, sla_profile_id, metric_name, target_value, unit, 
                   measurement_interval, metric_type, status, created_at, updated_at,
                   direction, justification, source_hint, confidence
            FROM sla_objectives 
            ORDER BY created_at DESC";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var objectives = new List<SlaObjective>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                objectives.Add(new SlaObjective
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
                    UpdatedAt = reader.GetDateTime(9),
                    Direction = reader.IsDBNull(10) ? null : reader.GetString(10),
                    Justification = reader.IsDBNull(11) ? null : reader.GetString(11),
                    SourceHint = reader.IsDBNull(12) ? null : reader.GetString(12),
                    Confidence = reader.IsDBNull(13) ? null : reader.GetString(13)
                });
            }
            
            return objectives;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all SLA objectives from database");
            throw;
        }
    }

    public async Task CreateAsync(SlaObjective slaObjective, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO sla_objectives (
                id, sla_profile_id, metric_name, target_value, unit, 
                measurement_interval, metric_type, status, created_at, updated_at,
                direction, justification, source_hint, confidence
            ) VALUES (
                @id, @sla_profile_id, @metric_name, @target_value, @unit, 
                @measurement_interval, @metric_type, @status, @created_at, @updated_at,
                @direction, @justification, @source_hint, @confidence
            )";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            AddSlaObjectiveParameters(command, slaObjective);
            
            await command.ExecuteNonQueryAsync(cancellationToken);
            
            _logger.LogInformation("Created SLA objective with id: {Id} for profile: {ProfileId} in database", 
                slaObjective.Id, slaObjective.SlaProfileId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating SLA objective for profile: {ProfileId} in database", slaObjective.SlaProfileId);
            throw;
        }
    }

    public async Task UpdateAsync(SlaObjective slaObjective, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE sla_objectives SET 
                metric_name = @metric_name, target_value = @target_value, 
                unit = @unit, measurement_interval = @measurement_interval, 
                metric_type = @metric_type, status = @status, updated_at = @updated_at,
                direction = @direction, justification = @justification, 
                source_hint = @source_hint, confidence = @confidence
            WHERE id = @id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            AddSlaObjectiveParameters(command, slaObjective);
            
            var rowsAffected = await command.ExecuteNonQueryAsync(cancellationToken);
            
            if (rowsAffected > 0)
            {
                _logger.LogInformation("Updated SLA objective with id: {Id} in database", slaObjective.Id);
            }
            else
            {
                _logger.LogWarning("No SLA objective found with id: {Id} to update", slaObjective.Id);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating SLA objective with id: {Id} in database", slaObjective.Id);
            throw;
        }
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = "DELETE FROM sla_objectives WHERE id = @id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@id", id);
            
            var rowsAffected = await command.ExecuteNonQueryAsync(cancellationToken);
            
            if (rowsAffected > 0)
            {
                _logger.LogInformation("Deleted SLA objective with id: {Id} from database", id);
            }
            else
            {
                _logger.LogWarning("No SLA objective found with id: {Id} to delete", id);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting SLA objective with id: {Id} from database", id);
            throw;
        }
    }

    public async Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = "SELECT 1 FROM sla_objectives WHERE id = @id";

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
            _logger.LogError(ex, "Error checking existence of SLA objective with id: {Id} in database", id);
            throw;
        }
    }

    public async Task<bool> SlaProfileExistsAsync(Guid slaProfileId, CancellationToken cancellationToken = default)
    {
        const string sql = "SELECT 1 FROM sla_profiles WHERE id = @profile_id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@profile_id", slaProfileId);
            
            var result = await command.ExecuteScalarAsync(cancellationToken);
            return result != null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking existence of SLA Profile for id: {ProfileId} in database", slaProfileId);
            throw;
        }
    }

    #region Private Helper Methods

    private void AddSlaObjectiveParameters(NpgsqlCommand command, SlaObjective objective)
    {
        command.Parameters.AddWithValue("@id", objective.Id);
        command.Parameters.AddWithValue("@sla_profile_id", objective.SlaProfileId);
        command.Parameters.AddWithValue("@metric_name", objective.MetricName);
        command.Parameters.AddWithValue("@target_value", objective.TargetValue);
        command.Parameters.AddWithValue("@unit", objective.Unit);
        command.Parameters.AddWithValue("@measurement_interval", objective.MeasurementInterval);
        
        // Use NpgsqlDbType.Unknown for enum types to let PostgreSQL handle the conversion
        var metricTypeParam = command.Parameters.Add("@metric_type", NpgsqlTypes.NpgsqlDbType.Unknown);
        metricTypeParam.Value = objective.MetricType.ToString();
        metricTypeParam.DataTypeName = "metric_type_enum";
        
        var statusParam = command.Parameters.Add("@status", NpgsqlTypes.NpgsqlDbType.Unknown);
        statusParam.Value = objective.Status.ToString();
        statusParam.DataTypeName = "objective_status_enum";
        
        command.Parameters.AddWithValue("@created_at", objective.CreatedAt);
        command.Parameters.AddWithValue("@updated_at", objective.UpdatedAt);
        
        // AI/LLM Inference fields
        command.Parameters.AddWithValue("@direction", (object?)objective.Direction ?? DBNull.Value);
        command.Parameters.AddWithValue("@justification", (object?)objective.Justification ?? DBNull.Value);
        command.Parameters.AddWithValue("@source_hint", (object?)objective.SourceHint ?? DBNull.Value);
        command.Parameters.AddWithValue("@confidence", (object?)objective.Confidence ?? DBNull.Value);
    }

    #endregion
} 