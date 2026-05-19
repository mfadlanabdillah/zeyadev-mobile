/**
 * Base HTTP Client
 * Handles all HTTP requests with authentication and error handling
 */
import { useAuthStore } from "../stores/auth"
import { useDebugStore } from "../stores/debug"
import router from "../router"

// export const API_BASE_URL = 'http://127.0.0.1:8000/api'
export const API_BASE_URL = 'https://crazy-imprudent-aground.ngrok-free.dev/api'
export const API_ORIGIN = new URL(API_BASE_URL).origin

class HttpClient {
  private baseURL: string

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL
  }

  private getAuthToken(): string | null {
    return localStorage.getItem('auth_token')
  }

  private getHeaders(includeContentType: boolean = true): HeadersInit {
    const headers: HeadersInit = {
      Accept: 'application/json',
      'ngrok-skip-browser-warning': 'true',
    }

    if (includeContentType) {
      headers['Content-Type'] = 'application/json'
    }

    const token = this.getAuthToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return headers
  }

  private async handleResponse<T>(response: Response, startTime: number): Promise<T> {
    const duration = Date.now() - startTime
    const debugStore = useDebugStore()
    
    if (response.status === 401) {
      const authStore = useAuthStore()
      if (router.currentRoute.value.path !== '/login') {
          authStore.logout()
          router.push('/login')
      }
      debugStore.addLog({
        method: response.url,
        url: response.url,
        status: response.status,
        statusText: response.statusText,
        error: 'Session expired (401)',
        duration,
      })
      throw new Error('Session expired. Please log in again.')
    }

    let data: any
    try {
      data = await response.json()
    } catch (error) {
      if (!response.ok) {
        debugStore.addLog({
          method: 'POST',
          url: response.url,
          status: response.status,
          statusText: response.statusText,
          error: `HTTP error! status: ${response.status} - ${response.statusText}`,
          duration,
        })
        throw new Error(`HTTP error! status: ${response.status} - ${response.statusText}`)
      }
      throw error
    }

    if (!response.ok) {
      debugStore.addLog({
        method: 'POST',
        url: response.url,
        status: response.status,
        statusText: response.statusText,
        response: data,
        error: data.message || 'An error occurred',
        duration,
      })
      throw new Error(data.message || 'An error occurred')
    }

    debugStore.addLog({
      method: 'GET',
      url: response.url,
      status: response.status,
      statusText: response.statusText,
      response: data,
      duration,
    })

    return data as T

  }

  async get<T>(endpoint: string): Promise<T> {
    const url = `${this.baseURL}${endpoint}`
    const startTime = Date.now()
    const debugStore = useDebugStore()

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
      })
      return await this.handleResponse<T>(response, startTime)
    } catch (err) {
      debugStore.addLog({
        method: 'GET',
        url,
        error: err instanceof Error ? err.message : String(err),
        duration: Date.now() - startTime,
      })
      throw err
    }
  }

  async post<T>(endpoint: string, body?: object): Promise<T> {
    const url = `${this.baseURL}${endpoint}`
    const startTime = Date.now()
    const debugStore = useDebugStore()

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        body: body ? JSON.stringify(body) : undefined,
      })
      return await this.handleResponse<T>(response, startTime)
    } catch (err) {
      debugStore.addLog({
        method: 'POST',
        url,
        requestBody: body,
        error: err instanceof Error ? err.message : String(err),
        duration: Date.now() - startTime,
      })
      throw err
    }
  }

  async delete<T = void>(endpoint: string): Promise<T> {
    const url = `${this.baseURL}${endpoint}`
    const startTime = Date.now()
    const debugStore = useDebugStore()

    try {
      const response = await fetch(url, {
        method: 'DELETE',
        headers: this.getHeaders(),
      })
      return await this.handleResponse<T>(response, startTime)
    } catch (err) {
      debugStore.addLog({
        method: 'DELETE',
        url,
        error: err instanceof Error ? err.message : String(err),
        duration: Date.now() - startTime,
      })
      throw err
    }
  }

  async postFormData<T>(endpoint: string, formData: FormData): Promise<T> {
    const url = `${this.baseURL}${endpoint}`
    const startTime = Date.now()
    const debugStore = useDebugStore()

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(false),
        body: formData,
      })
      return await this.handleResponse<T>(response, startTime)
    } catch (err) {
      debugStore.addLog({
        method: 'POST',
        url,
        error: err instanceof Error ? err.message : String(err),
        duration: Date.now() - startTime,
      })
      throw err
    }
  }

  base64ToBlob(base64: string, mimeType: string = 'image/jpeg'): Blob {
    const byteCharacters = atob(base64)
    const byteNumbers = new Array(byteCharacters.length)
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i)
    }
    const byteArray = new Uint8Array(byteNumbers)
    return new Blob([byteArray], { type: mimeType })
  }
}

export const httpClient = new HttpClient()

