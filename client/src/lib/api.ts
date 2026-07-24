export const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

interface ApiErrorShape {
  message?: string
}

async function parseError(response: Response) {
  const payload = (await response.json().catch(() => ({}))) as ApiErrorShape
  return new Error(payload.message ?? 'Something went wrong')
}

export async function requestJson<T>(path: string, options: RequestInit = {}, token?: string | null) {
  const headers = new Headers(options.headers)

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const hasFormDataBody = typeof FormData !== 'undefined' && options.body instanceof FormData
  if (options.body && !hasFormDataBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    throw await parseError(response)
  }

  return (await response.json()) as T
}
