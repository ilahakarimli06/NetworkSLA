using Microsoft.EntityFrameworkCore;
using SlicingApi.Repositories;
using SlicingApi.Services;
using AutoMapper;
using SlicingApi.Mappings;
using SlicingApi.Models.Options;
using SlicingApi.Converters;
using System.Text.Json;
using System.Text.Json.Serialization;
using Npgsql;
using SlicingApi.Models.Enums;
using Microsoft.Extensions.Logging;
using SlicingApi.Services;

/// <summary>
/// Network Slicing API - Main application entry point and configuration
/// 
/// This API provides comprehensive network slice management capabilities including:
/// - Network slice CRUD operations with hybrid creation modes
/// - Resource profile management with NF capacity planning
/// - SLA profile management with objective tracking
/// - Automatic QoS parameter estimation based on application types
/// - Rule-based NF instance selection for optimal resource allocation
/// - Status management with business rule validation
/// 
/// The application follows Clean Architecture principles with clear separation
/// between controllers, services, repositories, and models.
/// </summary>
var builder = WebApplication.CreateBuilder(args);

// PostgreSQL enum mapping configuration for database compatibility
// Maps C# enums to PostgreSQL enum types for proper data persistence
// Note: GlobalTypeMapper is deprecated, but still functional for enum mapping
// In future versions, consider using DataSource configuration
NpgsqlConnection.GlobalTypeMapper.MapEnum<PriorityLevel>("priority_level");
NpgsqlConnection.GlobalTypeMapper.MapEnum<IsolationLevel>("isolation_level");
NpgsqlConnection.GlobalTypeMapper.MapEnum<TrafficProfile>("traffic_profile");
NpgsqlConnection.GlobalTypeMapper.MapEnum<ChargingPolicyType>("charging_policy_type");
NpgsqlConnection.GlobalTypeMapper.MapEnum<SchedulerAlgorithm>("scheduler_algorithm");
NpgsqlConnection.GlobalTypeMapper.MapEnum<Status>("status_enum");
NpgsqlConnection.GlobalTypeMapper.MapEnum<SLAProfileCategory>("sla_profile_category");
NpgsqlConnection.GlobalTypeMapper.MapEnum<SlaProfileStatus>("sla_profile_status");

// Enable unmapped types for better enum support and flexibility
NpgsqlConnection.GlobalTypeMapper.EnableUnmappedTypes();

// Configure controllers with JSON serialization options
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // Use camelCase for JSON property names (JavaScript convention)
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        
        // Add custom TimeSpan converter for proper serialization
        options.JsonSerializerOptions.Converters.Add(new TimeSpanConverter());
        
        // Serialize enums as strings using EnumMember attributes for better API documentation
        options.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
    });

// Configure CORS policy for cross-origin requests
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        if (builder.Environment.IsDevelopment())
        {
            // Allow all origins in development for easier frontend development
            policy.AllowAnyOrigin()
                  .AllowAnyHeader()
                  .AllowAnyMethod();
        }
        else
        {
            // Restrict origins in production for security
            policy.WithOrigins(
                "http://localhost:3000",
                "http://localhost:5173",
                "https://your-production-domain.com"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
        }
    });
});

// Configure OpenAPI documentation (.NET 9 built-in)
builder.Services.AddOpenApi();

// Configure HTTPS redirection for production environments
if (!builder.Environment.IsDevelopment())
{
    builder.Services.AddHttpsRedirection(options =>
    {
        options.RedirectStatusCode = StatusCodes.Status307TemporaryRedirect;
        options.HttpsPort = builder.Configuration.GetValue<int?>("HttpsRedirection:HttpsPort") ?? 443;
    });
}

// Add health checks for monitoring and load balancer integration
builder.Services.AddHealthChecks();

// Configure AutoMapper for object mapping between entities and DTOs
builder.Services.AddAutoMapper(typeof(MappingProfile), typeof(ResourceProfileMappingProfile));

// Configure strongly-typed configuration options
builder.Services.Configure<ChargingPolicyRulesOptions>(
    builder.Configuration.GetSection(ChargingPolicyRulesOptions.SectionName));
builder.Services.Configure<PythonServiceOptions>(
    builder.Configuration.GetSection(PythonServiceOptions.SectionName));

// Validate ChargingPolicyRules configuration at startup to fail fast if misconfigured
builder.Services.AddSingleton(provider =>
{
    var options = builder.Configuration
        .GetSection(ChargingPolicyRulesOptions.SectionName)
        .Get<ChargingPolicyRulesOptions>() ?? new ChargingPolicyRulesOptions();
    
    var validationErrors = options.Validate().ToList();
    if (validationErrors.Any())
    {
        throw new InvalidOperationException(
            $"Invalid ChargingPolicyRules configuration: {string.Join("; ", validationErrors)}");
    }
    
    return options;
});

// Register repositories with scoped lifetime (per HTTP request)
builder.Services.AddScoped<INetworkSliceRepository, NetworkSliceRepository>();
builder.Services.AddScoped<ISlaProfileRepository, SlaProfileRepository>();
builder.Services.AddScoped<ISlaObjectiveRepository, SlaObjectiveRepository>();
builder.Services.AddScoped<IResourceProfileRepository, ResourceProfileRepository>();
builder.Services.AddScoped<IResourceProfileNfCapacityRepository, ResourceProfileNfCapacityRepository>();

// Register core business services with scoped lifetime
builder.Services.AddScoped<INetworkSliceService, NetworkSliceService>();
builder.Services.AddScoped<ISlaProfileService, SlaProfileService>();
builder.Services.AddScoped<ISlaObjectiveService, SlaObjectiveService>();
builder.Services.AddScoped<IResourceProfileService, ResourceProfileService>();
builder.Services.AddScoped<IResourceProfileNfCapacityService, ResourceProfileNfCapacityService>();

// Register resolver services for business logic
builder.Services.AddSingleton<ITrafficProfileResolver, TrafficProfileResolver>(); // Singleton - no dependencies, pure logic
builder.Services.AddScoped<IChargingPolicyAssigner, ChargingPolicyAssigner>(); // Scoped - depends on repositories

// Register cities service for coverage area management
builder.Services.AddSingleton<ICitiesService, CitiesService>(); // Singleton - no dependencies, pure logic

// Register QoS calculator with JSON configuration
builder.Services.AddSingleton<IQosCalculator>(provider =>
{
    var logger = provider.GetRequiredService<ILogger<QosCalculator>>();
    var jsonPath = Path.Combine(builder.Environment.WebRootPath, "config", "qos_profiles.json");
    return new QosCalculator(jsonPath, logger);
});

// Register guesser services for automatic parameter estimation
builder.Services.AddSingleton<ISliceServiceTypeGuesser, SliceServiceTypeGuesser>();
builder.Services.AddSingleton<IApplicationTypeGuesser, ApplicationTypeGuesser>();

// Register user count guesser with JSON configuration
builder.Services.AddSingleton<IUserCountGuesser>(provider =>
{
    var logger = provider.GetRequiredService<ILogger<UserCountGuesser>>();
    var jsonPath = Path.Combine(builder.Environment.WebRootPath, "config", "application_user_counts.json");
    return new UserCountGuesser(jsonPath, logger);
});

// Register NF instance configuration loader with JSON configuration
builder.Services.AddSingleton<INfInstanceConfigLoader>(provider =>
{
    var logger = provider.GetRequiredService<ILogger<NfInstanceConfigLoader>>();
    var jsonPath = Path.Combine(builder.Environment.WebRootPath, "config", "slice_nf_config.json");
    return new NfInstanceConfigLoader(jsonPath, logger);
});

// Register NF instance selector for rule-based NF allocation
builder.Services.AddSingleton<INfInstanceSelector, NfInstanceSelector>();

// Register application performance guesser with JSON configuration and dependencies
builder.Services.AddSingleton<IApplicationPerformanceGuesser>(provider =>
{
    var logger = provider.GetRequiredService<ILogger<ApplicationPerformanceGuesser>>();
    var nfInstanceSelector = provider.GetRequiredService<INfInstanceSelector>();
    var jsonPath = Path.Combine(builder.Environment.WebRootPath, "config", "application_performance_profiles.json");
    return new ApplicationPerformanceGuesser(jsonPath, logger, nfInstanceSelector);
});

// Register slice defaults handler for automatic parameter setting
builder.Services.AddScoped<ISliceDefaultsHandler, SliceDefaultsHandler>();

// Register utility services for slice management
builder.Services.AddSingleton<ISliceDifferentiatorGenerator, SliceDifferentiatorGenerator>(); // Singleton - no dependencies, pure logic
builder.Services.AddSingleton<IIsolationLevelGuesser, IsolationLevelGuesser>(); // Singleton - no dependencies, pure logic
builder.Services.AddTransient<ISchedulerGuesser, SchedulerGuesser>(); // Transient - lightweight, stateless

// Register SlicingValidator for business rule validation
builder.Services.AddSingleton<SlicingValidator>(); // Singleton - no dependencies, pure logic

// Register profile matching service for SLA profile recommendations
builder.Services.AddScoped<IProfileMatchingService, ProfileMatchingService>();

// Register requirements generation service for AI/LLM integration with timeout configuration
builder.Services.AddHttpClient<RequirementsGenerationService>(client =>
{
    client.Timeout = TimeSpan.FromMinutes(15); // 15 minute timeout for LLM inference
})
.ConfigurePrimaryHttpMessageHandler(() =>
{
    return new SocketsHttpHandler
    {
        PooledConnectionLifetime = TimeSpan.FromMinutes(15)
    };
});
builder.Services.AddScoped<IRequirementsGenerationService, RequirementsGenerationService>();

// Configure Kestrel server limits for long-running LLM operations
builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.KeepAliveTimeout = TimeSpan.FromMinutes(15);
    options.Limits.RequestHeadersTimeout = TimeSpan.FromMinutes(15);
});

// Build the application
var app = builder.Build();

// Configure the HTTP request pipeline based on environment
if (app.Environment.IsDevelopment())
{
    // Enable detailed error pages and API documentation in development
    app.UseDeveloperExceptionPage();
    app.MapOpenApi();
}
else
{
    // Use generic error handler and HTTPS redirection in production
    app.UseExceptionHandler("/error");
    app.UseHttpsRedirection();
}

// Configure middleware pipeline
// Use CORS (must be before other middleware that might generate responses)
app.UseCors();

// Add health check endpoint for monitoring and load balancer health checks
app.MapHealthChecks("/health");

// Map API controllers for routing
app.MapControllers();

// Application startup complete
// Note: Repository test completed - issue was status column type mismatch (integer vs string)
// Fixed by reading status as GetInt32() instead of GetString()

// Start the application
app.Run();
