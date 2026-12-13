import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { CustomersGateway } from '../../application/ports'
import type { CustomerSummary } from '../../domain/customers'
import { CustomersPage } from './CustomersPage'

const rows: CustomerSummary[] = [
  { kind: 'COMPANY', id: '1', nit: '900.123.456-7', legalName: 'Empresa Ejemplo S.A.', city: 'Bogota', status: 'ACTIVE', planName: 'Premium Industrial', siteCount: 2 },
  { kind: 'COMPANY', id: '2', nit: '901.345.678-5', legalName: 'Restaurante El Saborazo', city: 'Bogota', status: 'INACTIVE', planName: null, siteCount: 2 },
]

describe('CustomersPage (HU-ADM-004)', () => {
  it('lista clientes con plan y estado, y filtra por estado', async () => {
    const search = vi.fn(async () => rows)
    render(<MemoryRouter><CustomersPage gateway={{ search } as unknown as CustomersGateway} /></MemoryRouter>)

    expect(await screen.findByRole('link', { name: 'Empresa Ejemplo S.A.' })).toHaveAttribute('href', '/clientes/1')
    expect(screen.getByText('Por servicio')).toBeInTheDocument()
    expect(screen.getByText('Inactivo')).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'INACTIVE')
    expect(search).toHaveBeenLastCalledWith({ q: '', status: 'INACTIVE', city: '' })
  })

  it('muestra el error del servidor', async () => {
    const search = vi.fn(async () => { throw new Error('No hay conexión con el servidor') })
    render(<MemoryRouter><CustomersPage gateway={{ search } as unknown as CustomersGateway} /></MemoryRouter>)
    expect(await screen.findByRole('alert')).toHaveTextContent('No hay conexión')
  })
})
