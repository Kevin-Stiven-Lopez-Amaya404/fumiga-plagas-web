import type { AuthGateway } from '../../application/ports'
import { InvalidCredentialsError, type Role, type Session } from '../../domain/session'

// DTO segun fumiga-plagas-contracts/openapi/iam.yaml (LoginResponse).
// shortcut: tipo escrito a mano; cuando haya mas endpoints, generarlo con openapi-typescript.
interface LoginResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  role: Role
  fullName: string
  mustChangePassword: boolean
}

export const httpAuthGateway: AuthGateway = {
  async login(email, password) {
    let res: Response
    try {
      res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
    } catch {
      throw new Error('No hay conexión con el servidor')
    }
    if (res.status === 401 || res.status === 400) throw new InvalidCredentialsError()
    if (!res.ok) throw new Error('Error del servidor, intenta de nuevo')
    const body = (await res.json()) as LoginResponse
    const session: Session = {
      accessToken: body.accessToken,
      expiresAt: Date.now() + body.expiresIn * 1000,
      role: body.role,
      fullName: body.fullName,
      mustChangePassword: body.mustChangePassword,
    }
    return session
  },
}
