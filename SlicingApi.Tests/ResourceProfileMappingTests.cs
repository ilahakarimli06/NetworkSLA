using Xunit;
using AutoMapper;
using SlicingApi.Models;
using SlicingApi.Models.DTOs;
using SlicingApi.Models.Enums;
using SlicingApi.Mappings;

namespace SlicingApi.Tests;

public class ResourceProfileMappingTests
{
    private readonly IMapper _mapper;

    public ResourceProfileMappingTests()
    {
        var config = new MapperConfiguration(cfg =>
        {
            cfg.AddProfile<ResourceProfileMappingProfile>();
        });
        
        _mapper = config.CreateMapper();
    }

    [Fact]
    public void ResourceProfile_To_ResourceProfileDto_Mapping_Should_Work()
    {
        // Arrange
        var resourceProfile = new ResourceProfile
        {
            Id = Guid.NewGuid(),
            Name = "Test Profile",
            TotalBandwidthMhz = 100.5m,
            MaxRanChannels = 10,
            CreatedAt = DateTime.UtcNow,
            Status = Status.Active,
            NfCapacities = new List<ResourceProfileNfCapacity>
            {
                new ResourceProfileNfCapacity
                {
                    ResourceProfileId = Guid.NewGuid(),
                    NfType = "AMF",
                    MaxInstances = 5
                }
            }
        };

        // Act
        var result = _mapper.Map<ResourceProfileDto>(resourceProfile);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(resourceProfile.Id.ToString(), result.Id);
        Assert.Equal(resourceProfile.Name, result.Name);
        Assert.Equal(resourceProfile.TotalBandwidthMhz, result.TotalBandwidthMhz);
        Assert.Equal(resourceProfile.MaxRanChannels, result.MaxRanChannels);
        Assert.Equal(resourceProfile.CreatedAt.ToString("O"), result.CreatedAt);
        Assert.Equal(resourceProfile.Status.ToString(), result.Status);
        Assert.NotNull(result.NfCapacities);
        Assert.Single(result.NfCapacities);
        Assert.Equal("AMF", result.NfCapacities[0].NfType);
        Assert.Equal(5, result.NfCapacities[0].MaxInstances);
    }

    [Fact]
    public void CreateResourceProfileDto_To_ResourceProfile_Mapping_Should_Work()
    {
        // Arrange
        var createDto = new CreateResourceProfileDto
        {
            Name = "Test Create Profile",
            TotalBandwidthMhz = 200.75m,
            MaxRanChannels = 20,
            Status = Status.Draft,
            NfCapacities = new List<CreateResourceProfileNfCapacityDto>
            {
                new CreateResourceProfileNfCapacityDto
                {
                    NfType = "SMF",
                    MaxInstances = 3
                }
            }
        };

        // Act
        var result = _mapper.Map<ResourceProfile>(createDto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(createDto.Name, result.Name);
        Assert.Equal(createDto.TotalBandwidthMhz, result.TotalBandwidthMhz);
        Assert.Equal(createDto.MaxRanChannels, result.MaxRanChannels);
        Assert.Equal(createDto.Status, result.Status);
        // Id and CreatedAt should be ignored in mapping (handled in service)
        Assert.Equal(Guid.Empty, result.Id);
        Assert.Equal(default(DateTime), result.CreatedAt);
    }
} 