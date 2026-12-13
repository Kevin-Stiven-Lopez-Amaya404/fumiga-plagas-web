import { Fragment, useState, type FormEvent } from 'react'
import { formatCop, formatDate } from '../../../shared/format'
import { attempt, Input, Notice, Select } from '../../../shared/ui'
import { useAsync } from '../../../shared/useAsync'
import type { BillingGateway } from '../../application/ports'
import { DISPLAY, KIND, METHOD, monthLabel, totals, type IncomeLine, type InvoiceDisplay, type InvoiceView, type PaymentMethod } from '../../domain/billing'

function currentMonth(back = 0): string {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() - back)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** HU-ADM-013: una cuenta de cobro por servicio finalizado, pagos (RN-BIL-02) y trazabilidad del dinero. */
export function BillingPage({ gateway }: { gateway: BillingGateway }) {
  const [tab, setTab] = useState<'invoices' | 'income'>('invoices')
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Facturación</h1>
          <p>Cada servicio finalizado con valor genera su cuenta de cobro. No reemplaza la factura electrónica DIAN (RN-BIL-03).</p>
        </div>
        <div className="row" role="tablist">
          <button role="tab" aria-selected={tab === 'invoices'} className={tab === 'invoices' ? 'btn' : 'btn btn--ghost'} onClick={() => setTab('invoices')}>Cuentas de cobro</button>
          <button role="tab" aria-selected={tab === 'income'} className={tab === 'income' ? 'btn' : 'btn btn--ghost'} onClick={() => setTab('income')}>Ingresos</button>
        </div>
      </div>
      {tab === 'invoices' ? <Invoices gateway={gateway} /> : <Income gateway={gateway} />}
    </>
  )
}

/** Trazabilidad del dinero: facturado por mes del servicio, cobrado por fecha de pago, pendiente de lo facturado. */
function Income({ gateway }: { gateway: BillingGateway }) {
  const [range, setRange] = useState({ from: currentMonth(5), to: currentMonth() })
  const r = useAsync(() => gateway.income(range.from, range.to), [gateway, range.from, range.to])
  const t = r.data?.totals
  return (
    <>
      <Notice msg={r.error ? { ok: false, text: r.error } : null} />
      <div className="card filters">
        <Input id="i-from" label="Desde" type="month" value={range.from} onChange={(e) => e.target.value && setRange({ ...range, from: e.target.value })} />
        <Input id="i-to" label="Hasta" type="month" value={range.to} onChange={(e) => e.target.value && setRange({ ...range, to: e.target.value })} />
      </div>
      <div className="grid3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {[['Servicios cobrados', t ? String(t.services) : '…'], ['Facturado', t ? formatCop(t.invoicedCop) : '…'],
          ['Cobrado', t ? formatCop(t.collectedCop) : '…'], ['Pendiente', t ? formatCop(t.pendingCop) : '…']].map(([label, value]) => (
          <div key={label} className="card"><span className="muted">{label}</span><h2 style={{ margin: '4px 0 0' }}>{value}</h2></div>
        ))}
      </div>
      <IncomeTable title="Por mes" first="Mes" rows={r.data?.byMonth} label={(l) => monthLabel(`${l.key}-01`)} />
      <IncomeTable title="Por tipo de cliente" first="Tipo" rows={r.data?.byKind} label={(l) => KIND[l.key as 'company' | 'person'] ?? l.key} />
      <IncomeTable title="Por cliente" first="Cliente" rows={r.data?.byCustomer} label={(l) => l.label} />
    </>
  )
}

function IncomeTable({ title, first, rows, label }: { title: string; first: string; rows?: IncomeLine[]; label: (l: IncomeLine) => string }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <table className="table">
        <thead><tr><th>{first}</th><th>Servicios</th><th>Facturado</th><th>Cobrado</th><th>Pendiente</th></tr></thead>
        <tbody>
          {!rows && <tr><td colSpan={5} className="muted">Cargando…</td></tr>}
          {rows?.length === 0 && <tr><td colSpan={5} className="muted">Sin movimientos en este rango.</td></tr>}
          {rows?.map((l) => (
            <tr key={l.key}>
              <td>{label(l)}</td><td>{l.services}</td><td>{formatCop(l.invoicedCop)}</td><td>{formatCop(l.collectedCop)}</td>
              <td><strong>{formatCop(l.pendingCop)}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Invoices({ gateway }: { gateway: BillingGateway }) {
  const [period, setPeriod] = useState(currentMonth())
  const [status, setStatus] = useState<InvoiceDisplay | ''>('')
  const list = useAsync(() => gateway.invoices({ period, status }), [gateway, period, status])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [paying, setPaying] = useState<InvoiceView | null>(null)
  const [voiding, setVoiding] = useState<InvoiceView | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const t = totals(list.data ?? [])

  async function finish(r: { ok: boolean; text: string }) {
    setMsg(r)
    if (r.ok) { setPaying(null); setVoiding(null) }
    await list.reload()
  }

  return (
    <>
      <Notice msg={list.error ? { ok: false, text: list.error } : msg} />

      <div className="grid3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {[['Facturado', t.billed], ['Recaudado', t.collected], ['Por cobrar', t.pending], ['Vencido', t.overdue]].map(([label, value]) => (
          <div key={label as string} className="card"><span className="muted">{label}</span><h2 style={{ margin: '4px 0 0' }}>{formatCop(value as number)}</h2></div>
        ))}
      </div>

      <div className="card filters">
        <Input id="b-period" label="Mes del servicio" type="month" value={period} onChange={(e) => setPeriod(e.target.value || currentMonth())} />
        <Select id="b-status" label="Estado" value={status} onChange={(e) => setStatus(e.target.value as InvoiceDisplay | '')}>
          <option value="">Todas</option>
          {Object.entries(DISPLAY).map(([v, d]) => <option key={v} value={v}>{d.label}</option>)}
        </Select>
      </div>

      {paying && <PaymentForm view={paying} onCancel={() => setPaying(null)}
        onSubmit={async (p) => finish(await attempt(() => gateway.pay(paying.invoice.id, p), `Pago registrado en ${paying.invoice.number}`))} />}
      {voiding && (
        <form className="card" onSubmit={async (e) => {
          e.preventDefault()
          const reason = new FormData(e.currentTarget).get('reason') as string
          await finish(await attempt(() => gateway.voidInvoice(voiding.invoice.id, reason), `${voiding.invoice.number} anulada`))
        }}>
          <h2>Anular {voiding.invoice.number}</h2>
          <p className="muted">Solo se anula una cuenta sin pagos. No se puede deshacer. Para cobrar otro valor: anula esta cuenta y corrige el valor en la orden; sale una cuenta nueva.</p>
          <Input id="v-reason" name="reason" label="Motivo *" required />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn--danger">Anular</button>
            <button type="button" className="btn btn--ghost" onClick={() => setVoiding(null)}>Cancelar</button>
          </div>
        </form>
      )}

      <div className="card">
        <table className="table table--wrap">
          <thead><tr><th>Número</th><th>Servicio</th><th>Cliente</th><th>Total</th><th>Pagado</th><th>Saldo</th><th>Vence</th><th>Estado</th><th style={{ width: 230 }}>Acciones</th></tr></thead>
          <tbody>
            {list.loading && <tr><td colSpan={9} className="muted">Cargando…</td></tr>}
            {!list.loading && list.data?.length === 0 && (
              <tr><td colSpan={9} className="muted">No hay cuentas de cobro de {monthLabel(period)}. Se crean solas al finalizar un servicio con valor.</td></tr>
            )}
            {list.data?.map((v) => (
              <Fragment key={v.invoice.id}>
                <tr>
                  <td><strong>{v.invoice.number}</strong><br /><span className="muted">{formatDate(v.invoice.issuedOn)}</span></td>
                  <td>{v.invoice.orderCode ?? <span className="muted">Mensual · {v.invoice.planName}</span>}
                    {v.invoice.orderCode && <><br /><span className="muted">{v.invoice.siteName} · {v.invoice.serviceDate && formatDate(v.invoice.serviceDate)}</span></>}</td>
                  <td>{v.invoice.customerName}<br /><span className="muted">{v.invoice.customerKind === 'person' ? 'C.C.' : 'NIT'} {v.invoice.customerNit}</span></td>
                  <td>{formatCop(v.invoice.totalCop)}<br /><span className="muted">{v.invoice.taxCop ? `IVA ${formatCop(v.invoice.taxCop)}` : 'Sin IVA'}</span></td>
                  <td>{formatCop(v.paidCop)}</td>
                  <td><strong>{formatCop(v.balanceCop)}</strong></td>
                  <td>{formatDate(v.invoice.dueOn)}</td>
                  <td>
                    <span className={`chip ${DISPLAY[v.display].chip}`}>{DISPLAY[v.display].label}</span>
                    {v.invoice.voidReason && <><br /><span className="muted">{v.invoice.voidReason}</span></>}
                  </td>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
                      {(v.display === 'PENDING' || v.display === 'OVERDUE') && <button className="btn btn--sm" onClick={() => setPaying(v)}>Registrar pago</button>}
                      {v.paidCop > 0 && <button className="btn btn--ghost btn--sm" onClick={() => setOpen(open === v.invoice.id ? null : v.invoice.id)}>Pagos</button>}
                      {v.paidCop === 0 && v.display !== 'VOID' && <button className="btn btn--ghost btn--sm" onClick={() => setVoiding(v)}>Anular</button>}
                    </div>
                  </td>
                </tr>
                {open === v.invoice.id && <tr><td colSpan={9}><Payments gateway={gateway} id={v.invoice.id} /></td></tr>}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function Payments({ gateway, id }: { gateway: BillingGateway; id: string }) {
  const { data } = useAsync(() => gateway.invoice(id), [gateway, id])
  if (!data) return <span className="muted">Cargando pagos…</span>
  return (
    <ul style={{ margin: 0 }}>
      {data.payments.map((p) => <li key={p.id}>{formatDate(p.paidOn)} · {formatCop(p.amountCop)} · {METHOD[p.method]}{p.reference ? ` · ref. ${p.reference}` : ''}</li>)}
    </ul>
  )
}

function PaymentForm({ view, onSubmit, onCancel }: {
  view: InvoiceView
  onSubmit: (p: { amountCop: number; paidOn: string; method: PaymentMethod; reference: string }) => void
  onCancel: () => void
}) {
  const today = new Date().toISOString().slice(0, 10)
  const [p, setP] = useState({ amount: String(view.balanceCop), paidOn: today, method: 'TRANSFER' as PaymentMethod, reference: '' })
  const amount = Number(p.amount)
  function submit(e: FormEvent) {
    e.preventDefault()
    onSubmit({ amountCop: amount, paidOn: p.paidOn, method: p.method, reference: p.reference })
  }
  return (
    <form className="card" onSubmit={submit}>
      <h2>Registrar pago · {view.invoice.number}</h2>
      <p className="muted">{view.invoice.customerName}. Saldo: <strong>{formatCop(view.balanceCop)}</strong>. Puede ser un abono parcial.</p>
      <div className="grid3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <Input id="p-amount" label="Valor (COP) *" type="number" min="1" max={view.balanceCop} required value={p.amount} onChange={(e) => setP({ ...p, amount: e.target.value })} />
        <Input id="p-date" label="Fecha del pago *" type="date" max={today} required value={p.paidOn} onChange={(e) => setP({ ...p, paidOn: e.target.value })} />
        <Select id="p-method" label="Medio *" value={p.method} onChange={(e) => setP({ ...p, method: e.target.value as PaymentMethod })}>
          {Object.entries(METHOD).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
        <Input id="p-ref" label="Referencia" value={p.reference} onChange={(e) => setP({ ...p, reference: e.target.value })} placeholder="N.º de transferencia" />
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn" disabled={!(amount > 0 && amount <= view.balanceCop)}>Registrar pago</button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  )
}
