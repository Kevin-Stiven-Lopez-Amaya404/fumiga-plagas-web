import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { formatDate } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { PublicSurvey } from '../../application/ports'
import { ASPECTS, toggle, type Aspect } from '../../domain/survey'
import '../../../shared/admin.css'
import '../../../documents/adapter/in/verify.css'

const LABEL = ['', 'Muy malo', 'Malo', 'Regular', 'Bueno', 'Excelente']

/** Cliente 2026-12-12: encuesta del servicio. Llega por correo y por WhatsApp; pagina publica, sin sesion, una respuesta por servicio. */
export function SurveyPage({ survey }: { survey: PublicSurvey }) {
  const { token = '' } = useParams()
  const { data, error, loading } = useAsync(() => survey.get(token), [survey, token])
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [liked, setLiked] = useState<Aspect[]>([])
  const [improve, setImprove] = useState<Aspect[]>([])
  const [sent, setSent] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  async function send(e: FormEvent) {
    e.preventDefault()
    setSendError(null)
    try { await survey.answer(token, { stars, comment: comment.trim(), liked, improve }); setSent(true) } catch (err) { setSendError(err instanceof Error ? err.message : 'Error') }
  }

  return (
    <main className="verify">
      <div className="verify__card">
        <p className="verify__brand"><img className="verify__mark" src="/logo.png" alt="" /> Encuesta del servicio</p>
        {loading && <p>Cargando…</p>}
        {error && (
          <div className="verify__state verify__state--bad" role="alert">
            <h1>No encontramos esta encuesta</h1>
            <p>El enlace está incompleto o el servicio aún no ha terminado.</p>
          </div>
        )}
        {data && (sent || data.rated) && (
          <div className="verify__state verify__state--ok" role="status">
            <h1>¡Gracias por su opinión!</h1>
            <p>{sent ? 'Recibimos su calificación.' : 'Este servicio ya fue calificado.'}</p>
          </div>
        )}
        {data && !sent && !data.rated && (
          <form onSubmit={send}>
            <dl className="verify__data">
              <dt>Servicio</dt><dd>{data.orderCode} · {formatDate(data.date)}</dd>
              <dt>Cliente</dt><dd>{data.customerName} · {data.siteName}</dd>
              {data.technicianName && <><dt>Técnico</dt><dd>{data.technicianName}</dd></>}
            </dl>
            <fieldset style={{ border: 0, padding: 0, margin: '16px 0' }}>
              <legend><strong>¿Cómo califica el servicio?</strong></legend>
              <div role="radiogroup" aria-label="Calificación" style={{ display: 'flex', gap: 4, fontSize: 36 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} de 5: ${LABEL[n]}`}
                    onClick={() => setStars(n)}
                    style={{ background: 'none', border: 0, cursor: 'pointer', color: n <= stars ? '#f5a623' : '#c4d1dc', fontSize: 36, padding: 4 }}>★</button>
                ))}
              </div>
              <p className="muted" aria-live="polite">{stars ? LABEL[stars] : 'Toque una estrella'}</p>
            </fieldset>
            <AspectPicker legend="¿Qué le gustó del servicio?" value={liked} onChange={setLiked} />
            <AspectPicker legend="¿Qué podemos mejorar?" value={improve} onChange={setImprove} />
            <div className="field">
              <label htmlFor="sv-comment">¿Algo más que quiera contarnos? (opcional)</label>
              <textarea id="sv-comment" maxLength={500} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} style={{ width: '100%' }} />
            </div>
            {sendError && <p className="alert alert--error" role="alert">{sendError}</p>}
            <button className="btn" disabled={!stars} style={{ marginTop: 12 }}>Enviar calificación</button>
          </form>
        )}
        <p className="verify__foot">Fumiplagas Institucionales · su respuesta llega a la administración.</p>
      </div>
    </main>
  )
}

function AspectPicker({ legend, value, onChange }: { legend: string; value: Aspect[]; onChange: (v: Aspect[]) => void }) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: '0 0 14px' }}>
      <legend><strong>{legend}</strong> <span className="muted">(puede marcar varios)</span></legend>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
        {(Object.keys(ASPECTS) as Aspect[]).map((a) => (
          <label key={a} className={`chip ${value.includes(a) ? 'chip--ok' : ''}`} style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={value.includes(a)} onChange={() => onChange(toggle(value, a))} style={{ marginRight: 6 }} />
            {ASPECTS[a]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
