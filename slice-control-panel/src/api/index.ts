import type { ApiRequestConfig, ApiError } from '@/types/api'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5271/api'

// Debug: Console'da hangi URL'ye istek atıldığını görmek için
console.log('API_BASE_URL:', API_BASE_URL)

// Custom error class for API errors
export class ApiException extends Error {
  public status: number
  public details?: string

  constructor(message: string, status: number, details?: string) {
    super(message)
    this.name = 'ApiException'
    this.status = status
    this.details = details
  }
}

// Request timeout utility
function createTimeoutSignal(timeoutMs: number): AbortSignal {
  const controller = new AbortController()
  setTimeout(() => controller.abort(), timeoutMs)
  return controller.signal
}

// Combine multiple abort signals
function combineSignals(...signals: (AbortSignal | undefined)[]): AbortSignal {
  const controller = new AbortController()
  
  for (const signal of signals) {
    if (signal?.aborted) {
      controller.abort()
      break
    }
    signal?.addEventListener('abort', () => controller.abort())
  }
  
  return controller.signal
}

// Enhanced API utility functions with AbortController support
export const api = {
  get: async <T>(endpoint: string, config?: ApiRequestConfig): Promise<T> => {
    const { signal, timeout = 900000 } = config || {}  // 15 dakika = 900,000 ms
    
    const timeoutSignal = createTimeoutSignal(timeout)
    const combinedSignal = combineSignals(signal, timeoutSignal)
    
    const fullUrl = `${API_BASE_URL}${endpoint}`
    console.log('🔄 GET Request:', fullUrl) // Debug log
    
    try {
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: combinedSignal,
      })
      
      console.log('📡 Response Status:', response.status, response.statusText) // Debug log
      
      if (!response.ok) {
        const errorData = await response.text()
        console.error('❌ API Error:', response.status, errorData) // Debug log
        throw new ApiException(
          `Request failed: ${response.statusText}`,
          response.status,
          errorData
        )
      }
      
      const responseData = await response.json()
      console.log('✅ Response Data:', responseData) // Debug log
      return responseData
    } catch (error) {
      console.error('💥 Request failed:', error) // Debug log
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiException('Request was cancelled', 499)
      }
      throw error
    }
  },

  post: async <T>(endpoint: string, data: any, config?: ApiRequestConfig): Promise<T> => {
    console.log('🔍 DEBUG: api.post called with endpoint:', endpoint)
    console.log('🔍 DEBUG: api.post called with data:', data)
    console.log('🔍 DEBUG: api.post called with config:', config)
    
    const { signal, timeout = 900000 } = config || {}  // 15 dakika = 900,000 ms
    
    const timeoutSignal = createTimeoutSignal(timeout)
    const combinedSignal = combineSignals(signal, timeoutSignal)
    
    const fullUrl = `${API_BASE_URL}${endpoint}`
    console.log('🔄 POST Request:', fullUrl) // Debug log
    console.log('🔍 DEBUG: POST Request Body:', JSON.stringify(data, null, 2)) // Debug request body
    console.log('🔍 DEBUG: POST Request Body Type:', typeof data) // Debug data type
    
    try {
      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        signal: combinedSignal,
      })
      
      console.log('📡 Response Status:', response.status, response.statusText) // Debug log
      
      if (!response.ok) {
        const errorData = await response.text()
        console.error('❌ API Error:', response.status, errorData) // Debug log
        throw new ApiException(
          `Request failed: ${response.statusText}`,
          response.status,
          errorData
        )
      }
      
      const responseData = await response.json()
      console.log('✅ Response Data:', responseData) // Debug log
      return responseData
    } catch (error) {
      console.error('💥 Request failed:', error) // Debug log
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiException('Request was cancelled', 499)
      }
      throw error
    }
  },

  put: async <T>(endpoint: string, data: any, config?: ApiRequestConfig): Promise<T> => {
    const { signal, timeout = 900000 } = config || {}  // 15 dakika = 900,000 ms
    
    const timeoutSignal = createTimeoutSignal(timeout)
    const combinedSignal = combineSignals(signal, timeoutSignal)
    
    const fullUrl = `${API_BASE_URL}${endpoint}`
    console.log('🔄 PUT Request:', fullUrl) // Debug log
    console.log('📤 PUT Request Body:', JSON.stringify(data)) // Debug request body
    
    try {
      const response = await fetch(fullUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        signal: combinedSignal,
      })
      
      console.log('📡 Response Status:', response.status, response.statusText) // Debug log
      
      if (!response.ok) {
        const errorData = await response.text()
        console.error('❌ API Error:', response.status, errorData) // Debug log
        throw new ApiException(
          `Request failed: ${response.statusText}`,
          response.status,
          errorData
        )
      }
      
      const responseData = await response.json()
      console.log('✅ Response Data:', responseData) // Debug log
      return responseData
    } catch (error) {
      console.error('💥 Request failed:', error) // Debug log
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiException('Request was cancelled', 499)
      }
      throw error
    }
  },

  patch: async <T>(endpoint: string, data: any, config?: ApiRequestConfig): Promise<T> => {
    const { signal, timeout = 900000 } = config || {}  // 15 dakika = 900,000 ms
    
    const timeoutSignal = createTimeoutSignal(timeout)
    const combinedSignal = combineSignals(signal, timeoutSignal)
    
    const fullUrl = `${API_BASE_URL}${endpoint}`
    console.log('🔄 PATCH Request:', fullUrl) // Debug log
    console.log('📤 PATCH Request Body:', JSON.stringify(data)) // Debug request body
    
    try {
      const requestBody = JSON.stringify(data)
      console.log('📤 PATCH Request Body (stringified):', requestBody) // Debug stringified body
      
      const response = await fetch(fullUrl, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: requestBody,
        signal: combinedSignal,
      })
      
      console.log('📡 Response Status:', response.status, response.statusText) // Debug log
      
      if (!response.ok) {
        const errorData = await response.text()
        console.error('❌ API Error:', response.status, errorData) // Debug log
        throw new ApiException(
          `Request failed: ${response.statusText}`,
          response.status,
          errorData
        )
      }
      
      const responseData = await response.json()
      console.log('✅ Response Data:', responseData) // Debug log
      return responseData
    } catch (error) {
      console.error('💥 Request failed:', error) // Debug log
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiException('Request was cancelled', 499)
      }
      throw error
    }
  },

  delete: async (endpoint: string, config?: ApiRequestConfig): Promise<void> => {
    const { signal, timeout = 900000 } = config || {}  // 15 dakika = 900,000 ms
    
    const timeoutSignal = createTimeoutSignal(timeout)
    const combinedSignal = combineSignals(signal, timeoutSignal)
    
    const fullUrl = `${API_BASE_URL}${endpoint}`
    console.log('🔄 DELETE Request:', fullUrl) // Debug log
    
    try {
      const response = await fetch(fullUrl, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: combinedSignal,
      })
      
      console.log('📡 Response Status:', response.status, response.statusText) // Debug log
      
      if (!response.ok) {
        const errorData = await response.text()
        console.error('❌ API Error:', response.status, errorData) // Debug log
        throw new ApiException(
          `Request failed: ${response.statusText}`,
          response.status,
          errorData
        )
      }
      
      // DELETE requests return 204 No Content, no need to parse JSON
    } catch (error) {
      console.error('💥 Request failed:', error) // Debug log
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiException('Request was cancelled', 499)
      }
      throw error
    }
  },
}

export default api 