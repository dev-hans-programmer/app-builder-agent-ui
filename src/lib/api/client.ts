import type { ApiSettings } from '../../types/api'

interface ApiErrorPayload {
  detail?: string | Array<{ loc?: Array<string | number>; msg?: string }>
  error?: { code?: string; message?: string }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const normalizeBaseUrl = (value: string) => value.trim().replace(/\/$/, '')

export const errorMessage = (error: unknown): string => {
  if (error instanceof ApiError || error instanceof Error) return error.message
  return 'Something went wrong. Please try again.'
}

export class ApiClient {
  readonly baseUrl: string
  readonly apiKey: string

  constructor(settings: ApiSettings) {
    this.baseUrl = normalizeBaseUrl(settings.baseUrl)
    this.apiKey = settings.apiKey.trim()
  }

  url(path: string) {
    return `${this.baseUrl}${path}`
  }

  headers(extra?: HeadersInit) {
    const headers = new Headers(extra)
    headers.set('Accept', 'application/json')
    if (this.apiKey) headers.set('X-API-Key', this.apiKey)
    return headers
  }

  async request<T>(path: string, init: RequestInit = {}, acceptedErrorStatuses: number[] = []): Promise<T> {
    const headers = this.headers(init.headers)
    if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')

    const response = await fetch(this.url(path), { ...init, headers })
    const hasJson = response.headers.get('content-type')?.includes('application/json')
    const body = response.status === 204 ? undefined : hasJson ? await response.json() : await response.text()

    if (!response.ok && !acceptedErrorStatuses.includes(response.status)) {
      const payload = (body ?? {}) as ApiErrorPayload
      const validation = Array.isArray(payload.detail)
        ? payload.detail.map((item) => item.msg).filter(Boolean).join(', ')
        : payload.detail
      throw new ApiError(
        payload.error?.message || validation || `Request failed (${response.status})`,
        response.status,
        payload.error?.code,
        body,
      )
    }
    return body as T
  }

  get<T>(path: string, acceptedErrorStatuses?: number[]) {
    return this.request<T>(path, {}, acceptedErrorStatuses)
  }

  post<T>(path: string, payload?: unknown) {
    return this.request<T>(path, { method: 'POST', body: payload === undefined ? undefined : JSON.stringify(payload) })
  }

  patch<T>(path: string, payload: unknown) {
    return this.request<T>(path, { method: 'PATCH', body: JSON.stringify(payload) })
  }

  delete(path: string) {
    return this.request<void>(path, { method: 'DELETE' })
  }

  async download(path: string, filename: string) {
    const response = await fetch(this.url(path), { headers: this.headers() })
    if (!response.ok) {
      let message = `Download failed (${response.status})`
      try {
        const payload = (await response.json()) as ApiErrorPayload
        message = payload.error?.message || (typeof payload.detail === 'string' ? payload.detail : message)
      } catch {
        // The response may not be JSON.
      }
      throw new ApiError(message, response.status)
    }
    const blobUrl = URL.createObjectURL(await response.blob())
    const anchor = document.createElement('a')
    anchor.href = blobUrl
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(blobUrl)
  }
}
