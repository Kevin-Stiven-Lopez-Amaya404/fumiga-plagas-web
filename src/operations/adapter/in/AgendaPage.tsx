import { useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { formatDate } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { OperationsGateway } from '../../application/ports'
import { licenseBadge } from '../../domain/operations'
import { addDays, hhmm, isPlannable, ORDER_STATUS, workWeek, type ServiceOrder } from '../../domain/orders'

const DAY = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: '2-digit', timeZone: 'UTC' })
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })

/**
 * HU-ADM-010: agenda semanal (lunes a sabado) por tecnico. Se arrastra una orden a otra celda para reasignarla o
 * reprogramarla; el servidor valida CAP vigente y cruces de franja (RN-OPS-02/03) y el error se muestra aqui.
 */
export function AgendaPage({ gateway }: { gateway: OperationsGateway }) {
  const [anchor, setAnchor] = useState(today())
  const days = workWeek(anchor)
  const techs = useAsync(() => gateway.technicians(), [gateway])
  const orders = useAsync(() => gateway.orders({ from: days[0], to: days[5] }), [gateway, days[0]])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [dragging, setDragging] = useState<ServiceOrder | null>(null)

  const active = (orders.data ?? []).filter((o) => o.status !== 'CANCELLED')
  const unassigned = active.filter((o) => !o.technicianId)

  async function moveTo(technicianId: string | null, date: string | null) {
    const o = dragging
    setDragging(null)
    if (!o || (o.technicianId === technicianId && (date === null || o.date === date))) return
    setMsg(null)
    try {
      const moved = await gateway.assign(o.id, { technicianId, ...(date ? { date } : {}) })
      setMsg({ ok: true, text: `${moved.code} ${technicianId ? 'asignada' : 'quedó sin asignar'} · ${formatDate(moved.date)} ${hhmm(moved.slotStart)}` })
      await orders.reload()
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'No se pudo mover la orden' })
    }
  }

  const drop = (technicianId: string | null, date: string | null) => ({
    onDragOver: (e: DragEvent) => { if (dragging) e.preventDefault() },
    onDrop: (e: DragEvent) => { e.preventDefault(); void moveTo(technicianId, date) },
  })

  return (
    <>
      <div className="page-head">
        <div><h1>Agenda semanal</h1><p>Arrastra una orden a otro técnico o día para reasignarla.</p></div>
        <div className="row">
          <button className="btn btn--ghost" aria-label="Semana anterior" onClick={() => setAnchor(addDays(days[0], -7))}>←</button>
          <strong>{formatDate(days[0])} – {formatDate(days[5])}</strong>
          <button className="btn btn--ghost" aria-label="Semana siguiente" onClick={() => setAnchor(addDays(days[0], 7))}>→</button>
          <button className="btn btn--ghost" onClick={() => setAnchor(today())}>Hoy</button>
          <Link className="btn" to="/ordenes/nueva">+ Nueva orden</Link>
        </div>
      </div>
      {msg && <p className={`alert ${msg.ok ? 'alert--ok' : 'alert--error'}`} role="alert">{msg.text}</p>}
      {(orders.error || techs.error) && <p className="alert alert--error" role="alert">{orders.error ?? techs.error}</p>}

      <div className="agenda">
        <aside className="agenda__pool" aria-label="Órdenes sin asignar" {...drop(null, null)}>
          <h2>Sin asignar <span className="chip chip--warn">{unassigned.length}</span></h2>
          {unassigned.map((o) => <Card key={o.id} o={o} onDrag={setDragging} />)}
          {unassigned.length === 0 && <p className="muted">Todo asignado esta semana.</p>}
        </aside>
        <div className="agenda__grid" style={{ gridTemplateColumns: `170px repeat(${days.length}, minmax(0, 1fr))` }}>
          <div className="agenda__head">Técnico</div>
          {days.map((d) => <div key={d} className={`agenda__head ${d === today() ? 'agenda__head--today' : ''}`}>{DAY.format(new Date(d + 'T00:00:00Z'))}</div>)}
          {techs.data?.map((t) => {
            const badge = licenseBadge(t.licenseStatus)
            const mine = active.filter((o) => o.technicianId === t.technician.id)
            return [
              <div key={t.technician.id} className="agenda__tech">
                <strong>{t.technician.fullName}</strong><br />
                <span className="muted">{t.technician.code} · {mine.length} órdenes</span><br />
                <span className={`chip ${badge.chip}`}>{badge.label}</span>
              </div>,
              ...days.map((d) => (
                <div key={t.technician.id + d} className="agenda__cell" data-testid={`cell-${t.technician.code}-${d}`} {...drop(t.technician.id, d)}>
                  {mine.filter((o) => o.date === d).map((o) => <Card key={o.id} o={o} onDrag={setDragging} />)}
                </div>
              )),
            ]
          })}
        </div>
      </div>
    </>
  )
}

function Card({ o, onDrag }: { o: ServiceOrder; onDrag: (o: ServiceOrder | null) => void }) {
  const movable = isPlannable(o)
  return (
    <div className={`agenda__card agenda__card--${o.status.toLowerCase()}`} draggable={movable}
         onDragStart={() => onDrag(o)} onDragEnd={() => onDrag(null)} title={movable ? 'Arrastra para mover' : 'Ya no se puede mover'}>
      <Link to={`/ordenes/${o.id}`}><strong>{o.code}</strong></Link>
      <span>{hhmm(o.slotStart)}–{hhmm(o.slotEnd)}</span>
      <span className="agenda__client">{o.site.customerName}</span>
      <span className="muted">{o.site.siteName}</span>
      {!movable && <span className={`chip ${ORDER_STATUS[o.status].chip}`}>{ORDER_STATUS[o.status].label}</span>}
    </div>
  )
}
