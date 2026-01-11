import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import { notificationService } from './notificationService'

// API Configuration
const API_BASE_URL = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true' 
  ? (import.meta.env.VITE_API_BASE_URL_LOCAL || 'http://localhost:5001/giravi-prod/us-central1/api')
  : (import.meta.env.VITE_API_BASE_URL || 'https://us-central1-giravi-prod.cloudfunctions.net/api')

console.log('🔧 API Configuration:', {
  VITE_USE_FIREBASE_EMULATOR: import.meta.env.VITE_USE_FIREBASE_EMULATOR,
  VITE_API_BASE_URL_LOCAL: import.meta.env.VITE_API_BASE_URL_LOCAL,
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
  API_BASE_URL
})

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add authentication token
api.interceptors.request.use(
  async (config) => {
    // Get token from Firebase Auth
    try {
      const { auth } = await import('../config/firebase')
      
      // Wait for auth to be ready
      if (auth.currentUser) {
        const token = await auth.currentUser.getIdToken(/* forceRefresh */ false)
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
          console.log('✅ Auth token added to request')
        } else {
          console.warn('⚠️ No auth token available')
        }
      } else {
        console.warn('⚠️ No current user - request will be sent without auth token')
      }
    } catch (error) {
      console.error('❌ Failed to get auth token:', error)
    }

    // Log request in development
    if (import.meta.env.DEV) {
      console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`, {
        data: config.data instanceof FormData ? 'FormData' : config.data,
        params: config.params,
        hasAuth: !!config.headers.Authorization,
        authHeader: config.headers.Authorization ? 'Bearer ***' : 'None',
      })
    }

    return config
  },
  (error) => {
    console.error('Request interceptor error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response: AxiosResponse) => {
    // Log response in development
    if (import.meta.env.DEV) {
      console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url}`, {
        status: response.status,
        data: response.data,
      })
    }

    return response
  },
  (error) => {
    // Log error in development
    if (import.meta.env.DEV) {
      console.error(`❌ API Error: ${error.config?.method?.toUpperCase()} ${error.config?.url}`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      })
    }

    // Handle different error types
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response

      switch (status) {
        case 401:
          notificationService.error('Authentication required. Please login again.')
          // TODO: Redirect to login or refresh token
          break
        case 403:
          notificationService.error('Access denied. You don\'t have permission for this action.')
          break
        case 404:
          notificationService.error('Resource not found.')
          break
        case 422:
          // Validation errors
          if (data?.error?.details) {
            const validationErrors = Array.isArray(data.error.details) 
              ? data.error.details.map((err: any) => err.message).join(', ')
              : data.error.message
            notificationService.error(`Validation error: ${validationErrors}`)
          } else {
            notificationService.error(data?.error?.message || 'Validation failed.')
          }
          break
        case 429:
          notificationService.error('Too many requests. Please try again later.')
          break
        case 500:
          notificationService.error('Server error. Please try again later.')
          break
        default:
          notificationService.error(data?.error?.message || 'An unexpected error occurred.')
      }
    } else if (error.request) {
      // Network error
      notificationService.error('Network error. Please check your connection.')
    } else {
      // Other error
      notificationService.error('An unexpected error occurred.')
    }

    return Promise.reject(error)
  }
)

// API helper functions
export const apiClient = {
  // GET request
  get: <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    return api.get(url, config).then(response => response.data)
  },

  // POST request
  post: <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    return api.post(url, data, config).then(response => response.data)
  },

  // PUT request
  put: <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    return api.put(url, data, config).then(response => response.data)
  },

  // DELETE request
  delete: <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    return api.delete(url, config).then(response => response.data)
  },

  // PATCH request
  patch: <T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> => {
    return api.patch(url, data, config).then(response => response.data)
  },

  // File upload
  upload: <T>(url: string, formData: FormData, config?: AxiosRequestConfig): Promise<T> => {
    return api.post(url, formData, {
      ...config,
      headers: {
        ...config?.headers,
        // 'Content-Type': 'multipart/form-data', // Explicitly set for file uploads
      },
    }).then(response => response.data)
  },
  uploadV2: <T>(url: string, formData: FormData, config?: AxiosRequestConfig): Promise<T> => {
    return api.post(url, formData, {
      // ...config,
      headers: {
        // ...config?.headers,
        'Content-Type': 'multipart/form-data', // Explicitly set for file uploads
      },
    }).then(response => response.data)
  },
}

// Health check function
export const checkApiHealth = async (): Promise<boolean> => {
  try {
    await apiClient.get('/health')
    return true
  } catch (error) {
    console.error('API health check failed:', error)
    return false
  }
}

// Set authentication token
export const setAuthToken = (token: string | null) => {
  if (token) {
    localStorage.setItem('firebase-token', token)
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`
  } else {
    localStorage.removeItem('firebase-token')
    delete api.defaults.headers.common['Authorization']
  }
}

// Clear authentication
export const clearAuth = () => {
  setAuthToken(null)
}

export default api