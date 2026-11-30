import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAsync } from '../../../shared/useAsync'
import type { AccountGateway } from '../../application/ports'
import { passwordProblem } from '../../domain/users'
import './login.css'

/** RN-IAM-04 / HU-IAM-001: la persona abre el enlace del correo y crea (o cambia) su clave. Pagina publica. */
export function AccountLinkPage({ gateway }: { gateway: AccountGateway }) {
  const { token = '' } = useParams()
  const link = useAsync(() => gateway.describeLink(token), [gateway, token])
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const problem = next ? passwordProblem(next) : null
  const mismatch = confirm && confirm !== next ? 'Las claves no coinciden' : null
  const invite = link.data?.purpose === 'INVITE'

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await gateway.completeLink(token, next)
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la clave')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="login">
      <section className="login__brand" aria-hidden="true">
        <p className="login__badge">{invite ? 'Bienvenida' : 'Recuperar acceso'}</p>
        <h1>{invite ? 'Activa tu cuenta' : 'Elige una clave nueva'}</h1>
        <p>Tu clave es personal: no la compartas. Fumiplagas Institucionales nunca te la pedirá por correo ni por teléfono.</p>
      </section>
      <section className="login__panel">
        <div className="login__logo">
          <img className="login__mark" src="/logo.png" alt="" />
          <div><strong>{invite ? 'Crea tu clave' : 'Cambia tu clave'}</strong><small>{link.data?.fullName ?? 'Fumiplagas Institucionales'}</small></div>
        </div>

        {link.loading && <p>Revisando el enlace…</p>}
        {link.error && (
          <>
            <p className="login__error" role="alert">{link.error}</p>
            <p className="login__hint"><Link to="/">Ir a iniciar sesión</Link> y usar “¿Olvidaste tu clave?” para pedir uno nuevo.</p>
          </>
        )}
        {done && (
          <div role="status">
            <h2>¡Listo!</h2>
            <p className="login__hint">Ya puedes entrar con <strong>{link.data?.email}</strong> y tu nueva clave, en el portal web o en la app móvil.</p>
            <Link className="login__link" to="/">Iniciar sesión</Link>
          </div>
        )}
        {link.data && !done && (
          <form onSubmit={submit} noValidate>
            <p className="login__hint">Cuenta: <strong>{link.data.email}</strong></p>
            <label htmlFor="al-new">Nueva clave</label>
            <input id="al-new" type="password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} aria-describedby="al-rule" />
            <small id="al-rule" style={{ color: problem ? 'var(--error)' : 'var(--on-surface-variant)' }}>{problem ?? 'Mínimo 10 caracteres, con letras y números.'}</small>
            <label htmlFor="al-confirm">Repite la nueva clave</label>
            <input id="al-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            {(mismatch || error) && <p className="login__error" role="alert">{mismatch ?? error}</p>}
            <button type="submit" disabled={saving || !next || !!problem || next !== confirm}>{saving ? 'Guardando…' : invite ? 'Activar mi cuenta' : 'Guardar clave'}</button>
          </form>
        )}
        <p className="login__foot">© 2026 Fumiplagas Institucionales</p>
      </section>
    </main>
  )
}
