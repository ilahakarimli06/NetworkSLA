import { NetworkSliceDto, SlaProfileDto, SlaObjectiveDto } from '@/types/api'

export interface SearchResult {
  id: string
  type: 'slice' | 'profile' | 'objective'
  title: string
  description: string
  url: string
}

export async function searchAll(query: string): Promise<SearchResult[]> {
  try {
    // Fetch all data in parallel
    const [slicesResponse, profilesResponse, objectivesResponse] = await Promise.allSettled([
      fetch('/api/slices'),
      fetch('/api/sla-profiles'),
      fetch('/api/sla-objectives')
    ])

    const results: SearchResult[] = []

    // Process slices
    if (slicesResponse.status === 'fulfilled' && slicesResponse.value.ok) {
      const slices: NetworkSliceDto[] = await slicesResponse.value.json()
      const sliceResults = slices
        .filter(slice => 
          slice.name?.toLowerCase().includes(query.toLowerCase()) ||
          slice.sliceDifferentiator?.toLowerCase().includes(query.toLowerCase()) ||
          slice.trafficProfile?.toLowerCase().includes(query.toLowerCase())
        )
        .map(slice => ({
          id: slice.id.toString(),
          type: 'slice' as const,
          title: slice.name || 'Unnamed Slice',
          description: `${slice.trafficProfile} - ${slice.sliceDifferentiator}`,
          url: `/slices/${slice.id}`
        }))
      results.push(...sliceResults)
    }

    // Process profiles
    if (profilesResponse.status === 'fulfilled' && profilesResponse.value.ok) {
      const profiles: SlaProfileDto[] = await profilesResponse.value.json()
      const profileResults = profiles
        .filter(profile => 
          profile.name?.toLowerCase().includes(query.toLowerCase()) ||
          profile.category?.toLowerCase().includes(query.toLowerCase())
        )
        .map(profile => ({
          id: profile.id.toString(),
          type: 'profile' as const,
          title: profile.name || 'Unnamed Profile',
          description: `SLA Profile - ${profile.category}`,
          url: '/profiles'
        }))
      results.push(...profileResults)
    }

    // Process objectives
    if (objectivesResponse.status === 'fulfilled' && objectivesResponse.value.ok) {
      const objectives: SlaObjectiveDto[] = await objectivesResponse.value.json()
      const objectiveResults = objectives
        .filter(objective => 
          objective.metricName?.toLowerCase().includes(query.toLowerCase()) ||
          objective.unit?.toLowerCase().includes(query.toLowerCase())
        )
        .map(objective => ({
          id: objective.id.toString(),
          type: 'objective' as const,
          title: objective.metricName || 'Unnamed Objective',
          description: `${objective.metricName} - ${objective.targetValue}${objective.unit}`,
          url: '/objectives'
        }))
      results.push(...objectiveResults)
    }

    return results.slice(0, 10) // Limit to 10 results
  } catch (error) {
    console.error('Search error:', error)
    return []
  }
} 