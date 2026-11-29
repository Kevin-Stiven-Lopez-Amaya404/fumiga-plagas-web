import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { CustomersGateway } from '../../../customers/application/ports'
import type { OperationsGateway } from '../../../operations/application/ports'
import type { UsersGateway } from '../../application/ports'
import { passwordProblem, type UserView } from '../../domain/users'
import { UsersPage } from './UsersPage'

const user = (over: Partial<UserView>): UserView => ({
  id: 'u1', email: 'juan@fp.co', fullName: 'Juan Ramirez', role: 'ADMIN', status: 'ACTIVE', customerId: null, technicianId: null,
  siteIds: [], mustChangePassword: false, lastLoginAt: null, ...over,
})

describe('UsersPage (HU-ADM-002, ADR-006)', () => {
  it('lista usuarios con su estado y muestra la clave temporal UNA vez al restablecer', async () => {
    const gateway = {
      list: vi.fn(async () => [user({}), user({ id: 'u2', fullName: 'Ana Ruiz', email: 'ana@ee.co', role: 'CUSTOMER', customerId: 'c1', siteIds: ['s1'], mustChangePassword: true })]),
      resetPassword: vi.fn(async () => ({ temporaryPassword: 'TempKey12345', emailedTo: null, link: null })),
    }
    const customers = { search: async () => [{ id: 'c1', legalName: 'Empresa Ejemplo S.A.' }] }
    const operations = { technicians: async () => [] }
    render(<UsersPage gateway={gateway as unknown as UsersGateway} customers={customers as unknown as CustomersGateway}
      operations={operations as unknown as OperationsGateway} />)

    const ana = (await screen.findByText('Ana Ruiz')).closest('tr')!
    expect(within(ana).getByText('Clave temporal')).toBeInTheDocument()
    expect(await within(ana).findByText('Empresa Ejemplo S.A.')).toBeInTheDocument()

    fireEvent.click(within(ana).getByText('Nueva clave'))
    expect(await screen.findByText('TempKey12345')).toBeInTheDocument()
    expect(screen.getByText('No se volverá a mostrar.')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Listo'))
    expect(screen.queryByText('TempKey12345')).not.toBeInTheDocument()
  })

  it('con correo: el invitado aparece como Invitado y al reenviar se ve a quién se envió y el enlace de respaldo', async () => {
    const gateway = {
      list: vi.fn(async () => [user({ status: 'INVITED', fullName: 'Laura Prueba', email: 'laura@fp.co' })]),
      resetPassword: vi.fn(async () => ({ temporaryPassword: null, emailedTo: 'laura@fp.co', link: 'http://x/activar/abc' })),
    }
    render(<UsersPage gateway={gateway as unknown as UsersGateway} customers={{ search: async () => [] } as unknown as CustomersGateway}
      operations={{ technicians: async () => [] } as unknown as OperationsGateway} />)
    const laura = (await screen.findByText('Laura Prueba')).closest('tr')!
    expect(within(laura).getByText('Invitado')).toBeInTheDocument()
    fireEvent.click(within(laura).getByText('Reenviar invitación'))
    expect(await screen.findByText('Invitación enviada')).toBeInTheDocument()
    expect(screen.getByText('http://x/activar/abc')).toBeInTheDocument()
  })
})

describe('passwordProblem (RN-IAM-05)', () => {
  it('pide 10 caracteres con letras y números', () => {
    expect(passwordProblem('corta1')).toMatch(/10 caracteres/)
    expect(passwordProblem('sololetrasaqui')).toMatch(/letras y números/)
    expect(passwordProblem('1234567890')).toMatch(/letras y números/)
    expect(passwordProblem('Fumiga2026segura')).toBeNull()
  })
})
