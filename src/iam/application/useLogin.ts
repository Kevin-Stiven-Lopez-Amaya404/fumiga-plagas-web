import { useState } from 'react'
import { canUseAdminPortal, WrongPortalError, type Session } from '../domain/session'
import type { AuthGateway } from './ports'

/** Caso de uso HU-ADM-001: iniciar sesion en el portal del administrador. */
export function useLogin(gateway: AuthGateway, onSuccess: (s: Session) => void) {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit(email: string, password: string) {
    setError(null)
    setLoading(true)
    try {
      const session = await gateway.login(email.trim(), password)
      if (!canUseAdminPortal(session.role)) throw new WrongPortalError()
      onSuccess(session)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return { submit, error, loading }
}
