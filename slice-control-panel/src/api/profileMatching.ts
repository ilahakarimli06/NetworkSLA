import { api } from './index'
import type {
  ProfileMatchingRequestDto,
  ProfileMatchingResponseDto,
  ProfileMatchingResultDto,
  ApiRequestConfig
} from '@/types/api'

export const profileMatchingApi = {
  /**
   * Find the best matching SLA profiles for given slice requirements
   */
  findBestMatches: async (
    request: ProfileMatchingRequestDto, 
    config?: ApiRequestConfig
  ): Promise<ProfileMatchingResponseDto> => {
    return api.post<ProfileMatchingResponseDto>('/ProfileMatching/find-best-matches', request, config)
  },

  /**
   * Evaluate a specific SLA profile against slice requirements
   */
  evaluateProfile: async (
    profileId: string, 
    request: ProfileMatchingRequestDto, 
    config?: ApiRequestConfig
  ): Promise<ProfileMatchingResultDto> => {
    return api.post<ProfileMatchingResultDto>(`/ProfileMatching/${profileId}/evaluate`, request, config)
  }
}
