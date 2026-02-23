import { api } from './index'
import type { ApiRequestConfig } from '@/types/api'

export interface ResourceProfileDto {
  id: string
  name: string
  totalBandwidthMhz: number
  maxRanChannels: number
  createdAt: string
  status: string
  nfCapacities: ResourceProfileNfCapacityDto[]
}

export interface ResourceProfileNfCapacityDto {
  nfType: string
  maxInstances: number
}

export interface CreateResourceProfileDto {
  name: string
  totalBandwidthMhz: number
  maxRanChannels: number
  status?: string
  nfCapacities?: CreateResourceProfileNfCapacityDto[]
}

export interface CreateResourceProfileNfCapacityDto {
  nfType: string
  maxInstances: number
}

export interface UpdateResourceProfileDto {
  name?: string
  totalBandwidthMhz?: number
  maxRanChannels?: number
  status?: string
  nfCapacities?: CreateResourceProfileNfCapacityDto[]
}

export const resourceProfilesApi = {
  /**
   * Get all resource profiles
   */
  getAll: async (config?: ApiRequestConfig): Promise<ResourceProfileDto[]> => {
    return api.get<ResourceProfileDto[]>('/resource-profiles', config)
  },

  /**
   * Get a specific resource profile by ID
   */
  getById: async (id: string, config?: ApiRequestConfig): Promise<ResourceProfileDto> => {
    return api.get<ResourceProfileDto>(`/resource-profiles/${id}`, config)
  },

  /**
   * Get resource profiles by status
   */
  getByStatus: async (status: string, config?: ApiRequestConfig): Promise<ResourceProfileDto[]> => {
    return api.get<ResourceProfileDto[]>(`/resource-profiles/status/${status}`, config)
  },

  /**
   * Create a new resource profile
   */
  create: async (data: CreateResourceProfileDto, config?: ApiRequestConfig): Promise<ResourceProfileDto> => {
    return api.post<ResourceProfileDto>('/resource-profiles', data, config)
  },

  /**
   * Update an existing resource profile
   */
  update: async (id: string, data: UpdateResourceProfileDto, config?: ApiRequestConfig): Promise<ResourceProfileDto> => {
    return api.put<ResourceProfileDto>(`/resource-profiles/${id}`, data, config)
  },

  /**
   * Get NF capacities for a specific resource profile
   */
  getNfCapacities: async (resourceProfileId: string, config?: ApiRequestConfig): Promise<ResourceProfileNfCapacityDto[]> => {
    return api.get<ResourceProfileNfCapacityDto[]>(`/resource-profiles/${resourceProfileId}/nf-capacities`, config)
  }
} 