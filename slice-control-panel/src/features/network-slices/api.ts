import { api } from '../../api/index'
import type {
  NetworkSliceDto,
  CreateNetworkSliceDto,
  UpdateNetworkSliceDto,
  Status,
  ApiRequestConfig
} from '@/types/api'

export const networkSlicesApi = {
  /**
   * Get all network slices
   */
  getAll: async (config?: ApiRequestConfig): Promise<NetworkSliceDto[]> => {
    return api.get<NetworkSliceDto[]>('/Slices', config)
  },

  /**
   * Get a specific network slice by ID
   */
  getById: async (id: string, config?: ApiRequestConfig): Promise<NetworkSliceDto> => {
    return api.get<NetworkSliceDto>(`/Slices/${id}`, config)
  },

  /**
   * Get network slices by status
   */
  getByStatus: async (status: Status, config?: ApiRequestConfig): Promise<NetworkSliceDto[]> => {
    return api.get<NetworkSliceDto[]>(`/Slices/status/${status}`, config)
  },

  /**
   * Create a new network slice
   */
  create: async (data: CreateNetworkSliceDto, config?: ApiRequestConfig): Promise<NetworkSliceDto> => {
    console.log('🔍 DEBUG: networkSlicesApi.create called with data:', data)
    console.log('🔍 DEBUG: networkSlicesApi.create called with config:', config)
    console.log('🔍 DEBUG: networkSlicesApi.create calling api.post with endpoint: /Slices')
    
    const result = await api.post<NetworkSliceDto>('/Slices', data, config)
    console.log('🔍 DEBUG: networkSlicesApi.create received result:', result)
    return result
  },

  /**
   * Update an existing network slice
   */
  update: async (id: string, data: UpdateNetworkSliceDto, config?: ApiRequestConfig): Promise<NetworkSliceDto> => {
    return api.put<NetworkSliceDto>(`/Slices/${id}`, data, config)
  },

  /**
   * Delete a network slice
   */
  delete: async (id: string, config?: ApiRequestConfig): Promise<void> => {
    return api.delete(`/Slices/${id}`, config)
  },

  /**
   * Check if a network slice exists
   */
  exists: async (id: string, config?: ApiRequestConfig): Promise<boolean> => {
    try {
      await api.get(`/Slices/${id}`, config)
      return true
    } catch (error) {
      return false
    }
  }
}

export default networkSlicesApi 