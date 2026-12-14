// Cliente HTTP comun (plataforma, sin dominio): agrega el JWT y traduce el sobre de error de la API.

export interface ErrorEnvelope {
  code: string
  message: string
  details: string[]
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: string[]

  constructor(status: number, body: ErrorEnvelope) {
    // los codigos de regla (RN-XXX-NN) son internos: no se muestran a quien usa la web
    super((body.details.length ? `${body.message}: ${body.details.join(', ')}` : body.message).replace(/ ?\(RN-[A-Z]+-[\d/]+\)/g, ''))
    this.status = status
    this.code = body.code
    this.details = body.details
  }
}

export type Http = <T>(path: string, init?: { method?: string; body?: unknown }) => Promise<T>

/** onUnauthorized: la sesion vencio o el token es invalido (401) → volver al login. */
export function createHttp(token: string, onUnauthorized: () => void): Http {
  return async function http<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    let res: Response
    try {
      res = await fetch(`/api/v1${path}`, {
        method: init.method ?? 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      })
    } catch {
      throw new Error('No hay conexión con el servidor')
    }
    if (res.status === 401) {
      onUnauthorized()
      throw new Error('Tu sesión expiró. Inicia sesión de nuevo.')
    }
    if (res.status === 204) return undefined as T
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      throw new ApiError(res.status, body ?? { code: 'HTTP_' + res.status, message: `Error del servidor (${res.status})`, details: [] })
    }
    return body as T
  }
}
