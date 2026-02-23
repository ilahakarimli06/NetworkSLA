import { useState, useEffect, useRef, useCallback } from 'react'
import { networkSlicesApi } from '@/api/networkSlices'
import { ApiException } from '@/api/index'
import type { NetworkSliceDto, CreateNetworkSliceDto, UpdateNetworkSliceDto, Status } from '@/types/api'

interface UseNetworkSlicesState {
  data: NetworkSliceDto[]
  loading: boolean
  error: string | null
}

interface UseNetworkSliceState {
  data: NetworkSliceDto | null
  loading: boolean
  error: string | null
}

interface UseNetworkSlicesActions {
  refresh: () => Promise<void>
  refreshIncludingTerminated: () => Promise<void>
  create: (data: CreateNetworkSliceDto) => Promise<NetworkSliceDto | null>
  update: (id: string, data: UpdateNetworkSliceDto) => Promise<NetworkSliceDto | null>
  updateStatus: (id: string, newStatus: Status) => Promise<NetworkSliceDto | null>
  delete: (id: string) => Promise<boolean>
}

interface UseNetworkSliceActions {
  refresh: () => Promise<void>
  update: (data: UpdateNetworkSliceDto) => Promise<NetworkSliceDto | null>
  updateStatus: (newStatus: Status) => Promise<NetworkSliceDto | null>
  delete: () => Promise<boolean>
}

/**
 * Hook to fetch and manage all network slices
 */
export function useNetworkSlices(): UseNetworkSlicesState & UseNetworkSlicesActions {
  const [state, setState] = useState<UseNetworkSlicesState>({
    data: [],
    loading: true,
    error: null,
  })
  
  const abortControllerRef = useRef<AbortController | null>(null)
  
  const fetchNetworkSlices = useCallback(async () => {
    // Cancel previous request if it exists
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller
    abortControllerRef.current = new AbortController()
    
    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const data = await networkSlicesApi.getAll({ 
        signal: abortControllerRef.current.signal 
      })
      
      setState({
        data,
        loading: false,
        error: null,
      })
    } catch (error) {
      // Don't update state if request was cancelled (component unmounted or new request started)
      if (error instanceof ApiException && error.status === 499) {
        return
      }
      
      // Don't update state if it's an AbortError (request was cancelled)
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }
      
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'An unexpected error occurred'
      
      setState({
        data: [],
        loading: false,
        error: errorMessage,
      })
    }
  }, [])
  
  const refresh = useCallback(async () => {
    await fetchNetworkSlices()
  }, [fetchNetworkSlices])

  const refreshIncludingTerminated = useCallback(async () => {
    // Cancel previous request if it exists
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller
    abortControllerRef.current = new AbortController()
    
    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const data = await networkSlicesApi.getAllIncludingTerminated({ 
        signal: abortControllerRef.current.signal 
      })
      
      setState({
        data,
        loading: false,
        error: null,
      })
    } catch (error) {
      // Don't update state if request was cancelled
      if (error instanceof ApiException && error.status === 499) {
        return
      }
      
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }
      
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'An unexpected error occurred'
      
      setState({
        data: [],
        loading: false,
        error: errorMessage,
      })
    }
  }, [])
  
  const create = useCallback(async (data: CreateNetworkSliceDto): Promise<NetworkSliceDto | null> => {
    const controller = new AbortController()
    
    try {
      const newSlice = await networkSlicesApi.create(data, { signal: controller.signal })
      
      // Add to local state
      setState(prev => ({
        ...prev,
        data: [...prev.data, newSlice]
      }))
      
      return newSlice
    } catch (error) {
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'Failed to create network slice'
      
      setState(prev => ({ ...prev, error: errorMessage }))
      return null
    }
  }, [])
  
  const update = useCallback(async (id: string, data: UpdateNetworkSliceDto): Promise<NetworkSliceDto | null> => {
    const controller = new AbortController()
    
    try {
      const updatedSlice = await networkSlicesApi.update(id, data, { signal: controller.signal })
      
      // Update local state
      setState(prev => ({
        ...prev,
        data: prev.data.map(slice => 
          slice.id === id ? updatedSlice : slice
        )
      }))
      
      return updatedSlice
    } catch (error) {
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'Failed to update network slice'
      
      setState(prev => ({ ...prev, error: errorMessage }))
      return null
    }
  }, [])
  
  const updateStatus = useCallback(async (id: string, newStatus: Status): Promise<NetworkSliceDto | null> => {
    const controller = new AbortController()
    
    try {
      const updatedSlice = await networkSlicesApi.updateStatus(id, newStatus, { signal: controller.signal })
      
      // Update local state
      setState(prev => ({
        ...prev,
        data: prev.data.map(slice => 
          slice.id === id ? updatedSlice : slice
        )
      }))
      
      return updatedSlice
    } catch (error) {
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'Failed to update network slice status'
      
      setState(prev => ({ ...prev, error: errorMessage }))
      return null
    }
  }, [])
  
  const deleteSlice = useCallback(async (id: string): Promise<boolean> => {
    const controller = new AbortController()
    
    try {
      await networkSlicesApi.delete(id, { signal: controller.signal })
      
      // Remove from local state
      setState(prev => ({
        ...prev,
        data: prev.data.filter(slice => slice.id !== id)
      }))
      
      return true
    } catch (error) {
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'Failed to delete network slice'
      
      setState(prev => ({ ...prev, error: errorMessage }))
      return false
    }
  }, [])
  
  // Initial fetch
  useEffect(() => {
    fetchNetworkSlices()
    
    // Cleanup function to cancel ongoing request
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [fetchNetworkSlices])
  
  return {
    ...state,
    refresh,
    refreshIncludingTerminated,
    create,
    update,
    updateStatus,
    delete: deleteSlice,
  }
}

/**
 * Hook to fetch and manage a single network slice
 */
export function useNetworkSlice(id: string): UseNetworkSliceState & UseNetworkSliceActions {
  const [state, setState] = useState<UseNetworkSliceState>({
    data: null,
    loading: true,
    error: null,
  })
  
  const abortControllerRef = useRef<AbortController | null>(null)
  
  const fetchNetworkSlice = useCallback(async () => {
    if (!id) {
      setState({ data: null, loading: false, error: 'No ID provided' })
      return
    }
    
    // Cancel previous request if it exists
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Create new abort controller
    abortControllerRef.current = new AbortController()
    
    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const data = await networkSlicesApi.getById(id, { 
        signal: abortControllerRef.current.signal 
      })
      
      setState({
        data,
        loading: false,
        error: null,
      })
    } catch (error) {
      // Don't update state if request was cancelled (component unmounted or new request started)
      if (error instanceof ApiException && error.status === 499) {
        return
      }
      
      // Don't update state if it's an AbortError (request was cancelled)
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }
      
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'An unexpected error occurred'
      
      setState({
        data: null,
        loading: false,
        error: errorMessage,
      })
    }
  }, [id])
  
  const refresh = useCallback(async () => {
    await fetchNetworkSlice()
  }, [fetchNetworkSlice])
  
  const update = useCallback(async (data: UpdateNetworkSliceDto): Promise<NetworkSliceDto | null> => {
    if (!id) return null
    
    const controller = new AbortController()
    
    try {
      const updatedSlice = await networkSlicesApi.update(id, data, { signal: controller.signal })
      
      setState(prev => ({
        ...prev,
        data: updatedSlice
      }))
      
      return updatedSlice
    } catch (error) {
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'Failed to update network slice'
      
      setState(prev => ({ ...prev, error: errorMessage }))
      return null
    }
  }, [id])

  const updateStatus = useCallback(async (newStatus: Status): Promise<NetworkSliceDto | null> => {
    if (!id) return null

    const controller = new AbortController()

    try {
      const updatedSlice = await networkSlicesApi.updateStatus(id, newStatus, { signal: controller.signal })

      setState(prev => ({
        ...prev,
        data: updatedSlice
      }))

      return updatedSlice
    } catch (error) {
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'Failed to update network slice status'
      
      setState(prev => ({ ...prev, error: errorMessage }))
      return null
    }
  }, [id])
  
  const deleteSlice = useCallback(async (): Promise<boolean> => {
    if (!id) return false
    
    const controller = new AbortController()
    
    try {
      await networkSlicesApi.delete(id, { signal: controller.signal })
      
      setState({
        data: null,
        loading: false,
        error: null,
      })
      
      return true
    } catch (error) {
      const errorMessage = error instanceof ApiException 
        ? error.message 
        : 'Failed to delete network slice'
      
      setState(prev => ({ ...prev, error: errorMessage }))
      return false
    }
  }, [id])
  
  // Initial fetch
  useEffect(() => {
    fetchNetworkSlice()
    
    // Cleanup function to cancel ongoing request
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [fetchNetworkSlice])
  
  return {
    ...state,
    refresh,
    update,
    updateStatus,
    delete: deleteSlice,
  }
} 