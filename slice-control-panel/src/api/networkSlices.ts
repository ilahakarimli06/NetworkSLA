import { api } from './index'
import type { 
  NetworkSliceDto, 
  CreateNetworkSliceDto, 
  UpdateNetworkSliceDto,
  ApiRequestConfig,
  Status
} from '@/types/api'

export const networkSlicesApi = {
  /**
   * Test API connection
   */
  test: async (config?: ApiRequestConfig) => {
    return api.get('/slices/test', config)
  },

  /**
   * Get all network slices (excludes terminated)
   */
  getAll: async (config?: ApiRequestConfig): Promise<NetworkSliceDto[]> => {
    return api.get<NetworkSliceDto[]>('/slices', config)
  },

  /**
   * Get all network slices including terminated ones
   */
  getAllIncludingTerminated: async (config?: ApiRequestConfig): Promise<NetworkSliceDto[]> => {
    return api.get<NetworkSliceDto[]>('/slices/all-including-terminated', config)
  },

  /**
   * Get a specific network slice by ID
   */
  getById: async (id: string, config?: ApiRequestConfig): Promise<NetworkSliceDto> => {
    return api.get<NetworkSliceDto>(`/slices/${id}`, config)
  },

  /**
   * Get SLA profile by network slice ID
   */
  getSlaProfileBySliceId: async (sliceId: string, config?: ApiRequestConfig): Promise<any> => {
    return api.get<any>(`/slaprofiles/slice/${sliceId}`, config)
  },

  /**
   * Get SLA objectives by SLA profile ID
   */
  getSlaObjectivesByProfileId: async (profileId: string, config?: ApiRequestConfig): Promise<any[]> => {
    return api.get<any[]>(`/slaobjectives/profile/${profileId}`, config)
  },

  /**
   * Get resource profile by ID
   */
  getResourceProfileById: async (resourceProfileId: string, config?: ApiRequestConfig): Promise<any> => {
    return api.get<any>(`/resource-profiles/${resourceProfileId}`, config)
  },

  /**
   * Get NF capacities by resource profile ID
   */
  getNfCapacitiesByResourceProfileId: async (resourceProfileId: string, config?: ApiRequestConfig): Promise<any[]> => {
    return api.get<any[]>(`/resource-profiles/${resourceProfileId}/nf-capacities`, config)
  },

  /**
   * Create a new network slice (supports both simple and hybrid modes)
   */
  create: async (data: any, config?: ApiRequestConfig): Promise<NetworkSliceDto> => {
    return api.post<NetworkSliceDto>('/slices', data, config)
  },

  /**
   * Update an existing network slice
   */
  update: async (id: string, data: UpdateNetworkSliceDto, config?: ApiRequestConfig): Promise<NetworkSliceDto> => {
    return api.put<NetworkSliceDto>(`/slices/${id}`, data, config)
  },

  /**
   * Update network slice status
   */
  updateStatus: async (id: string, newStatus: Status, config?: ApiRequestConfig): Promise<NetworkSliceDto> => {
    // Backend expects the status enum value directly as JSON body
    console.log('🔄 UpdateStatus called with:', { id, newStatus, type: typeof newStatus })
    console.log('📤 Sending request body (direct enum):', newStatus)
    
    return api.patch<NetworkSliceDto>(`/slices/${id}/status`, newStatus, config)
  },

  /**
   * Delete a network slice
   */
  delete: async (id: string, config?: ApiRequestConfig): Promise<void> => {
    return api.delete(`/slices/${id}`, config)
  },

  /**
   * Get all SLA profiles
   */
  getSlaProfiles: async (config?: ApiRequestConfig): Promise<any[]> => {
    return api.get<any[]>('/SlaProfiles', config)
  },

  /**
   * Get SLA objectives for a specific SLA profile
   */
  getSlaObjectives: async (slaProfileId: string, config?: ApiRequestConfig): Promise<any[]> => {
    return api.get<any[]>(`/SlaProfiles/${slaProfileId}/objectives`, config)
  },

  /**
   * Get NF instances based on slice type and application type
   */
  getNfInstances: async (sliceType: string, applicationType: string, config?: ApiRequestConfig): Promise<any> => {
    return api.get<any>(`/slices/nf-instances?sliceType=${sliceType}&applicationType=${applicationType}`, config)
  },

  /**
   * Get NF capacities for a specific resource profile
   */
  getResourceProfileNfCapacities: async (resourceProfileId: string, config?: ApiRequestConfig): Promise<any[]> => {
    return api.get<any[]>(`/resource-profiles/${resourceProfileId}/nf-capacities`, config)
  },

  /**
   * Create a hybrid network slice with advanced settings
   */
  createHybridSlice: async (data: any, config?: ApiRequestConfig): Promise<NetworkSliceDto> => {
    return api.post<NetworkSliceDto>('/slices', data, config)
  },

  /**
   * Get automatic defaults for slice creation based on slice name and service type
   */
  getAutoDefaults: async (sliceName: string, sliceServiceType?: number, userCount?: number, slaProfileId?: string, config?: ApiRequestConfig): Promise<any> => {
    const params = new URLSearchParams({
      sliceName: sliceName
    })
    
    if (sliceServiceType) {
      params.append('sliceServiceType', sliceServiceType.toString())
    }
    
    if (userCount) {
      params.append('userCount', userCount.toString())
    }

    if (slaProfileId) {
      params.append('slaProfileId', slaProfileId)
    }
    
    return api.get<any>(`/slices/auto-defaults?${params.toString()}`, config)
  },

  /**
   * Guess the appropriate scheduler algorithm based on slice parameters
   */
  guessScheduler: async (
    sliceServiceType: number,
    fiveQi: number,
    latencyMs: number,
    reliabilityPercent: number,
    estimatedUserCount: number,
    applicationType: string,
    config?: ApiRequestConfig
  ): Promise<any> => {
    const params = new URLSearchParams({
      sliceServiceType: sliceServiceType.toString(),
      fiveQi: fiveQi.toString(),
      latencyMs: latencyMs.toString(),
      reliabilityPercent: reliabilityPercent.toString(),
      estimatedUserCount: estimatedUserCount.toString(),
      applicationType: applicationType
    })
    
    return api.get<any>(`/slices/guess-scheduler?${params.toString()}`, config)
  },

  /**
   * Generate slice differentiator based on slice name and service type
   */
  generateSliceDifferentiator: async (
    sliceName: string,
    sliceServiceType: number
  ): Promise<{
    sliceName: string
    sliceServiceType: number
    sliceDifferentiator: string
    sliceServiceTypeName: string
  }> => {
    const params = new URLSearchParams({
      sliceName,
      sliceServiceType: sliceServiceType.toString()
    })
    const endpoint = `/slices/generate-slice-differentiator?${params.toString()}`
    console.log('🌐 Making API call to generate SD:', endpoint)

    try {
      const response = await api.get<any>(endpoint)
      console.log('📡 SD generation response:', response)
      return response
    } catch (error: any) {
      console.error('❌ SD generation API call failed:', error)
      throw error
    }
  },

  /**
   * Recalculate packet loss rate for a specific application type and reliability
   */
  recalculatePacketLossRate: async (
    applicationType: string,
    sliceServiceType: number,
    reliability: number
  ): Promise<{
    applicationType: string
    sliceServiceType: number
    reliability: number
    packetLossRate: number
    isEstimated: boolean
    sliceServiceTypeName: string
  }> => {
    const params = new URLSearchParams({
      applicationType,
      sliceServiceType: sliceServiceType.toString(),
      reliability: reliability.toString()
    })

    const endpoint = `/slices/recalculate-packet-loss-rate?${params.toString()}`
    console.log('🌐 Making API call to:', endpoint)
    console.log('🔗 Full URL will be:', `http://localhost:5271/api${endpoint}`)

    try {
      const response = await api.get<any>(endpoint)
      console.log('📡 Raw API response:', response)
      console.log('📄 Response data:', response)
      return response
    } catch (error: any) {
      console.error('❌ API call failed:', error)
      console.error('❌ Error details:', {
        message: error?.message || 'Unknown error',
        status: error?.status || 'Unknown status',
        details: error?.details || 'No details'
      })
      throw error
    }
  },

  /**
   * Check if a slice with the given name and service type already exists (case-insensitive)
   */
  checkNameExists: async (
    name: string,
    serviceType: number
  ): Promise<boolean> => {
    const params = new URLSearchParams({
      name,
      serviceType: serviceType.toString()
    })
    const endpoint = `/slices/check-name?${params.toString()}`
    console.log('🔍 Making API call to check name existence:', endpoint)
    try {
      const response = await api.get<boolean>(endpoint)
      console.log('📡 Name existence check response:', response)
      return response
    } catch (error: any) {
      console.error('❌ Name existence check API call failed:', error)
      throw error
    }
  },

  /**
   * Guess isolation level based on technical requirements
   */
  guessIsolationLevel: async (
    sliceServiceType: number,
    applicationType: string,
    latencyMs: number,
    reliability: number,
    estimatedUserCount: number,
    isMissionCritical: boolean = false
  ): Promise<{
    isolationLevel: string
    reason: string
    parameters: {
      sliceServiceType: number
      applicationType: string
      latencyMs: number
      reliability: number
      estimatedUserCount: number
      isMissionCritical: boolean
    }
  }> => {
    const params = new URLSearchParams({
      sliceServiceType: sliceServiceType.toString(),
      applicationType,
      latencyMs: latencyMs.toString(),
      reliability: reliability.toString(),
      estimatedUserCount: estimatedUserCount.toString(),
      isMissionCritical: isMissionCritical.toString()
    })
    const endpoint = `/slices/guess-isolation-level?${params.toString()}`
    console.log('🔍 Making API call to guess isolation level:', endpoint)
    try {
      const response = await api.get<any>(endpoint)
      console.log('📡 Isolation level guess response:', response)
      return response
    } catch (error: any) {
      console.error('❌ Isolation level guess API call failed:', error)
      throw error
    }
  },

  /**
   * Get cities list
   */
  getTurkishCities: async (): Promise<string[]> => {
    const endpoint = `/slices/cities/turkish-cities`
    console.log('🌐 Making API call to get cities:', endpoint)
    try {
      const response = await api.get<string[]>(endpoint)
      console.log('📡 Cities response:', response)
      return response
    } catch (error: any) {
      console.error('❌ Cities API call failed:', error)
      throw error
    }
  },

  /**
   * Validate GBR and MBR values against application type, slice service type, and user count limits
   * DISABLED - No API calls
   */
  validateGbrMbrLimits: async (
    applicationType: string,
    sliceServiceType: number,
    userCount: number,
    gbrKbps?: number,
    mbrKbps?: number
  ): Promise<{
    isValid: boolean
    errors: string[]
    warnings: string[]
    limits?: {
      maxTotalGbr: number
      maxTotalMbr: number
      maxGbrPerUser: number
      maxMbrPerUser: number
    }
  }> => {
    // Validation disabled - return default response
    return {
      isValid: true,
      errors: [],
      warnings: [],
      limits: {
        maxTotalGbr: 1000000,
        maxTotalMbr: 10000000,
        maxGbrPerUser: 1000,
        maxMbrPerUser: 10000
      }
    }
  },

  /**
   * Generate slice requirements using AI/LLM
   */
  generateRequirements: async (request: any, config?: ApiRequestConfig): Promise<any> => {
    const endpoint = '/slices/generate-requirements'
    console.log('🤖 Making API call to generate requirements:', endpoint)
    console.log('🤖 Request payload:', request)
    console.log('🔍 DEBUG: Request.userPrompt:', request.userPrompt)
    console.log('🔍 DEBUG: Request.userPrompt type:', typeof request.userPrompt)
    console.log('🔍 DEBUG: Request.userPrompt length:', request.userPrompt?.length)
    try {
      const response = await api.post<any>(endpoint, request, config)
      console.log('📡 Generate requirements response:', response)
      return response
    } catch (error: any) {
      console.error('❌ Generate requirements API call failed:', error)
      throw error
    }
  },


}

export default networkSlicesApi 