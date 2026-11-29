import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { InvalidCredentialsError, type Session } from '../../domain/session'
import { LoginPage } from './LoginPage'

const session = (role: Session['role']): Session =>
  ({ accessToken: 't', expiresAt: Date.now() + 1000, role, fullName: 'Juan Ramirez' })

async function fillAndSubmit() {
  await userEvent.type(screen.getByLabelText('Correo electrónico'), 'juan.ramirez@fumigaplagas.co')
  await userEvent.type(screen.getByLabelText('Contraseña'), 'clave')
  await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
}

describe('LoginPage (HU-ADM-001)', () => {
  it('un administrador entra', async () => {
    const onLogin = vi.fn()
    render(<LoginPage gateway={{ login: async () => session('ADMIN') }} onLogin={onLogin} />)
    await fillAndSubmit()
    expect(onLogin).toHaveBeenCalledWith(expect.objectContaining({ role: 'ADMIN' }))
  })

  it('un técnico no entra al portal web', async () => {
    const onLogin = vi.fn()
    render(<LoginPage gateway={{ login: async () => session('TECHNICIAN') }} onLogin={onLogin} />)
    await fillAndSubmit()
    expect(onLogin).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('solo para administradores')
  })

  it('muestra el error de credenciales', async () => {
    render(<LoginPage gateway={{ login: async () => { throw new InvalidCredentialsError() } }} onLogin={vi.fn()} />)
    await fillAndSubmit()
    expect(screen.getByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos')
  })

  it('el botón está deshabilitado sin datos', () => {
    render(<LoginPage gateway={{ login: vi.fn() }} onLogin={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeDisabled()
  })
})
