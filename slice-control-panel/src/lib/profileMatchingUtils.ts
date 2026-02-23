import type { 
  RequiredMetricDto, 
  ProfileMatchingRequestDto,
  NetworkSliceDto 
} from '@/types/api'

/**
 * Converts network slice requirements to the format needed for profile matching
 */
export function convertSliceToProfileMatchingRequest(
  slice: Partial<NetworkSliceDto>,
  sliceType?: string,
  applicationType?: string
): ProfileMatchingRequestDto {
  const requiredMetrics: RequiredMetricDto[] = []

  // Add bandwidth metrics if available
  if (slice.bandwidthMhz !== undefined) {
    requiredMetrics.push({
      name: 'bandwidth_mhz',
      requiredValue: slice.bandwidthMhz,
      direction: 'meet',
      unit: 'MHz'
    })
  }

  if (slice.gbrKbps !== undefined) {
    requiredMetrics.push({
      name: 'gbr_kbps',
      requiredValue: slice.gbrKbps,
      direction: 'meet',
      unit: 'Kbps'
    })
  }

  if (slice.mbrKbps !== undefined) {
    requiredMetrics.push({
      name: 'mbr_kbps',
      requiredValue: slice.mbrKbps,
      direction: 'meet',
      unit: 'Kbps'
    })
  }

  // Add performance metrics if available
  if (slice.latencyRequirementMs !== undefined) {
    requiredMetrics.push({
      name: 'latency_requirement_ms',
      requiredValue: slice.latencyRequirementMs,
      direction: 'minimize', // Lower is better
      unit: 'ms'
    })
  }

  if (slice.reliability !== undefined) {
    requiredMetrics.push({
      name: 'reliability',
      requiredValue: slice.reliability,
      direction: 'maximize', // Higher is better
      unit: '%'
    })
  }

  if (slice.packetLossRate !== undefined) {
    requiredMetrics.push({
      name: 'packet_loss_rate',
      requiredValue: slice.packetLossRate,
      direction: 'minimize', // Lower is better
      unit: '%'
    })
  }

  // Add user count if available
  if (slice.userCount !== undefined) {
    requiredMetrics.push({
      name: 'user_count',
      requiredValue: slice.userCount,
      direction: 'meet',
      unit: 'users'
    })
  }

  return {
    requiredMetrics,
    sliceType,
    applicationType
  }
}

/**
 * Determines slice type from slice service type
 */
export function getSliceTypeFromServiceType(sliceServiceType?: number): string | undefined {
  if (sliceServiceType === undefined) return undefined
  
  return sliceServiceType switch {
    1 => 'eMBB',
    2 => 'URLLC',
    3 => 'mMTC',
    _ => undefined
  }
}

/**
 * Creates a default profile matching request for testing
 */
export function createDefaultProfileMatchingRequest(): ProfileMatchingRequestDto {
  return {
    requiredMetrics: [
      {
        name: 'latency_requirement_ms',
        requiredValue: 10,
        direction: 'minimize',
        unit: 'ms'
      },
      {
        name: 'reliability',
        requiredValue: 99.9,
        direction: 'maximize',
        unit: '%'
      },
      {
        name: 'bandwidth_mhz',
        requiredValue: 100,
        direction: 'meet',
        unit: 'MHz'
      }
    ],
    sliceType: 'eMBB',
    applicationType: 'videoStreaming'
  }
}

/**
 * Validates if a profile matching request is valid
 */
export function validateProfileMatchingRequest(request: ProfileMatchingRequestDto): string[] {
  const errors: string[] = []

  if (!request.requiredMetrics || request.requiredMetrics.length === 0) {
    errors.push('At least one required metric is needed')
  }

  request.requiredMetrics?.forEach((metric, index) => {
    if (!metric.name || metric.name.trim() === '') {
      errors.push(`Metric ${index + 1}: Name is required`)
    }
    
    if (metric.requiredValue < 0) {
      errors.push(`Metric ${index + 1}: Value cannot be negative`)
    }
    
    if (!['minimize', 'maximize', 'meet'].includes(metric.direction.toLowerCase())) {
      errors.push(`Metric ${index + 1}: Direction must be minimize, maximize, or meet`)
    }
  })

  return errors
}
