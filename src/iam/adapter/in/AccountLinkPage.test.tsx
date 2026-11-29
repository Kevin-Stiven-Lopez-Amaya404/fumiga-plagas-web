import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { AccountGateway } from '../../application/ports'
import { AccountLinkPage } from './AccountLinkPage'

function open(gateway: AccountGateway) {
  render(<MemoryRouter initialEntries={['/activar/tok1']}><Routes><Route path="/activar/:token" element={<AccountLinkPage gateway={gateway} />} /></Routes></MemoryRouter>)
}

describe('AccountLinkPage (RN-IAM-04)', () => {
  it('activa la cuenta con una clave que cumple la regla', async () => {
    const gateway = {
      forgotPassword: vi.fn(),
      describeLink: vi.fn(async () => ({ purpose: 'INVITE' as const, email: 'laura@fp.co', fullName: 'Laura Prueba' })),
      completeLink: vi.fn(async () => undefined),
    }
    open(gateway)
    expect(await screen.findByText('laura@fp.co')).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Activar mi cuenta' })
    fireEvent.change(screen.getByLabelText('Nueva clave'), { target: { value: 'corta' } })
    expect(button).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Nueva clave'), { target: { value: 'LauraClave2026' } })
    fireEvent.change(screen.getByLabelText('Repite la nueva clave'), { target: { value: 'LauraClave2026' } })
    fireEvent.click(button)
    expect(await screen.findByText('¡Listo!')).toBeInTheDocument()
    expect(gateway.completeLink).toHaveBeenCalledWith('tok1', 'LauraClave2026')
  })

  it('un enlace vencido explica cómo pedir otro', async () => {
    open({ forgotPassword: vi.fn(), completeLink: vi.fn(),
      describeLink: vi.fn(async () => { throw new Error('El enlace no es valido o ya vencio. Pide uno nuevo.') }) })
    expect(await screen.findByRole('alert')).toHaveTextContent('ya vencio')
    expect(screen.queryByLabelText('Nueva clave')).not.toBeInTheDocument()
  })
})
