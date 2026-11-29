import { Link, useParams } from 'react-router-dom'
import { formatDate } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { OperationsGateway } from '../../application/ports'
import { daysUntil } from '../../domain/operations'
import { hhmm, ORDER_STATUS } from '../../domain/orders'

const LICENSE = {
  VALID: { label: 'CAP vigente', chip: 'chip--ok' },
  EXPIRING: { label: 'CAP por vencer', chip: 'chip--warn' },
  EXPIRED: { label: 'CAP vencido', chip: 'chip--bad' },
} as const

/** Detalle del tecnico (diseno: "Detalle de técnico"): carne, carga de las proximas 2 semanas y servicios de los ultimos 30 dias. */
export function TechnicianDetailPage({ gateway }: { gateway: OperationsGateway }) {
  const { id = '' } = useParams()
  const techs = useAsync(() => gateway.technicians(), [gateway])
  const today = new Date().toISOString().slice(0, 10)
  const from = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10)
  const to = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10)
  const orders = useAsync(() => gateway.orders({ technicianId: id, from, to }), [gateway, id])

  const t = techs.data?.find((x) => x.technician.id === id)
  if (techs.loading) return <p className="muted">Cargando…</p>
  if (!t) return <p className="alert alert--error" role="alert">{techs.error ?? 'Técnico no encontrado'}</p>

  const list = (orders.data ?? []).filter((o) => o.status !== 'CANCELLED')
  const upcoming = list.filter((o) => o.date >= today && o.status !== 'FINALIZED').sort((a, b) => (a.date + a.slotStart).localeCompare(b.date + b.slotStart))
  const done = list.filter((o) => o.status === 'FINALIZED').sort((a, b) => b.date.localeCompare(a.date))
  const days = t.license ? daysUntil(t.license.expiresOn) : null
  const lic = t.licenseStatus ? LICENSE[t.licenseStatus] : null

  return (
    <>
      <p><Link to="/tecnicos">← Técnicos</Link></p>
      <div className="page-head">
        <div>
          <h1>{t.technician.fullName} <span className="muted">({t.technician.code})</span></h1>
          <p>Zona {t.technician.zone ?? '—'} · capacidad {t.technician.dailyCapacity} servicios/día · {t.technician.email ?? 'sin correo'} · {t.technician.phone ?? 'sin teléfono'}</p>
        </div>
      </div>

      <div className="grid3">
        <div className="card">
          <span className="muted">Carné de aplicador (CAP)</span>
          {lic ? <h2 style={{ margin: '6px 0' }}><span className={`chip ${lic.chip}`}>{lic.label}</span></h2> : <h2><span className="chip chip--bad">Sin CAP</span></h2>}
          {t.license && <p className="muted" style={{ margin: 0 }}>N.º {t.license.number} · {t.license.issuer}<br />Vence {formatDate(t.license.expiresOn)}{days !== null && days >= 0 ? ` (en ${days} días)` : ''}</p>}
          {t.licenseStatus !== 'VALID' && <p className="muted">Sin CAP vigente no se le pueden asignar órdenes (RN-OPS-02). <Link to="/tecnicos">Renovar</Link></p>}
        </div>
        <div className="card"><span className="muted">Próximos 14 días</span><h2 style={{ margin: '6px 0' }}>{upcoming.length} servicio(s)</h2></div>
        <div className="card"><span className="muted">Últimos 30 días</span><h2 style={{ margin: '6px 0' }}>{done.length} finalizado(s)</h2></div>
      </div>

      <div className="card">
        <h2>Agenda próxima</h2>
        <table className="table">
          <thead><tr><th>Fecha y franja</th><th>Orden</th><th>Cliente y sede</th><th>Estado</th></tr></thead>
          <tbody>
            {upcoming.length === 0 && <tr><td colSpan={4} className="muted">Sin servicios asignados. <Link to="/agenda">Asignar en la agenda</Link></td></tr>}
            {upcoming.map((o) => (
              <tr key={o.id}><td>{formatDate(o.date)} · {hhmm(o.slotStart)}–{hhmm(o.slotEnd)}</td><td><Link to={`/ordenes/${o.id}`}>{o.code}</Link></td>
                <td>{o.site.customerName}<br /><span className="muted">{o.site.siteName}</span></td>
                <td><span className={`chip ${ORDER_STATUS[o.status].chip}`}>{ORDER_STATUS[o.status].label}</span></td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>Servicios finalizados (30 días)</h2>
        <table className="table">
          <thead><tr><th>Fecha</th><th>Orden</th><th>Cliente y sede</th><th>Servicio</th></tr></thead>
          <tbody>
            {done.length === 0 && <tr><td colSpan={4} className="muted">Sin servicios finalizados en los últimos 30 días.</td></tr>}
            {done.map((o) => (
              <tr key={o.id}><td>{formatDate(o.date)}</td><td><Link to={`/ordenes/${o.id}`}>{o.code}</Link></td>
                <td>{o.site.customerName}<br /><span className="muted">{o.site.siteName}</span></td><td>{o.serviceType}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
