import type { Role } from './session'

export type UserStatus = 'INVITED' | 'ACTIVE' | 'INACTIVE'

export interface UserView {
  id: string
  email: string
  fullName: string
  role: Role
  status: UserStatus
  customerId: string | null
  technicianId: string | null
  siteIds: string[]
  mustChangePassword: boolean
  lastLoginAt: string | null
}

export interface NewUserInput {
  email: string
  fullName: string
  role: Role
  customerId: string | null
  technicianId: string | null
  siteIds: string[]
}

export const ROLE_LABEL: Record<Role, string> = { ADMIN: 'Administrador', TECHNICIAN: 'Técnico', CUSTOMER: 'Cliente' }

/** RN-IAM-05: la misma regla que valida iam-service, para avisar antes de enviar. */
export function passwordProblem(password: string): string | null {
  if (password.length < 10) return 'Debe tener al menos 10 caracteres'
  if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(password) || !/\d/.test(password)) return 'Debe tener letras y números'
  return null
}

/**
 * Como recibe el acceso la persona. Con correo (RN-IAM-04): emailedTo + link (el enlace se muestra por si el correo no llega).
 * Sin correo (ADR-006): temporaryPassword, que se ve una sola vez.
 */
export interface AccessGrant {
  temporaryPassword: string | null
  emailedTo: string | null
  link: string | null
}

/** Enlace del correo (invitacion o restablecer clave). */
export interface LinkInfo {
  purpose: 'INVITE' | 'RESET'
  email: string
  fullName: string
}
