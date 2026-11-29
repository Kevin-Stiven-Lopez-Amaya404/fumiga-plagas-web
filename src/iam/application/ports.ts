import type { Session } from '../domain/session'
import type { AccessGrant, LinkInfo, NewUserInput, UserView } from '../domain/users'

/** Puerto de salida: lo implementa adapter/out (HTTP real) o un fake en las pruebas. */
export interface AuthGateway {
  login(email: string, password: string): Promise<Session>
}

/** HU-ADM-002 (usuarios y accesos, ADR-006) y cambio de la propia clave. */
export interface UsersGateway {
  list(): Promise<UserView[]>
  create(input: NewUserInput): Promise<{ user: UserView } & AccessGrant>
  activate(id: string): Promise<void>
  deactivate(id: string): Promise<void>
  resetPassword(id: string): Promise<AccessGrant>
  setSites(id: string, siteIds: string[]): Promise<void>
  changePassword(currentPassword: string, newPassword: string): Promise<void>
}

/** Rutas publicas de la cuenta (HU-IAM-001, RN-IAM-04): sin sesion. */
export interface AccountGateway {
  forgotPassword(email: string): Promise<void>
  describeLink(token: string): Promise<LinkInfo>
  completeLink(token: string, newPassword: string): Promise<void>
}
