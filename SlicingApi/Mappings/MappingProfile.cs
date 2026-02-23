using AutoMapper;
using SlicingApi.Models;
using SlicingApi.Models.DTOs;

namespace SlicingApi.Mappings;

public class MappingProfile : Profile
{
    public MappingProfile()
    {
        // NetworkSlice mappings
        CreateMap<NetworkSlice, NetworkSliceDto>()
            .ForMember(dest => dest.UserCount, opt => opt.MapFrom(src => src.UserCount))
            .ForMember(dest => dest.ApplicationType, opt => opt.MapFrom(src => src.ApplicationType))
            .ReverseMap()
            .ForMember(dest => dest.SlaProfile, opt => opt.Ignore());

        CreateMap<CreateNetworkSliceDto, NetworkSlice>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.UpdatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.SlaProfile, opt => opt.Ignore())
            .ForMember(dest => dest.UserCount, opt => opt.MapFrom(src => src.UserCount))
            .ForMember(dest => dest.ApplicationType, opt => opt.MapFrom(src => src.ApplicationType));

        CreateMap<UpdateNetworkSliceDto, NetworkSlice>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.UpdatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.SlaProfile, opt => opt.Ignore())
            .ForAllMembers(opts => opts.Condition((src, dest, srcMember) => srcMember != null));

        // SlaProfile mappings - no NetworkSlice relationship anymore
        CreateMap<SlaProfile, SlaProfileDto>()
            .ReverseMap()
            .ForMember(dest => dest.NetworkSlices, opt => opt.Ignore());

        CreateMap<CreateSlaProfileDto, SlaProfile>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.UpdatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.NetworkSlices, opt => opt.Ignore())
            .ForMember(dest => dest.Objectives, opt => opt.Ignore());

        CreateMap<UpdateSlaProfileDto, SlaProfile>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.UpdatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.NetworkSlices, opt => opt.Ignore())
            .ForMember(dest => dest.Objectives, opt => opt.Ignore())
            .ForAllMembers(opts => opts.Condition((src, dest, srcMember) => srcMember != null));

        // SlaObjective mappings
        CreateMap<SlaObjective, SlaObjectiveDto>()
            .ForMember(d => d.Direction, o => o.MapFrom(s => s.Direction))
            .ForMember(d => d.Justification, o => o.MapFrom(s => s.Justification))
            .ForMember(d => d.SourceHint, o => o.MapFrom(s => s.SourceHint))
            .ForMember(d => d.Confidence, o => o.MapFrom(s => s.Confidence))
            .ReverseMap();

        CreateMap<CreateSlaObjectiveDto, SlaObjective>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.SlaProfileId, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.UpdatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.SlaProfile, opt => opt.Ignore())
            .ForMember(dest => dest.Status, opt => opt.MapFrom(src => src.Status ?? SlicingApi.Models.Enums.ObjectiveStatus.ACTIVE))
            .ForMember(e => e.Direction, o => o.MapFrom(d => d.Direction))
            .ForMember(e => e.Justification, o => o.MapFrom(d => d.Justification))
            .ForMember(e => e.SourceHint, o => o.MapFrom(d => d.SourceHint))
            .ForMember(e => e.Confidence, o => o.MapFrom(d => d.Confidence));

        CreateMap<UpdateSlaObjectiveDto, SlaObjective>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.SlaProfileId, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.UpdatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.SlaProfile, opt => opt.Ignore())
            .ForMember(e => e.Direction, o => o.MapFrom(d => d.Direction))
            .ForMember(e => e.Justification, o => o.MapFrom(d => d.Justification))
            .ForMember(e => e.SourceHint, o => o.MapFrom(d => d.SourceHint))
            .ForMember(e => e.Confidence, o => o.MapFrom(d => d.Confidence))
            .ForAllMembers(opts => opts.Condition((src, dest, srcMember) => srcMember != null));

        // ResourceProfile mappings
        CreateMap<ResourceProfile, ResourceProfileDto>()
            .ReverseMap()
            .ForMember(dest => dest.Slices, opt => opt.Ignore())
            .ForMember(dest => dest.NfCapacities, opt => opt.Ignore());

        CreateMap<CreateResourceProfileDto, ResourceProfile>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.Slices, opt => opt.Ignore())
            .ForMember(dest => dest.NfCapacities, opt => opt.Ignore());

        CreateMap<UpdateResourceProfileDto, ResourceProfile>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.Slices, opt => opt.Ignore())
            .ForMember(dest => dest.NfCapacities, opt => opt.Ignore())
            .ForAllMembers(opts => opts.Condition((src, dest, srcMember) => srcMember != null));

        // ResourceProfileNfCapacity mappings
        CreateMap<ResourceProfileNfCapacity, ResourceProfileNfCapacityDto>()
            .ReverseMap();

        CreateMap<CreateResourceProfileNfCapacityDto, ResourceProfileNfCapacity>()
            .ForMember(dest => dest.ResourceProfileId, opt => opt.Ignore())
            .ForMember(dest => dest.ResourceProfile, opt => opt.Ignore());
    }
} 