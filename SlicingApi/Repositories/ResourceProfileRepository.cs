using Npgsql;
using SlicingApi.Models;
using SlicingApi.Models.Enums;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace SlicingApi.Repositories;

public class ResourceProfileRepository : IResourceProfileRepository
{
    private readonly string _connectionString;
    private readonly ILogger<ResourceProfileRepository> _logger;

    public ResourceProfileRepository(IConfiguration configuration, ILogger<ResourceProfileRepository> logger)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection") 
            ?? throw new ArgumentNullException(nameof(configuration), "Connection string not found");
        _logger = logger;
    }

    public async Task<IEnumerable<ResourceProfile>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        _logger.LogDebug("ResourceProfileRepository.GetAllAsync - Entering method");
        
        const string sql = @"
            SELECT 
                rp.id, rp.name, rp.total_bandwidth_mhz, rp.max_ran_channels, rp.created_at, rp.status,
                rpnc.nf_type, rpnc.max_instances
            FROM resource_profiles rp
            LEFT JOIN resource_profile_nf_capacities rpnc ON rp.id = rpnc.resource_profile_id
            ORDER BY rp.created_at DESC, rpnc.nf_type";

        try
        {
            _logger.LogDebug("ResourceProfileRepository.GetAllAsync - Opening database connection");
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            _logger.LogDebug("ResourceProfileRepository.GetAllAsync - Executing SQL query");
            await using var command = new NpgsqlCommand(sql, connection);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            var profilesDict = new Dictionary<Guid, ResourceProfile>();
            var rowCount = 0;
            
            _logger.LogDebug("ResourceProfileRepository.GetAllAsync - Reading results");
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                rowCount++;
                
                var profileId = reader.GetGuid(0);
                
                if (!profilesDict.TryGetValue(profileId, out var profile))
                {
                    _logger.LogDebug("ResourceProfileRepository.GetAllAsync - Creating new profile for ID {ProfileId}", profileId);
                    profile = new ResourceProfile
                    {
                        Id = profileId,
                        Name = reader.GetString(1),
                        TotalBandwidthMhz = reader.GetDecimal(2),
                        MaxRanChannels = reader.GetInt32(3),
                        CreatedAt = reader.GetDateTime(4),
                        Status = (Status)reader.GetInt32(5),
                        NfCapacities = new List<ResourceProfileNfCapacity>()
                    };
                    profilesDict[profileId] = profile;
                }
                
                // Add NF capacity if exists
                if (!reader.IsDBNull(6)) // nf_type
                {
                    var nfCapacity = new ResourceProfileNfCapacity
                    {
                        ResourceProfileId = profileId,
                        NfType = reader.GetString(6),
                        MaxInstances = reader.GetInt32(7),
                        ResourceProfile = profile
                    };
                    profile.NfCapacities.Add(nfCapacity);
                    _logger.LogDebug("ResourceProfileRepository.GetAllAsync - Added NF capacity {NfType} to profile {ProfileId}", nfCapacity.NfType, profileId);
                }
            }
            
            _logger.LogDebug("ResourceProfileRepository.GetAllAsync - Completed. Read {RowCount} rows, created {ProfileCount} profiles", rowCount, profilesDict.Count);
            return profilesDict.Values.ToList();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ResourceProfileRepository.GetAllAsync - Error occurred");
            _logger.LogError(ex, "Error retrieving all resource profiles from database");
            throw;
        }
    }

    public async Task<ResourceProfile?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT 
                rp.id, rp.name, rp.total_bandwidth_mhz, rp.max_ran_channels, rp.created_at, rp.status,
                rpnc.nf_type, rpnc.max_instances
            FROM resource_profiles rp
            LEFT JOIN resource_profile_nf_capacities rpnc ON rp.id = rpnc.resource_profile_id
            WHERE rp.id = @id
            ORDER BY rpnc.nf_type";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@id", id);
            
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            
            ResourceProfile? profile = null;
            
            while (await reader.ReadAsync(cancellationToken))
            {
                cancellationToken.ThrowIfCancellationRequested();
                if (profile == null)
                {
                    profile = new ResourceProfile
                    {
                        Id = reader.GetGuid(0),
                        Name = reader.GetString(1),
                        TotalBandwidthMhz = reader.GetDecimal(2),
                        MaxRanChannels = reader.GetInt32(3),
                        CreatedAt = reader.GetDateTime(4),
                        Status = (Status)reader.GetInt32(5),
                        NfCapacities = new List<ResourceProfileNfCapacity>()
                    };
                }
                
                // Add NF capacity if exists
                if (!reader.IsDBNull(6)) // nf_type
                {
                    var nfCapacity = new ResourceProfileNfCapacity
                    {
                        ResourceProfileId = profile.Id,
                        NfType = reader.GetString(6),
                        MaxInstances = reader.GetInt32(7),
                        ResourceProfile = profile
                    };
                    profile.NfCapacities.Add(nfCapacity);
                }
            }
            
            return profile;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving resource profile with id: {Id} from database", id);
            throw;
        }
    }

    public async Task CreateAsync(ResourceProfile profile, CancellationToken cancellationToken = default)
    {
        const string profileSql = @"
            INSERT INTO resource_profiles (
                id, name, total_bandwidth_mhz, max_ran_channels, created_at, status
            ) VALUES (
                @id, @name, @total_bandwidth_mhz, @max_ran_channels, @created_at, @status
            )";

        const string nfCapacitySql = @"
            INSERT INTO resource_profile_nf_capacities (
                resource_profile_id, nf_type, max_instances
            ) VALUES (
                @resource_profile_id, @nf_type, @max_instances
            )";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            
            try
            {
                // Insert profile
                await using var profileCommand = new NpgsqlCommand(profileSql, connection, transaction);
                AddProfileParameters(profileCommand, profile);
                await profileCommand.ExecuteNonQueryAsync(cancellationToken);
                
                // Insert NF capacities
                foreach (var nfCapacity in profile.NfCapacities)
                {
                    await using var nfCommand = new NpgsqlCommand(nfCapacitySql, connection, transaction);
                    nfCommand.Parameters.AddWithValue("@resource_profile_id", profile.Id);
                    nfCommand.Parameters.AddWithValue("@nf_type", nfCapacity.NfType);
                    nfCommand.Parameters.AddWithValue("@max_instances", nfCapacity.MaxInstances);
                    await nfCommand.ExecuteNonQueryAsync(cancellationToken);
                }
                
                await transaction.CommitAsync(cancellationToken);
                _logger.LogInformation("Created resource profile with id: {Id} in database", profile.Id);
            }
            catch
            {
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating resource profile in database");
            throw;
        }
    }

    public async Task UpdateAsync(ResourceProfile profile, CancellationToken cancellationToken = default)
    {
        const string profileSql = @"
            UPDATE resource_profiles SET 
                name = @name, 
                total_bandwidth_mhz = @total_bandwidth_mhz, 
                max_ran_channels = @max_ran_channels,
                status = @status
            WHERE id = @id";

        const string deleteNfCapacitiesSql = @"
            DELETE FROM resource_profile_nf_capacities 
            WHERE resource_profile_id = @resource_profile_id";

        const string insertNfCapacitySql = @"
            INSERT INTO resource_profile_nf_capacities (
                resource_profile_id, nf_type, max_instances
            ) VALUES (
                @resource_profile_id, @nf_type, @max_instances
            )";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            
            try
            {
                // Update profile
                await using var profileCommand = new NpgsqlCommand(profileSql, connection, transaction);
                AddProfileParameters(profileCommand, profile);
                var rowsAffected = await profileCommand.ExecuteNonQueryAsync(cancellationToken);
                
                if (rowsAffected == 0)
                {
                    _logger.LogWarning("No resource profile found with id: {Id} to update", profile.Id);
                    await transaction.RollbackAsync(cancellationToken);
                    return;
                }
                
                // Delete existing NF capacities
                await using var deleteCommand = new NpgsqlCommand(deleteNfCapacitiesSql, connection, transaction);
                deleteCommand.Parameters.AddWithValue("@resource_profile_id", profile.Id);
                await deleteCommand.ExecuteNonQueryAsync(cancellationToken);
                
                // Insert new NF capacities
                foreach (var nfCapacity in profile.NfCapacities)
                {
                    await using var insertCommand = new NpgsqlCommand(insertNfCapacitySql, connection, transaction);
                    insertCommand.Parameters.AddWithValue("@resource_profile_id", profile.Id);
                    insertCommand.Parameters.AddWithValue("@nf_type", nfCapacity.NfType);
                    insertCommand.Parameters.AddWithValue("@max_instances", nfCapacity.MaxInstances);
                    await insertCommand.ExecuteNonQueryAsync(cancellationToken);
                }
                
                await transaction.CommitAsync(cancellationToken);
                _logger.LogInformation("Updated resource profile with id: {Id} in database", profile.Id);
            }
            catch
            {
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating resource profile with id: {Id} in database", profile.Id);
            throw;
        }
    }

    public async Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        const string sql = "SELECT 1 FROM resource_profiles WHERE id = @id";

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
            _logger.LogError(ex, "Error checking existence of resource profile with id: {Id} in database", id);
            throw;
        }
    }

    public async Task<bool> ExistsByNameAsync(string name, CancellationToken cancellationToken = default)
    {
        const string sql = "SELECT 1 FROM resource_profiles WHERE LOWER(name) = LOWER(@name)";

        try
        {
            await using var connection = new NpgsqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            
            await using var command = new NpgsqlCommand(sql, connection);
            command.Parameters.AddWithValue("@name", name);
            
            var result = await command.ExecuteScalarAsync(cancellationToken);
            return result != null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking if resource profile exists with name: {Name}", name);
            throw;
        }
    }

    private void AddProfileParameters(NpgsqlCommand command, ResourceProfile profile)
    {
        command.Parameters.AddWithValue("@id", profile.Id);
        command.Parameters.AddWithValue("@name", profile.Name);
        command.Parameters.AddWithValue("@total_bandwidth_mhz", profile.TotalBandwidthMhz);
        command.Parameters.AddWithValue("@max_ran_channels", profile.MaxRanChannels);
        command.Parameters.AddWithValue("@created_at", profile.CreatedAt);
        
        // PostgreSQL enum parameter için integer olarak gönder
        command.Parameters.AddWithValue("@status", (int)profile.Status);
    }
} 