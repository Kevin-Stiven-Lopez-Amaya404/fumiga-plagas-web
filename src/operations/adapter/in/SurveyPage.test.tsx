import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { PublicSurvey } from '../../application/ports'
import { SurveyPage } from './SurveyPage'

const page = (survey: PublicSurvey) => render(<MemoryRouter initialEntries={['/encuesta/o1.firma']}><Routes>
  <Route path="/encuesta/:token" element={<SurveyPage survey={survey} />} /></Routes></MemoryRouter>)

describe('Encuesta del servicio (cliente 2026-12-12)', () => {
  it('el cliente elige estrellas, comenta y envía una sola vez', async () => {
    const answer = vi.fn().mockResolvedValue(undefined)
    page({ get: vi.fn().mockResolvedValue({ orderCode: 'OS-2026-125', customerName: 'Empresa Ejemplo', siteName: 'Bodega 42',
      date: '2026-12-12', technicianName: 'Roberto Mendoza', rated: false }), answer })
    const send = await screen.findByRole('button', { name: 'Enviar calificación' })
    expect(send).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: '4 de 5: Bueno' }))
    fireEvent.change(screen.getByLabelText('Comentario (opcional)'), { target: { value: ' Muy puntual ' } })
    fireEvent.click(send)
    await waitFor(() => expect(answer).toHaveBeenCalledWith('o1.firma', 4, 'Muy puntual'))
    expect(await screen.findByText('¡Gracias por su opinión!')).toBeInTheDocument()
  })

  it('un enlace alterado muestra que no existe', async () => {
    page({ get: vi.fn().mockRejectedValue(new Error('404')), answer: vi.fn() })
    expect(await screen.findByText('No encontramos esta encuesta')).toBeInTheDocument()
  })
})
