import type { ApiResponse } from '@/types'
import { useAppStore } from '@/context/store'

const BASE = ((import.meta.env.VITE_API_URL as string) || 'http://localhost:4000').replace(/\/$/, '')

function rawFetch(path: string, options: RequestInit, token: string | null): Promise<Response> {
  return fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
}

// Un único refresh en vuelo compartido por todas las peticiones concurrentes.
let refreshing: Promise<string | null> | null = null

async function tryRefresh(): Promise<string | null> {
  const { refreshToken } = useAppStore.getState()
  if (!refreshToken) return null
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await rawFetch('/auth/refresh', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        }, null)
        const json = await res.json().catch(() => null)
        if (res.ok && json?.success && json.data) {
          useAppStore.getState().setTokens(json.data.accessToken, json.data.refreshToken)
          return json.data.accessToken as string
        }
      } catch {
        /* ignore */
      }
      return null
    })().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

/**
 * Cliente HTTP que habla con el backend y devuelve siempre un ApiResponse<T>
 * (el backend ya responde con ese contrato). Adjunta el Bearer token y, ante
 * un 401, intenta un refresh una sola vez antes de cerrar la sesión.
 */
export async function http<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const token = useAppStore.getState().accessToken
  try {
    let res = await rawFetch(path, options, token)

    if (res.status === 401 && useAppStore.getState().refreshToken) {
      const newToken = await tryRefresh()
      if (newToken) {
        res = await rawFetch(path, options, newToken)
      } else {
        useAppStore.getState().logout()
      }
    }

    const json = await res.json().catch(() => null)
    if (json && typeof json.success === 'boolean') {
      return json as ApiResponse<T>
    }
    return res.ok
      ? { success: true, data: json as T }
      : { success: false, error: { code: String(res.status), message: res.statusText || 'Error' } }
  } catch (e) {
    return { success: false, error: { code: 'NETWORK', message: e instanceof Error ? e.message : 'Error de conexión' } }
  }
}

/** Construye un query string, omitiendo valores vacíos/nulos. */
export function qs(params: Record<string, unknown>): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}
