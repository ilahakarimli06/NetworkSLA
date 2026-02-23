import { useState, useEffect, useCallback } from 'react'
import { networkSlicesApi } from './api'
import type { NetworkSliceDto, CreateNetworkSliceDto, UpdateNetworkSliceDto, Status } from '@/types/api'

// Types for the hook
interface UseNetworkSlicesState {
  slices: NetworkSliceDto[]
  loading: boolean
  error: string | null
}

interface UseNetworkSlicesActions {
  refetch: () => Promise<void>
  create: (data: CreateNetworkSliceDto) => Promise<NetworkSliceDto>
  update: (id: string, data: UpdateNetworkSliceDto) => Promise<NetworkSliceDto>
  remove: (id: string) => Promise<void>
  getById: (id: string) => Promise<NetworkSliceDto>
  getByStatus: (status: Status) => Promise<NetworkSliceDto[]>
}

export type UseNetworkSlicesReturn = UseNetworkSlicesState & UseNetworkSlicesActions

/**
 * Custom hook for managing network slices
 * Provides CRUD operations and state management for network slices
 */
export function useNetworkSlices(): UseNetworkSlicesReturn {
  const [state, setState] = useState<UseNetworkSlicesState>({
    slices: [],
    loading: false,
    error: null,
  })

  /**
   * Set loading state
   */
  const setLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, loading }))
  }, [])

  /**
   * Set error state
   */
  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }))
  }, [])

  /**
   * Set slices data
   */
  const setSlices = useCallback((slices: NetworkSliceDto[]) => {
    setState(prev => ({ ...prev, slices }))
  }, [])

  /**
   * Fetch all network slices
   */
  const refetch = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const slices = await networkSlicesApi.getAll()
      setSlices(slices)
    } catch (error) {
      console.error('Error fetching network slices:', error)
      setError('Failed to fetch network slices')
    } finally {
      setLoading(false)
    }
  }, [setLoading, setError, setSlices])

  /**
   * Create a new network slice
   */
  const create = useCallback(async (data: CreateNetworkSliceDto): Promise<NetworkSliceDto> => {
    try {
      setLoading(true)
      setError(null)
      const newSlice = await networkSlicesApi.create(data)
      
      // Update local state
      setState(prev => ({
        ...prev,
        slices: [...prev.slices, newSlice],
      }))
      
      return newSlice
    } catch (error) {
      console.error('Error creating network slice:', error)
      setError('Failed to create network slice')
      throw error
    } finally {
      setLoading(false)
    }
  }, [setLoading, setError])

  /**
   * Update an existing network slice
   */
  const update = useCallback(async (id: string, data: UpdateNetworkSliceDto): Promise<NetworkSliceDto> => {
    try {
      setLoading(true)
      setError(null)
      const updatedSlice = await networkSlicesApi.update(id, data)
      
      // Update local state
      setState(prev => ({
        ...prev,
        slices: prev.slices.map(slice => 
          slice.id === id ? updatedSlice : slice
        ),
      }))
      
      return updatedSlice
    } catch (error) {
      console.error('Error updating network slice:', error)
      setError('Failed to update network slice')
      throw error
    } finally {
      setLoading(false)
    }
  }, [setLoading, setError])

  /**
   * Delete a network slice
   */
  const remove = useCallback(async (id: string): Promise<void> => {
    try {
      setLoading(true)
      setError(null)
      await networkSlicesApi.delete(id)
      
      // Update local state
      setState(prev => ({
        ...prev,
        slices: prev.slices.filter(slice => slice.id !== id),
      }))
    } catch (error) {
      console.error('Error deleting network slice:', error)
      setError('Failed to delete network slice')
      throw error
    } finally {
      setLoading(false)
    }
  }, [setLoading, setError])

  /**
   * Get a network slice by ID
   */
  const getById = useCallback(async (id: string): Promise<NetworkSliceDto> => {
    try {
      setLoading(true)
      setError(null)
      return await networkSlicesApi.getById(id)
    } catch (error) {
      console.error('Error fetching network slice by ID:', error)
      setError('Failed to fetch network slice')
      throw error
    } finally {
      setLoading(false)
    }
  }, [setLoading, setError])

  /**
   * Get network slices by status
   */
  const getByStatus = useCallback(async (status: Status): Promise<NetworkSliceDto[]> => {
    try {
      setLoading(true)
      setError(null)
      const slices = await networkSlicesApi.getByStatus(status)
      setSlices(slices)
      return slices
    } catch (error) {
      console.error('Error fetching network slices by status:', error)
      setError('Failed to fetch network slices by status')
      throw error
    } finally {
      setLoading(false)
    }
  }, [setLoading, setError, setSlices])

  /**
   * Initial data fetch on mount
   */
  useEffect(() => {
    refetch()
  }, [refetch])

  return {
    // State
    slices: state.slices,
    loading: state.loading,
    error: state.error,
    
    // Actions
    refetch,
    create,
    update,
    remove,
    getById,
    getByStatus,
  }
}

export default useNetworkSlices 