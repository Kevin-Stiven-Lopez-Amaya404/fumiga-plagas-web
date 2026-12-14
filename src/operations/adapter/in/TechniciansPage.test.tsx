import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { OperationsGateway } from '../../application/ports'
import type { TechnicianSummary } from '../../domain/operations'
import { TechniciansPage } from './TechniciansPage'

const tech = (code: string, name: string, status: TechnicianSummary['licenseStatus']): TechnicianSummary => ({
  technician: { id: code, code, fullName: name, document: '1', phone: null, email: `${code}@fp.co`, zone: 'Norte', dailyCapacity: 4 },
  license: status ? { id: 'l' + code, number: 'CAP-' + code, issuer: 'SDS', issuedOn: '2024-01-01', expiresOn: '2027-01-01' } : null,
  licenseStatus: status,
})

describe('TechniciansPage (HU-ADM-006)', () => {
  it('marca el estado del CAP de cada técnico', async () => {
    const gateway = { technicians: async () => [tech('TEC-402', 'Roberto Mendoza', 'VALID'), tech('TEC-405', 'Carlos Perez', 'EXPIRING'), tech('TEC-499', 'Sin Carne', null)] }
    render(<MemoryRouter><TechniciansPage gateway={gateway as unknown as OperationsGateway} /></MemoryRouter>)

    const carlos = (await screen.findByText('Carlos Perez')).closest('tr')!
    expect(within(carlos).getByText('Carné por vencer')).toBeInTheDocument()
    expect(within(screen.getByText('Roberto Mendoza').closest('tr')!).getByText('Carné vigente')).toBeInTheDocument()
    expect(within(screen.getByText('Sin Carne').closest('tr')!).getByText('Sin carné')).toBeInTheDocument()
  })
})
