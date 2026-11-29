import { useState, type FormEvent } from 'react'
import type { UsersGateway } from '../../application/ports'
import { passwordProblem } from '../../domain/users'
import './login.css'

/** ADR-006: quien entra con una clave temporal la cambia antes de usar el portal. */
export function ChangePasswordPage({ gateway, fullName, onDone, onLogout }: {
  gateway: UsersGateway; fullName: string; onDone: () => void; onLogout: () => void
}) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const problem = next ? passwordProblem(next) : null
  const mismatch = confirm && confirm !== next ? 'Las claves no coinciden' : null

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await gateway.changePassword(current, next)
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar la clave')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="login">
      <section className="login__brand" aria-hidden="true">
        <p className="login__badge">Primer ingreso</p>
        <h1>Protege tu acceso</h1>
        <p>Entraste con una clave temporal que te entregó el administrador. Elige una clave propia para continuar.</p>
      </section>
      <section className="login__panel">
        <div className="login__logo">
          <img className="login__mark" src="/logo.png" alt="" />
          <div><strong>Crea tu clave</strong><small>{fullName}</small></div>
        </div>
        <form onSubmit={submit} noValidate>
          <label htmlFor="cp-current">Clave temporal</label>
          <input id="cp-current" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
          <label htmlFor="cp-new">Nueva clave</label>
          <input id="cp-new" type="password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} aria-describedby="cp-rule" />
          <small id="cp-rule" style={{ color: problem ? 'var(--error)' : 'var(--on-surface-variant)' }}>{problem ?? 'Mínimo 10 caracteres, con letras y números.'}</small>
          <label htmlFor="cp-confirm">Repite la nueva clave</label>
          <input id="cp-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          {(mismatch || error) && <p className="login__error" role="alert">{mismatch ?? error}</p>}
          <button type="submit" disabled={saving || !current || !next || !!problem || next !== confirm}>{saving ? 'Guardando…' : 'Guardar y entrar'}</button>
        </form>
        <p className="login__foot"><a href="#" onClick={(e) => { e.preventDefault(); onLogout() }}>Salir</a></p>
      </section>
    </main>
  )
}
