using Npgsql;
using SlicingApi.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace SlicingApi.Repositories;

public class ResourceProfileNfCapacityRepository : IResourceProfileNfCapacityRepository
{
    private readonly string _connectionString;
    private readonly ILogger<ResourceProfileNfCapacityRepository> _logger;

    public ResourceProfileNfCapacityRepository(IConfiguration configuration, ILogger<ResourceProfileNfCapacityRepository> logger)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection") 
            ?? throw new ArgumentNullException(nameof(configuration), "Connection string not found");
        _logger = logger;
    }

    public async Task<IEnumerable<ResourceProfileNfCapacity>> GetByResourceProfileIdAsync(Guid resourceProfileId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT resource_profile_id, nf_type, max_instances
            FROM resource_profile_nf_capacities 
            WHERE resource_profile_id = @resource_profile_id
            ORDER BY nf_type";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@resource_profile_id", resourceProfileId);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var nfCapacities = new List<ResourceProfileNfCapacity>();
            
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                var nfCapacity = MapReaderToNfCapacity(reader);
                nfCapacities.Add(nfCapacity);
            }
            
            return nfCapacities;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving NF capacities for resource profile: {ResourceProfileId}", resourceProfileId);
            throw;
        }
    }

    public async Task<ResourceProfileNfCapacity?> GetByResourceProfileIdAndNfTypeAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT resource_profile_id, nf_type, max_instances
            FROM resource_profile_nf_capacities 
            WHERE resource_profile_id = @resource_profile_id AND nf_type = @nf_type";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@resource_profile_id", resourceProfileId);
            command.Parameters.AddWithValue("@nf_type", nfType);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            if (await reader.ReadAsync(cancellationToken))
            {
                return MapReaderToNfCapacity(reader);
            }
            
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", resourceProfileId, nfType);
            throw;
        }
    }

    public async Task CreateAsync(ResourceProfileNfCapacity nfCapacity, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO resource_profile_nf_capacities (
                resource_profile_id, nf_type, max_instances
            ) VALUES (
                @resource_profile_id, @nf_type, @max_instances
            )";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            AddNfCapacityParameters(command, nfCapacity);
            
            await command.ExecuteNonQueryAsync(cancellationToken);
            
            _logger.LogInformation("Created NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                nfCapacity.ResourceProfileId, nfCapacity.NfType);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                nfCapacity.ResourceProfileId, nfCapacity.NfType);
            throw;
        }
    }

    public async Task UpdateAsync(ResourceProfileNfCapacity nfCapacity, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE resource_profile_nf_capacities SET 
                max_instances = @max_instances
            WHERE resource_profile_id = @resource_profile_id AND nf_type = @nf_type";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            AddNfCapacityParameters(command, nfCapacity);
            
            var rowsAffected = await command.ExecuteNonQueryAsync(cancellationToken);
            
            if (rowsAffected > 0)
            {
                _logger.LogInformation("Updated NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                    nfCapacity.ResourceProfileId, nfCapacity.NfType);
            }
            else
            {
                _logger.LogWarning("No NF capacity found to update for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                    nfCapacity.ResourceProfileId, nfCapacity.NfType);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                nfCapacity.ResourceProfileId, nfCapacity.NfType);
            throw;
        }
    }

    public async Task DeleteAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            DELETE FROM resource_profile_nf_capacities 
            WHERE resource_profile_id = @resource_profile_id AND nf_type = @nf_type";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@resource_profile_id", resourceProfileId);
            command.Parameters.AddWithValue("@nf_type", nfType);
            
            var rowsAffected = await command.ExecuteNonQueryAsync(cancellationToken);
            
            if (rowsAffected > 0)
            {
                _logger.LogInformation("Deleted NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                    resourceProfileId, nfType);
            }
            else
            {
                _logger.LogWarning("No NF capacity found to delete for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                    resourceProfileId, nfType);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
            throw;
        }
    }

    public async Task<bool> ExistsAsync(Guid resourceProfileId, string nfType, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT 1 FROM resource_profile_nf_capacities 
            WHERE resource_profile_id = @resource_profile_id AND nf_type = @nf_type";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@resource_profile_id", resourceProfileId);
            command.Parameters.AddWithValue("@nf_type", nfType);
            
            var result = await command.ExecuteScalarAsync(cancellationToken);
            return result != null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking existence of NF capacity for resource profile: {ResourceProfileId}, NF type: {NfType}", 
                resourceProfileId, nfType);
            throw;
        }
    }

    public async Task DeleteAllByResourceProfileIdAsync(Guid resourceProfileId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            DELETE FROM resource_profile_nf_capacities 
            WHERE resource_profile_id = @resource_profile_id";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@resource_profile_id", resourceProfileId);
            
            var rowsAffected = await command.ExecuteNonQueryAsync(cancellationToken);
            
            _logger.LogInformation("Deleted {Count} NF capacities for resource profile: {ResourceProfileId}", 
                rowsAffected, resourceProfileId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting all NF capacities for resource profile: {ResourceProfileId}", resourceProfileId);
            throw;
        }
    }

    private ResourceProfileNfCapacity MapReaderToNfCapacity(NpgsqlDataReader reader)
    {
        return new ResourceProfileNfCapacity
        {
            ResourceProfileId = reader.GetGuid(0),     // resource_profile_id
            NfType = reader.GetString(1),              // nf_type
            MaxInstances = reader.GetInt32(2)          // max_instances
        };
    }

    private void AddNfCapacityParameters(NpgsqlCommand command, ResourceProfileNfCapacity nfCapacity)
    {
        command.Parameters.AddWithValue("@resource_profile_id", nfCapacity.ResourceProfileId);
        command.Parameters.AddWithValue("@nf_type", nfCapacity.NfType);
        command.Parameters.AddWithValue("@max_instances", nfCapacity.MaxInstances);
    }
} 