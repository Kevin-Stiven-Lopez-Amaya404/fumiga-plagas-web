// Dominio iam en el frontend: puro, sin React ni fetch (code-sena ADR-009 §3).

export type Role = 'ADMIN' | 'TECHNICIAN' | 'CUSTOMER'

export interface Session {
  accessToken: string
  expiresAt: number // epoch ms
  role: Role
  fullName: string
  /** Entro con una clave temporal: debe cambiarla antes de usar el portal (ADR-006). */
  mustChangePassword?: boolean
}

/** El portal web es del administrador; tecnico y cliente usan la app movil. */
export function canUseAdminPortal(role: Role): boolean {
  return role === 'ADMIN'
}

export function isExpired(session: Session, now: number): boolean {
  return now >= session.expiresAt
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Correo o contraseña incorrectos')
  }
}

export class WrongPortalError extends Error {
  constructor() {
    super('Este portal es solo para administradores. Técnicos y clientes ingresan desde la app móvil.')
  }
}
