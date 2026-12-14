import { ASPECTS, topToImprove } from '../operations/domain/survey'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { BillingGateway } from '../billing/application/ports'
import { monthLabel, totals } from '../billing/domain/billing'
import type { DocumentsGateway } from '../documents/application/ports'
import { expiresSoon } from '../documents/domain/documents'
import type { OperationsGateway } from '../operations/application/ports'
import type { Dashboard } from '../operations/domain/orders'
import { formatCop, formatDate } from './format'
import { OsmMap } from './OsmMap'
import { useAsync } from './useAsync'
import './dashboard.css'

/**
 * HU-ADM-015: tablero del dia y del mes. Compone tres servicios (operations, documents, billing): si uno falla,
 * su tarjeta lo dice y el resto se sigue viendo.
 */
/** Guia para arrancar: se ve mientras no haya servicios programados en el mes. */
export function FirstSteps({ operations }: { operations: OperationsGateway }) {
  const products = useAsync(() => operations.products(), [operations])
  const hasProducts = (products.data?.length ?? 0) > 0
  const steps: [string, string, string, boolean][] = [
    ['/productos', 'Carga tus productos', 'Con su registro y su lote. El técnico solo puede aplicar lo que esté aquí.', hasProducts],
    ['/clientes', 'Crea tus clientes y sus sedes', 'En cada sede agrega sus estaciones e imprime los códigos QR.', false],
    ['/tecnicos', 'Revisa tus técnicos', 'Cada uno necesita su carné de aplicador vigente.', false],
    ['/ordenes/nueva', 'Programa el primer servicio', 'Elige cliente, sede, fecha y técnico. El valor lo pones en la orden.', false],
  ]
  return (
    <div className="card">
      <h2>Primeros pasos</h2>
      <ol>
        {steps.map(([to, title, hint, done]) => (
          <li key={to} style={{ marginBottom: 8 }}>
            <Link to={to}><strong>{title}</strong></Link>{done && <span className="chip chip--ok" style={{ marginLeft: 6 }}>Listo</span>}
            <br /><span className="muted">{hint}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function DashboardPage({ operations, documents, billing }: {
  operations: OperationsGateway; documents: DocumentsGateway; billing: BillingGateway
}) {
  const ops = useAsync(() => operations.dashboard(), [operations])
  const today = ops.data?.today ?? new Date().toISOString().slice(0, 10)
  const month = today.slice(0, 7)
  const certs = useAsync(() => documents.certificates({ from: `${month}-01` }), [documents, month])
  const invoices = useAsync(() => billing.invoices({ period: month }), [billing, month])
  // RN-DOC-07: mientras no haya correo, los certificados por vencer (30 dias) se avisan aqui
  const expiring = useAsync(async () => (await documents.certificates({})).filter((c) => expiresSoon(c)), [documents])

  const d = ops.data
  const s = d?.todayByStatus ?? {}
  const todayTotal = (s.SCHEDULED ?? 0) + (s.EN_ROUTE ?? 0) + (s.IN_PROGRESS ?? 0) + (s.FINALIZED ?? 0)
  const openAlerts = d ? d.openAlertsBySeverity.HIGH + d.openAlertsBySeverity.MEDIUM + d.openAlertsBySeverity.LOW : 0
  const money = invoices.data ? totals(invoices.data) : null

  return (
    <>
      <div className="page-head">
        <div><h1>Inicio</h1><p>{formatDate(today)} · resumen del día y de {monthLabel(month)}.</p></div>
      </div>
      {ops.error && <p className="alert alert--error" role="alert">No se pudo cargar el resumen: {ops.error}</p>}
      {d && d.monthScheduled === 0 && <FirstSteps operations={operations} />}

      <section className="dash-tiles" aria-label="Indicadores">
        <Tile label="Servicios de hoy" value={d ? `${s.FINALIZED ?? 0} / ${todayTotal}` : '…'} hint="finalizados / programados" to="/agenda" />
        <Tile label="Sin técnico asignado" value={d?.unassignedUpcoming ?? '…'} hint="órdenes próximas" to="/agenda" tone={d?.unassignedUpcoming ? 'warn' : undefined} />
        <Tile label="Alertas abiertas" value={d ? openAlerts : '…'} hint={d ? `${d.openAlertsBySeverity.HIGH} alta(s) · ${d.overdueAlerts} fuera de plazo` : ''}
          to="/alertas" tone={d?.overdueAlerts || d?.openAlertsBySeverity.HIGH ? 'bad' : undefined} />
        <Tile label="Servicios del mes" value={d ? `${d.monthFinalized} / ${d.monthScheduled}` : '…'} hint="finalizados / programados" to="/ordenes" />
        <Tile label="Certificados del mes" value={certs.error ? '—' : certs.data?.length ?? '…'} hint={certs.error ? 'no se pudo cargar' : 'emitidos'} to="/certificados" />
        <Tile label="Por cobrar del mes" value={invoices.error ? '—' : money ? formatCop(money.pending) : '…'}
          hint={invoices.error ? 'no se pudo cargar' : money ? `vencido ${formatCop(money.overdue)}` : ''} to="/facturacion" tone={money?.overdue ? 'bad' : undefined} />
      </section>

      <OnRoute operations={operations} />

      <div className="grid2">
        <div className="card">
          <h2>Técnicos hoy</h2>
          <table className="table">
            <thead><tr><th>Técnico</th><th>Órdenes</th><th>Finalizadas</th><th title="Promedio de las calificaciones de los clientes, últimos 90 días">Calificación</th></tr></thead>
            <tbody>
              {d?.technicians.map((t) => (
                <tr key={t.code}><td>{t.fullName} <span className="muted">({t.code})</span></td><td>{t.orders}</td>
                  <td>{t.orders ? <span className={`chip ${t.finalized === t.orders ? 'chip--ok' : 'chip--warn'}`}>{t.finalized} de {t.orders}</span> : <span className="muted">Libre</span>}</td>
                  <td>{t.rating != null ? <span aria-label={`${t.rating} de 5 estrellas`}>★ {t.rating.toFixed(1)} <span className="muted">({t.ratings})</span></span> : <span className="muted">Sin calificar</span>}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h2>Requiere atención</h2>
          <ul className="dash-list">
            {d?.licenses.map((l) => (
              <li key={l.code}><span className={`chip ${l.expired ? 'chip--bad' : 'chip--warn'}`}>{l.expired ? 'Carné vencido' : 'Carné por vencer'}</span>{' '}
                {l.fullName} · {formatDate(l.expiresOn)} <Link to="/tecnicos">Renovar</Link></li>
            ))}
            {d && d.lowStockProducts > 0 && <li><span className="chip chip--bad">Por agotarse</span> {d.lowStockProducts} producto(s) por debajo del mínimo <Link to="/productos">Ver</Link></li>}
            {d && d.overdueAlerts > 0 && <li><span className="chip chip--bad">Alertas</span> {d.overdueAlerts} fuera de plazo <Link to="/alertas">Atender</Link></li>}
            {expiring.data?.map((c) => (
              <li key={c.id}><span className="chip chip--warn">Certificado por vencer</span> {c.customerName} · {c.siteName} · vence {formatDate(c.validUntil)} <Link to="/certificados">Ver</Link></li>
            ))}
            {d && !d.licenses.length && !d.lowStockProducts && !d.overdueAlerts && !expiring.data?.length && <li className="muted">Nada pendiente. Todo en orden.</li>}
          </ul>
        </div>
      </div>

      {d && <CapturesChart data={lastSixMonths(month, d.captures)} />}
      {d?.uvRanges?.some((r) => r.lamps > 0) && <RangesChart data={d.uvRanges} />}
      <SatisfactionCard operations={operations} />
    </>
  )
}

/** Encuesta de satisfacción (dueño, 2026-12-13): cómo les fue a los clientes y qué piden mejorar. */
function SatisfactionCard({ operations }: { operations: OperationsGateway }) {
  const { data: s, error } = useAsync(() => operations.satisfaction(), [operations])
  if (error) return <div className="card"><h2>Opinión de los clientes</h2><p className="alert alert--error" role="alert">{error}</p></div>
  if (!s) return null
  const top = topToImprove(s)
  return (
    <div className="card">
      <h2 style={{ margin: 0 }}>Opinión de los clientes</h2>
      <span className="muted">Encuestas de los últimos 90 días</span>
      {s.responses === 0 ? <p className="muted">Todavía no hay respuestas. La encuesta llega al cliente por correo y WhatsApp al finalizar.</p> : <>
        <p><strong style={{ fontSize: 22 }}>★ {s.average?.toFixed(1)}</strong> <span className="muted">de 5 · {s.responses} respuesta(s)</span></p>
        <h3>Qué piden mejorar</h3>
        {top.length === 0 ? <p className="muted">Nadie marcó algo por mejorar.</p> : (
          <ul className="dash-list">{top.map((x) => <li key={x.aspect}><span className="chip chip--warn">{x.count}</span> {ASPECTS[x.aspect]}</li>)}</ul>
        )}
        <h3>Últimas respuestas</h3>
        <table className="table">
          <thead><tr><th>Servicio</th><th>Calificación</th><th>Le gustó</th><th>Mejorar</th><th>Comentario</th></tr></thead>
          <tbody>{s.latest.map((r) => (
            <tr key={r.orderCode}>
              <td>{r.orderCode}<br /><span className="muted">{r.customerName}{r.technicianName ? ` · ${r.technicianName}` : ''}</span></td>
              <td aria-label={`${r.stars} de 5`}>{'★'.repeat(r.stars)}</td>
              <td>{r.liked.map((a) => ASPECTS[a]).join(', ') || '—'}</td>
              <td>{r.improve.map((a) => ASPECTS[a]).join(', ') || '—'}</td>
              <td>{r.comment ?? '—'}</td>
            </tr>
          ))}</tbody>
        </table>
      </>}
    </div>
  )
}

/** Seguimiento en vivo: tecnicos en camino o en una sede (la app del tecnico envia su posicion solo durante la visita). */
function OnRoute({ operations }: { operations: OperationsGateway }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  const live = useAsync(() => operations.tracking(), [operations, tick])
  const list = live.data ?? []
  const ago = (iso: string) => Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000))

  return (
    <div className="card">
      <h2 style={{ margin: 0 }}>Técnicos en ruta ahora</h2>
      <span className="muted">Se actualiza cada 30 s · solo mientras la orden va en camino o está en ejecución</span>
      {live.error && <p className="alert alert--error" role="alert">{live.error}</p>}
      {live.data && list.length === 0 && <p className="muted">Ningún técnico está compartiendo su ubicación en este momento.</p>}
      {list.length > 0 && <>
        <OsmMap markers={list.map((p) => ({ id: p.orderId, lat: p.lat, lng: p.lng,
          label: `${p.technicianName} · ${p.status === 'EN_ROUTE' ? 'en camino a' : 'en'} ${p.customerName} (${p.siteName})`,
          tone: p.status === 'EN_ROUTE' ? 'route' : 'site' }))} />
        <ul className="track-list">
          {list.map((p) => (
            <li key={p.orderId}>
              <span className={`chip ${p.status === 'EN_ROUTE' ? 'chip--warn' : 'chip--ok'}`}>{p.status === 'EN_ROUTE' ? 'En camino' : 'En la sede'}</span>
              <strong>{p.technicianName}</strong> → {p.customerName} · {p.siteName}
              <Link to={`/ordenes/${p.orderId}`}>{p.orderCode}</Link>
              <span className="muted">hace {ago(p.recordedAt)} min</span>
            </li>
          ))}
        </ul>
      </>}
    </div>
  )
}

/** Los 6 meses completos (los que no tienen inspecciones van en cero), para que se vea la tendencia y no solo los meses con datos. */
export function lastSixMonths(current: string, data: Dashboard['captures']): Dashboard['captures'] {
  const [y, m] = current.split('-').map(Number)
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 6 + i, 1))
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
    return data.find((x) => x.month === key) ?? { month: key, insects: 0, rodents: 0 }
  })
}

function Tile({ label, value, hint, to, tone }: { label: string; value: string | number; hint: string; to: string; tone?: 'warn' | 'bad' }) {
  return (
    <Link to={to} className={`card dash-tile ${tone ? `dash-tile--${tone}` : ''}`}>
      <span className="muted">{label}</span>
      <strong className="dash-tile__value">{value}</strong>
      <span className="muted">{hint}</span>
    </Link>
  )
}

/** Cliente 2026-12-12: cuántas lámparas cayeron en cada rango de capturas este mes (barras horizontales con su número). */
export function RangesChart({ data }: { data: NonNullable<Dashboard['uvRanges']> }) {
  const max = Math.max(1, ...data.map((r) => r.lamps))
  return (
    <div className="card">
      <h2 style={{ margin: 0 }}>Lámparas UV por rango de capturas</h2>
      <span className="muted">Este mes · cada barra es el número de revisiones de lámpara en ese rango</span>
      <table className="table" style={{ marginTop: 12 }}>
        <tbody>{data.map((r) => (
          <tr key={r.range}>
            <td style={{ width: 140 }}>{r.range === '100+' ? 'Más de 100' : r.range} insectos</td>
            <td><div style={{ height: 14, borderRadius: 4, background: 'var(--primary)', width: `${(r.lamps / max) * 100}%`, minWidth: r.lamps ? 4 : 0 }} /></td>
            <td style={{ width: 60, textAlign: 'right' }}><strong>{r.lamps}</strong></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

/** Una sola serie (insectos capturados por mes): barras finas, sin leyenda, tooltip al pasar el mouse y tabla como alternativa. */
function CapturesChart({ data }: { data: Dashboard['captures'] }) {
  const [hover, setHover] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)
  const max = Math.max(1, ...data.map((m) => m.insects))
  const rodents = data.reduce((sum, m) => sum + m.rodents, 0)
  const W = 640, H = 200, pad = 28, slot = (W - pad) / Math.max(1, data.length), bar = Math.min(28, slot * 0.5)

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div><h2 style={{ margin: 0 }}>Insectos capturados por mes</h2>
          <span className="muted">Lámparas UV y trampas de pegamento · últimos 6 meses · {rodents} roedor(es) capturado(s) en el periodo</span></div>
        <button className="btn btn--ghost btn--sm" onClick={() => setAsTable(!asTable)}>{asTable ? 'Ver gráfico' : 'Ver tabla'}</button>
      </div>
      {data.length === 0 && <p className="muted">Aún no hay inspecciones registradas.</p>}
      {data.length > 0 && asTable && (
        <table className="table"><thead><tr><th>Mes</th><th>Insectos</th><th>Roedores</th></tr></thead>
          <tbody>{data.map((m) => <tr key={m.month}><td>{monthLabel(m.month)}</td><td>{m.insects}</td><td>{m.rodents}</td></tr>)}</tbody></table>
      )}
      {data.length > 0 && !asTable && (
        <svg viewBox={`0 0 ${W} ${H + 24}`} className="dash-chart" role="img" aria-label={`Insectos capturados por mes: ${data.map((m) => `${monthLabel(m.month)} ${m.insects}`).join(', ')}`}>
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={pad} x2={W} y1={H - f * (H - 16)} y2={H - f * (H - 16)} className="dash-chart__grid" />
              <text x={pad - 6} y={H - f * (H - 16) + 4} textAnchor="end" className="dash-chart__axis">{Math.round(f * max)}</text>
            </g>
          ))}
          {data.map((m, i) => {
            const h = (m.insects / max) * (H - 16), x = pad + i * slot + (slot - bar) / 2
            return (
              <g key={m.month} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={pad + i * slot} y={0} width={slot} height={H} fill="transparent" />{/* zona de hover mas grande que la barra */}
                <path d={`M${x},${H} V${H - h + 4} q0,-4 4,-4 h${bar - 8} q4,0 4,4 V${H} Z`} className="dash-chart__bar" />
                <text x={x + bar / 2} y={H + 16} textAnchor="middle" className="dash-chart__axis">{monthLabel(m.month).split(' ')[0].slice(0, 3)}</text>
                {hover === i && (
                  <g>
                    <rect x={Math.min(W - 150, Math.max(0, x + bar / 2 - 75))} y={Math.max(0, H - h - 52)} width={150} height={44} rx={6} className="dash-chart__tip" />
                    <text x={Math.min(W - 75, Math.max(75, x + bar / 2))} y={Math.max(0, H - h - 52) + 18} textAnchor="middle" className="dash-chart__tiptext">{monthLabel(m.month)}</text>
                    <text x={Math.min(W - 75, Math.max(75, x + bar / 2))} y={Math.max(0, H - h - 52) + 35} textAnchor="middle" className="dash-chart__tipvalue">{m.insects} insectos · {m.rodents} roedores</text>
                  </g>
                )}
              </g>
            )
          })}
        </svg>
      )}
    </div>
  )
}
