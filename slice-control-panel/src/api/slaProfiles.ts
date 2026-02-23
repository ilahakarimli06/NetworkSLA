import { api } from './index'
import type {
  SlaProfileDto,
  CreateSlaProfileDto,
  UpdateSlaProfileDto,
  SlaObjectiveDto,
  CreateSlaObjectiveDto,
  UpdateSlaObjectiveDto,
  AddObjectiveToProfileRequest,
  NetworkSliceDto,
  SlaProfileStatus,
  ApiRequestConfig
} from '@/types/api'

export const slaProfilesApi = {
  /**
   * Get all SLA profiles
   */
  getAll: async (config?: ApiRequestConfig): Promise<SlaProfileDto[]> => {
    return api.get<SlaProfileDto[]>('/SlaProfiles', config)
  },

  /**
   * Get a specific SLA profile by ID
   */
  getById: async (id: string, config?: ApiRequestConfig): Promise<SlaProfileDto> => {
    return api.get<SlaProfileDto>(`/SlaProfiles/${id}`, config)
  },

  /**
   * Get SLA profiles by status
   */
  getByStatus: async (status: SlaProfileStatus, config?: ApiRequestConfig): Promise<SlaProfileDto[]> => {
    return api.get<SlaProfileDto[]>(`/SlaProfiles/status/${status}`, config)
  },

  /**
   * Get network slices that use a specific SLA profile
   */
  getSlicesByProfileId: async (profileId: string, config?: ApiRequestConfig): Promise<NetworkSliceDto[]> => {
    return api.get<NetworkSliceDto[]>(`/SlaProfiles/${profileId}/slices`, config)
  },

  /**
   * Create a new SLA profile
   */
  create: async (data: CreateSlaProfileDto, config?: ApiRequestConfig): Promise<SlaProfileDto> => {
    return api.post<SlaProfileDto>('/SlaProfiles', data, config)
  },

  /**
   * Update an existing SLA profile
   */
  update: async (id: string, data: UpdateSlaProfileDto, config?: ApiRequestConfig): Promise<SlaProfileDto> => {
    return api.put<SlaProfileDto>(`/SlaProfiles/${id}`, data, config)
  },

  /**
   * Delete an SLA profile
   */
  delete: async (id: string, config?: ApiRequestConfig): Promise<void> => {
    return api.delete(`/SlaProfiles/${id}`, config)
  },

  /**
   * Reassign slices from one SLA profile to another
   */
  reassignSlices: async (profileId: string, newProfileId: string, sliceIds: string[], reason?: string, config?: ApiRequestConfig): Promise<any> => {
    return api.post(`/SlaProfiles/${profileId}/reassign-slices`, {
      newProfileId,
      sliceIds,
      reason
    }, config)
  },

  /**
   * Check if an SLA profile exists
   */
  exists: async (id: string, config?: ApiRequestConfig): Promise<boolean> => {
    try {
      await api.get(`/SlaProfiles/${id}`, config)
      return true
    } catch (error) {
      return false
    }
  }
}

export const slaObjectivesApi = {
  /**
   * Get all SLA objectives for a profile
   */
  getByProfileId: async (profileId: string, config?: ApiRequestConfig): Promise<SlaObjectiveDto[]> => {
    return api.get<SlaObjectiveDto[]>(`/SlaProfiles/${profileId}/objectives`, config)
  },

  /**
   * Get all SLA objectives across all profiles
   */
  getAll: async (config?: ApiRequestConfig): Promise<SlaObjectiveDto[]> => {
    return api.get<SlaObjectiveDto[]>('/SlaObjectives', config)
  },

  /**
   * Get a specific SLA objective by ID
   */
  getById: async (id: string, config?: ApiRequestConfig): Promise<SlaObjectiveDto> => {
    return api.get<SlaObjectiveDto>(`/SlaObjectives/${id}`, config)
  },

  /**
   * Create a new SLA objective
   */
  create: async (profileId: string, data: CreateSlaObjectiveDto, config?: ApiRequestConfig): Promise<SlaObjectiveDto> => {
    return api.post<SlaObjectiveDto>(`/SlaObjectives/profile/${profileId}`, data, config)
  },

  /**
   * Add an objective to an existing profile
   */
  addToProfile: async (profileId: string, data: AddObjectiveToProfileRequest, config?: ApiRequestConfig): Promise<SlaObjectiveDto> => {
    return api.post<SlaObjectiveDto>(`/SlaProfiles/${profileId}/objectives`, data, config)
  },

  /**
   * Update an existing SLA objective
   */
  update: async (id: string, data: UpdateSlaObjectiveDto, config?: ApiRequestConfig): Promise<SlaObjectiveDto> => {
    return api.put<SlaObjectiveDto>(`/SlaObjectives/${id}`, data, config)
  },

  /**
   * Delete an SLA objective
   */
  delete: async (id: string, config?: ApiRequestConfig): Promise<void> => {
    return api.delete(`/SlaObjectives/${id}`, config)
  }
}

export default slaProfilesApi 