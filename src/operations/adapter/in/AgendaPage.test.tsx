import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../shared/http'
import type { OperationsGateway } from '../../application/ports'
import type { TechnicianSummary } from '../../domain/operations'
import { workWeek, type ServiceOrder } from '../../domain/orders'
import { AgendaPage } from './AgendaPage'

const days = workWeek(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }))
const tech: TechnicianSummary = {
  technician: { id: 't402', code: 'TEC-402', fullName: 'Roberto Mendoza', document: '1', phone: null, email: null, zone: null, dailyCapacity: 4 },
  license: null, licenseStatus: 'VALID',
}
const order: ServiceOrder = {
  id: 'o128', code: 'OS-2026-128', customerId: 'c', siteId: 's',
  site: { customerName: 'Colegio San Martin', siteName: 'Campus Principal', siteAddress: '', contactName: null, contactPhone: null },
  serviceType: 'Fumigación general', date: days[1], slotStart: '08:00:00', slotEnd: '10:00:00', technicianId: null,
  status: 'SCHEDULED', cancelReason: null, recurrenceGroupId: null, scope: [], plannedProducts: [],
}

function setup(assign: OperationsGateway['assign']) {
  const gateway = { technicians: async () => [tech], orders: async () => [order], assign } as unknown as OperationsGateway
  render(<MemoryRouter><AgendaPage gateway={gateway} /></MemoryRouter>)
}

describe('AgendaPage (HU-ADM-010)', () => {
  it('arrastrar una orden sin asignar a un técnico y día la asigna', async () => {
    const assign = vi.fn(async () => ({ ...order, technicianId: 't402', date: days[2] }))
    setup(assign)
    fireEvent.dragStart(await screen.findByText('OS-2026-128'))
    const cell = await screen.findByTestId(`cell-TEC-402-${days[2]}`)
    fireEvent.dragOver(cell)
    fireEvent.drop(cell)
    expect(assign).toHaveBeenCalledWith('o128', { technicianId: 't402', date: days[2] })
    expect(await screen.findByRole('alert')).toHaveTextContent('OS-2026-128 asignada')
  })

  it('muestra la regla que rechazó el servidor (RN-OPS-02/03)', async () => {
    const assign = vi.fn(async () => {
      throw new ApiError(409, { code: 'OPS_SCHEDULE_OVERLAP', message: 'Roberto Mendoza ya tiene la orden OS-2026-125 de 09:00 a 11:00 (RN-OPS-03)', details: [] })
    })
    setup(assign)
    fireEvent.dragStart(await screen.findByText('OS-2026-128'))
    const cell = await screen.findByTestId(`cell-TEC-402-${days[1]}`)
    fireEvent.drop(cell)
    expect(await screen.findByRole('alert')).toHaveTextContent('ya tiene la orden OS-2026-125')
  })
})
