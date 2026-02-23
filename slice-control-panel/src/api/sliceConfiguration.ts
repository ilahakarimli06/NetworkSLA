import { api } from './index'

export interface SliceConfigurationRequest {
  sliceName: string
  sliceServiceType: number // 1=eMBB, 2=URLLC, 3=mMTC
  slicePurpose?: string
  userCount: number
}

export interface MetricRequirement {
  targetValue: number
  unit: string
  direction: 'minimize' | 'maximize' | 'match'
  reason: string
  isAuthoritative: boolean
  source: string
  confidence: 'high' | 'medium' | 'low'
}

export interface SliceConfigurationAnalysis {
  sliceName: string
  sliceServiceType: number
  slicePurpose?: string
  userCount: number
  authoritativeMetrics: Record<string, MetricRequirement>
  aiGeneratedMetrics: Record<string, MetricRequirement>
  combinedRequirements: Record<string, MetricRequirement>
}

export interface MetricDescription {
  name: string
  description: string
  source: string
}

export interface MetricInfo {
  authoritativeMetrics: MetricDescription[]
  aiGeneratedMetrics: MetricDescription[]
}

export const sliceConfigurationApi = {
  /**
   * Analyzes slice configuration and generates comprehensive requirements using AI
   */
  analyze: async (request: SliceConfigurationRequest): Promise<SliceConfigurationAnalysis> => {
    return api.post<SliceConfigurationAnalysis>('/SliceConfiguration/analyze', request)
  },

  /**
   * Gets information about available metrics and their sources
   */
  getMetricsInfo: async (): Promise<MetricInfo> => {
    return api.get<MetricInfo>('/SliceConfiguration/metrics-info')
  }
}

export default sliceConfigurationApi 