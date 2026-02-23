import { useState, useEffect } from 'react'
import { networkSlicesApi } from '@/api/networkSlices'
import { ApiException } from '@/api/index'

interface UseApiTestState {
  isConnected: boolean
  loading: boolean
  error: string | null
  testData: any
}

/**
 * Hook to test API connection
 */
export function useApiTest(): UseApiTestState {
  const [state, setState] = useState<UseApiTestState>({
    isConnected: false,
    loading: true,
    error: null,
    testData: null,
  })

  useEffect(() => {
    const testConnection = async () => {
      try {
        const data = await networkSlicesApi.test()
        setState({
          isConnected: true,
          loading: false,
          error: null,
          testData: data,
        })
      } catch (error) {
        const errorMessage = error instanceof ApiException 
          ? `${error.message} (Status: ${error.status})`
          : 'Failed to connect to API'

        setState({
          isConnected: false,
          loading: false,
          error: errorMessage,
          testData: null,
        })
      }
    }

    testConnection()
  }, [])

  return state
} 