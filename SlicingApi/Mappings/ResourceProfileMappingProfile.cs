using AutoMapper;
using SlicingApi.Models;
using SlicingApi.Models.DTOs;

namespace SlicingApi.Mappings;

public class ResourceProfileMappingProfile : Profile
{
    public ResourceProfileMappingProfile()
    {
        // Entity to DTO
        CreateMap<ResourceProfile, ResourceProfileDto>()
            .ForMember(dest => dest.NfCapacities, opt => opt.MapFrom(src => src.NfCapacities));

        // Create DTO to Entity
        CreateMap<CreateResourceProfileDto, ResourceProfile>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.MapFrom(src => DateTime.UtcNow))
            .ForMember(dest => dest.NfCapacities, opt => opt.Ignore()); // Handle manually in service

        // Update DTO to Entity
        CreateMap<UpdateResourceProfileDto, ResourceProfile>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.NfCapacities, opt => opt.Ignore()) // Handle manually in service
            .ForAllMembers(opts => opts.Condition((src, dest, srcMember) => srcMember != null));

        // NF Capacity mappings
        CreateMap<ResourceProfileNfCapacity, ResourceProfileNfCapacityDto>();
        CreateMap<CreateResourceProfileNfCapacityDto, ResourceProfileNfCapacity>()
            .ForMember(dest => dest.ResourceProfileId, opt => opt.Ignore())
            .ForMember(dest => dest.ResourceProfile, opt => opt.Ignore());
    }
} 