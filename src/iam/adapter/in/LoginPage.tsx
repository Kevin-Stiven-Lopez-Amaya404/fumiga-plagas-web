import { useState, type FormEvent } from 'react'
import type { AccountGateway, AuthGateway } from '../../application/ports'
import { useLogin } from '../../application/useLogin'
import type { Session } from '../../domain/session'
import './login.css'

/** Pantalla "Login Administrador" (diseno/export-7/login_administrador). */
export function LoginPage({ gateway, onLogin, account }: { gateway: AuthGateway; onLogin: (s: Session) => void; account?: AccountGateway }) {
  const { submit, error, loading } = useLogin(gateway, onLogin)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // HU-IAM-001: null = login; 'ask' = pedir enlace; 'sent' = enlace pedido
  const [forgot, setForgot] = useState<null | 'ask' | 'sent'>(null)
  const [forgotError, setForgotError] = useState<string | null>(null)

  async function onForgot(e: FormEvent) {
    e.preventDefault()
    setForgotError(null)
    try {
      await account!.forgotPassword(email)
      setForgot('sent')
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'No se pudo enviar el enlace')
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void submit(email, password)
  }

  return (
    <main className="login">
      <section className="login__brand" aria-hidden="true">
        <p className="login__badge">Licencia sanitaria vigente 2026</p>
        <h1>Gestión y trazabilidad sanitaria</h1>
        <p>Control integral de plagas, estación por estación, con certificados verificables.</p>
      </section>

      <section className="login__panel">
        <div className="login__logo">
          <img className="login__mark" src="/logo.png" alt="" />
          <div>
            <strong>Fumiga Plagas</strong>
            <small>Protegemos lo que te importa</small>
          </div>
        </div>
        <h2>Iniciar sesión</h2>
        <p className="login__hint">Portal del administrador</p>

        {forgot === 'sent' && (
          <div role="status">
            <p className="login__hint">Si <strong>{email}</strong> tiene una cuenta activa, te llegará un correo con un enlace para crear una clave nueva. Vence en 1 hora.</p>
            <button type="button" onClick={() => setForgot(null)}>Volver a iniciar sesión</button>
          </div>
        )}
        {forgot === 'ask' && (
          <form onSubmit={onForgot} noValidate>
            <p className="login__hint">Escribe tu correo y te enviamos un enlace para crear una clave nueva.</p>
            <label htmlFor="forgot-email">Correo electrónico</label>
            <input id="forgot-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            {forgotError && <p role="alert" className="login__error">{forgotError}</p>}
            <button type="submit" disabled={!email}>Enviar enlace</button>
            <p className="login__hint"><a href="#" onClick={(e) => { e.preventDefault(); setForgot(null) }}>Volver</a></p>
          </form>
        )}
        {forgot === null && <form onSubmit={onSubmit} noValidate>
          <label htmlFor="email">Correo electrónico</label>
          <input id="email" type="email" autoComplete="username" required
                 value={email} onChange={(e) => setEmail(e.target.value)} />

          <label htmlFor="password">Contraseña</label>
          <input id="password" type="password" autoComplete="current-password" required
                 value={password} onChange={(e) => setPassword(e.target.value)} />

          {error && <p role="alert" className="login__error">{error}</p>}

          <button type="submit" disabled={loading || !email || !password}>
            {loading ? 'Ingresando…' : 'Iniciar sesión'}
          </button>
          {account && <p className="login__hint"><a href="#" onClick={(e) => { e.preventDefault(); setForgot('ask') }}>¿Olvidaste tu clave?</a></p>}
        </form>}
        <p className="login__foot">© 2026 Fumiga Plagas S.A.S.</p>
      </section>
    </main>
  )
}
