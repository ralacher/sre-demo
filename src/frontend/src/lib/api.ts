import { getRuntimeConfig } from '../config.ts'

interface RequestOptions extends RequestInit {
  token?: string
}

function buildUrl(path: string) {
  const config = getRuntimeConfig()
  const baseUrl = config.apiBaseUrl || ''

  if (!baseUrl || path.startsWith('http')) {
    return path
  }

  return `${baseUrl.replace(/\/$/, '')}${path}`
}

export async function apiRequest<T = unknown>(path: string, options: RequestOptions = {}) {
  const headers = new Headers(options.headers)
  headers.set('content-type', 'application/json')
  headers.set('x-correlation-id', crypto.randomUUID())

  if (options.token) {
    headers.set('authorization', `Bearer ${options.token}`)
  }

  const response = await fetch(buildUrl(path), {
    ...options,
    headers,
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(text || `Request failed with status ${response.status}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}