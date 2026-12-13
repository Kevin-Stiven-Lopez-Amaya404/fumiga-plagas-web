import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { StationsPage } from './StationsPage'
import type { CustomersGateway } from '../../application/ports'
import type { Station } from '../../domain/customers'

const st = (code: string, zone: string | null): Station =>
  ({ id: code, siteId: 's1', type: 'UV', code, zone, locationDetail: null, qrCode: `FP-${code}`, status: 'ACTIVE', mapX: null, mapY: null }) as Station

describe('Estaciones por zona (cliente 2026-12-12)', () => {
  it('agrupa por zona y crea N estaciones de golpe', async () => {
    const addStations = vi.fn().mockResolvedValue([])
    const gateway = {
      stations: vi.fn().mockResolvedValue([st('UV-02', 'Cocina'), st('EC-01', null), st('UV-01', 'Bodega')]),
      floorPlanUrl: vi.fn().mockResolvedValue(null), addStations, addStation: vi.fn(),
    } as unknown as CustomersGateway
    render(<MemoryRouter initialEntries={['/sedes/s1/estaciones']}><Routes>
      <Route path="/sedes/:siteId/estaciones" element={<StationsPage gateway={gateway} />} /></Routes></MemoryRouter>)

    const headers = await screen.findAllByRole('columnheader', { name: /estaciones$/ })
    expect(headers.map((h) => h.textContent)).toEqual(['Bodega · 1 estaciones', 'Cocina · 1 estaciones', 'Sin zona · 1 estaciones'])

    fireEvent.change(screen.getByLabelText('Zona (nueva o existente)'), { target: { value: 'Bodega' } })
    fireEvent.change(screen.getByLabelText('Tipo'), { target: { value: 'UV' } })
    fireEvent.change(screen.getByLabelText('Cantidad'), { target: { value: '7' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar 7 estaciones' }))
    await waitFor(() => expect(addStations).toHaveBeenCalledWith('s1', { type: 'UV', zone: 'Bodega', quantity: 7 }))
  })
})
