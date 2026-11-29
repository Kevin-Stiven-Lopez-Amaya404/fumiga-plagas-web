import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { BillingGateway } from '../billing/application/ports'
import { DISPLAY, monthLabel } from '../billing/domain/billing'
import type { DocumentsGateway } from '../documents/application/ports'
import { VALIDITY } from '../documents/domain/documents'
import type { OperationsGateway } from '../operations/application/ports'
import { ALERT_STATUS, ORDER_STATUS, SEVERITY } from '../operations/domain/orders'
import { formatCop, formatDate } from './format'
import { useAsync } from './useAsync'

type Tab = 'orders' | 'certificates' | 'alerts' | 'invoices'

/**
 * Historial del cliente en su detalle (diseno: "Detalle de cliente", pestañas). Compone operations, documents y billing:
 * cada pestaña carga de su servicio y, si uno falla, las otras siguen funcionando.
 */
export function CustomerHistory({ customerId, operations, documents, billing }: {
  customerId: string; operations: OperationsGateway; documents: DocumentsGateway; billing: BillingGateway
}) {
  const [tab, setTab] = useState<Tab>('orders')
  const from = new Date(Date.now() - 180 * 86_400_000).toISOString().slice(0, 10)
  const to = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10)
  const orders = useAsync(() => (tab === 'orders' ? operations.orders({ customerId, from, to }) : Promise.resolve(null)), [operations, customerId, tab])
  const certs = useAsync(() => (tab === 'certificates' ? documents.certificates({ customerId }) : Promise.resolve(null)), [documents, customerId, tab])
  const alerts = useAsync(() => (tab === 'alerts' ? operations.alerts({ customerId }) : Promise.resolve(null)), [operations, customerId, tab])
  const invoices = useAsync(() => (tab === 'invoices' ? billing.invoices({ customerId }) : Promise.resolve(null)), [billing, customerId, tab])
  const current = { orders, certificates: certs, alerts, invoices }[tab]

  const TABS: [Tab, string][] = [['orders', 'Servicios'], ['certificates', 'Certificados'], ['alerts', 'Alertas'], ['invoices', 'Facturación']]
  return (
    <section className="card">
      <div className="row" role="tablist" aria-label="Historial del cliente" style={{ marginBottom: 12 }}>
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`btn btn--sm ${tab === k ? '' : 'btn--ghost'}`} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {current.loading && <p className="muted">Cargando…</p>}
      {current.error && <p className="alert alert--error" role="alert">{current.error}</p>}

      {tab === 'orders' && orders.data && (
        <table className="table">
          <thead><tr><th>Orden</th><th>Fecha</th><th>Sede</th><th>Servicio</th><th>Estado</th></tr></thead>
          <tbody>
            {orders.data.length === 0 && <tr><td colSpan={5} className="muted">Sin servicios en los últimos 6 meses ni en los próximos 2.</td></tr>}
            {[...orders.data].sort((a, b) => b.date.localeCompare(a.date)).map((o) => (
              <tr key={o.id}><td><Link to={`/ordenes/${o.id}`}>{o.code}</Link></td><td>{formatDate(o.date)}</td><td>{o.site.siteName}</td>
                <td>{o.serviceType}</td><td><span className={`chip ${ORDER_STATUS[o.status].chip}`}>{ORDER_STATUS[o.status].label}</span></td></tr>
            ))}
          </tbody>
        </table>
      )}
      {tab === 'certificates' && certs.data && (
        <table className="table">
          <thead><tr><th>Número</th><th>Sede</th><th>Servicio</th><th>Vigente hasta</th><th>Estado</th></tr></thead>
          <tbody>
            {certs.data.length === 0 && <tr><td colSpan={5} className="muted">Sin certificados emitidos.</td></tr>}
            {certs.data.map((c) => (
              <tr key={c.id}><td><strong>{c.number}</strong></td><td>{c.siteName}</td><td>{formatDate(c.serviceDate)}</td><td>{formatDate(c.validUntil)}</td>
                <td><span className={`chip ${VALIDITY[c.validity].chip}`}>{VALIDITY[c.validity].label}</span></td></tr>
            ))}
          </tbody>
        </table>
      )}
      {tab === 'alerts' && alerts.data && (
        <table className="table">
          <thead><tr><th>Alerta</th><th>Sede</th><th>Severidad</th><th>Estado</th></tr></thead>
          <tbody>
            {alerts.data.length === 0 && <tr><td colSpan={4} className="muted">Sin alertas.</td></tr>}
            {alerts.data.map(({ alert: a }) => (
              <tr key={a.id}><td><strong>{a.code}</strong> · {a.title}</td><td>{a.siteName}</td>
                <td><span className={`chip ${SEVERITY[a.severity].chip}`}>{SEVERITY[a.severity].label}</span></td>
                <td><span className={`chip ${ALERT_STATUS[a.status].chip}`}>{ALERT_STATUS[a.status].label}</span></td></tr>
            ))}
          </tbody>
        </table>
      )}
      {tab === 'invoices' && invoices.data && (
        <table className="table">
          <thead><tr><th>Número</th><th>Mes</th><th>Total</th><th>Saldo</th><th>Estado</th></tr></thead>
          <tbody>
            {invoices.data.length === 0 && <tr><td colSpan={5} className="muted">Sin cuentas de cobro.</td></tr>}
            {invoices.data.map((v) => (
              <tr key={v.invoice.id}><td><strong>{v.invoice.number}</strong></td><td>{monthLabel(v.invoice.period)}</td><td>{formatCop(v.invoice.totalCop)}</td>
                <td>{formatCop(v.balanceCop)}</td><td><span className={`chip ${DISPLAY[v.display].chip}`}>{DISPLAY[v.display].label}</span></td></tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
