import type { Session } from '../domain/session'

/** Puerto de salida: lo implementa adapter/out (HTTP real) o un fake en las pruebas. */
export interface AuthGateway {
  login(email: string, password: string): Promise<Session>
}
