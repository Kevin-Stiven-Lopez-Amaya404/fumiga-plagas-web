import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { formatDate } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { OperationsGateway } from '../../application/ports'
import { addDays, hhmm, ORDER_STATUS, workWeek, type OrderStatus } from '../../domain/orders'

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })

/** HU-ADM-009: ordenes de servicio con filtros (diseno/export-5/rdenes_de_servicio). */
export function OrdersPage({ gateway }: { gateway: OperationsGateway }) {
  const flash = (useLocation().state as { created?: string[] } | null)?.created
  const week = workWeek(today())
  const [from, setFrom] = useState(week[0])
  const [to, setTo] = useState(addDays(week[0], 13))
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [technicianId, setTechnicianId] = useState('')
  const techs = useAsync(() => gateway.technicians(), [gateway])
  const { data, error, loading } = useAsync(() => gateway.orders({ from, to, status, technicianId }), [gateway, from, to, status, technicianId])
  const techName = (id: string | null) => techs.data?.find((t) => t.technician.id === id)?.technician.fullName

  return (
    <>
      <div className="page-head">
        <div><h1>Órdenes de servicio</h1><p>{data?.length ?? 0} órdenes entre {formatDate(from)} y {formatDate(to)}</p></div>
        <Link className="btn" to="/ordenes/nueva">+ Nueva orden</Link>
      </div>
      {flash && <p className="alert alert--ok" role="status">Se crearon {flash.length} orden(es): {flash.join(', ')}</p>}
      <div className="filters">
        <input type="date" aria-label="Desde" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" aria-label="Hasta" value={to} onChange={(e) => setTo(e.target.value)} />
        <select aria-label="Estado" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | '')}>
          <option value="">Todos los estados</option>
          {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((s) => <option key={s} value={s}>{ORDER_STATUS[s].label}</option>)}
        </select>
        <select aria-label="Técnico" value={technicianId} onChange={(e) => setTechnicianId(e.target.value)}>
          <option value="">Todos los técnicos</option>
          {techs.data?.map((t) => <option key={t.technician.id} value={t.technician.id}>{t.technician.fullName}</option>)}
        </select>
      </div>
      {error && <p className="alert alert--error" role="alert">{error}</p>}
      <div className="card">
        <table className="table">
          <thead><tr><th>Orden</th><th>Fecha</th><th style={{ width: '28%' }}>Cliente · sede</th><th>Servicio</th><th>Técnico</th><th>Estado</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="muted">Cargando…</td></tr>}
            {!loading && data?.length === 0 && <tr><td colSpan={6} className="muted">No hay órdenes con estos filtros. Para programar un servicio usa «+ Nueva orden».</td></tr>}
            {!loading && data?.map((o) => (
              <tr key={o.id}>
                <td><Link to={`/ordenes/${o.id}`}>{o.code}</Link></td>
                <td>{formatDate(o.date)}<br /><span className="muted">{hhmm(o.slotStart)}–{hhmm(o.slotEnd)}</span></td>
                <td>{o.site.customerName}<br /><span className="muted">{o.site.siteName}</span></td>
                <td>{o.serviceType}</td>
                <td>{techName(o.technicianId) ?? <span className="chip chip--warn">Sin asignar</span>}</td>
                <td><span className={`chip ${ORDER_STATUS[o.status].chip}`}>{ORDER_STATUS[o.status].label}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
