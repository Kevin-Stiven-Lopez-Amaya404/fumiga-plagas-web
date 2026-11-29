import type { AccountGateway } from '../../application/ports'
import type { LinkInfo } from '../../domain/users'

async function call<T>(path: string, init?: { method: string; body: unknown }): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/v1/auth${path}`, init && {
      method: init.method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(init.body),
    })
  } catch {
    throw new Error('No hay conexión con el servidor')
  }
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { message?: string } | null
    throw new Error(err?.message ?? 'Error del servidor, intenta de nuevo')
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

export const httpAccountGateway: AccountGateway = {
  forgotPassword: (email) => call('/forgot-password', { method: 'POST', body: { email } }),
  describeLink: (token) => call<LinkInfo>(`/links/${encodeURIComponent(token)}`),
  completeLink: (token, newPassword) => call(`/links/${encodeURIComponent(token)}`, { method: 'POST', body: { newPassword } }),
}
