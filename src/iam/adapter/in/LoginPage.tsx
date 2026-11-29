import { useState, type FormEvent } from 'react'
import type { AuthGateway } from '../../application/ports'
import { useLogin } from '../../application/useLogin'
import type { Session } from '../../domain/session'
import './login.css'

/** Pantalla "Login Administrador" (diseno/export-7/login_administrador). */
export function LoginPage({ gateway, onLogin }: { gateway: AuthGateway; onLogin: (s: Session) => void }) {
  const { submit, error, loading } = useLogin(gateway, onLogin)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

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
          <span className="login__mark">FP</span>
          <div>
            <strong>Fumiga Plagas</strong>
            <small>Protegemos lo que te importa</small>
          </div>
        </div>
        <h2>Iniciar sesión</h2>
        <p className="login__hint">Portal del administrador</p>

        <form onSubmit={onSubmit} noValidate>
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
        </form>
        <p className="login__foot">© 2026 Fumiga Plagas S.A.S.</p>
      </section>
    </main>
  )
}
