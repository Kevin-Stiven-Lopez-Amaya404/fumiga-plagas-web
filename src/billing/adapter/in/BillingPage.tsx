import { Fragment, useState, type FormEvent } from 'react'
import { formatCop, formatDate } from '../../../shared/format'
import { attempt, Input, Notice, Select } from '../../../shared/ui'
import { useAsync } from '../../../shared/useAsync'
import type { BillingGateway } from '../../application/ports'
import { DISPLAY, METHOD, monthLabel, totals, type InvoiceDisplay, type InvoiceView, type PaymentMethod } from '../../domain/billing'

function currentMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** HU-ADM-013: cuentas de cobro mensuales por contrato (RN-BIL-01), pagos y cartera (RN-BIL-02). */
export function BillingPage({ gateway }: { gateway: BillingGateway }) {
  const [period, setPeriod] = useState(currentMonth())
  const [status, setStatus] = useState<InvoiceDisplay | ''>('')
  const list = useAsync(() => gateway.invoices({ period, status }), [gateway, period, status])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [paying, setPaying] = useState<InvoiceView | null>(null)
  const [voiding, setVoiding] = useState<InvoiceView | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const t = totals(list.data ?? [])

  async function generate() {
    setMsg(null)
    try {
      const r = await gateway.generate(period)
      setMsg({ ok: true, text: r.created
        ? `Se generaron ${r.created} cuentas de cobro de ${monthLabel(period)} (${r.numbers.join(', ')}).${r.skipped.length ? ` Omitidas: ${r.skipped.join('; ')}.` : ''}`
        : `No había nada nuevo para facturar en ${monthLabel(period)}. ${r.skipped.join('; ')}` })
      await list.reload()
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'No se pudo generar' })
    }
  }

  async function finish(r: { ok: boolean; text: string }) {
    setMsg(r)
    if (r.ok) { setPaying(null); setVoiding(null) }
    await list.reload()
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Facturación</h1>
          <p>Cuentas de cobro mensuales por contrato. No reemplaza la factura electrónica DIAN (fase posterior, RN-BIL-03).</p>
        </div>
        <button className="btn" onClick={() => void generate()}>Generar cuentas de {monthLabel(period)}</button>
      </div>
      <Notice msg={list.error ? { ok: false, text: list.error } : msg} />

      <div className="grid3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {[['Facturado', t.billed], ['Recaudado', t.collected], ['Por cobrar', t.pending], ['Vencido', t.overdue]].map(([label, value]) => (
          <div key={label as string} className="card"><span className="muted">{label}</span><h2 style={{ margin: '4px 0 0' }}>{formatCop(value as number)}</h2></div>
        ))}
      </div>

      <div className="card filters">
        <Input id="b-period" label="Mes" type="month" value={period} onChange={(e) => setPeriod(e.target.value || currentMonth())} />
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
          <p className="muted">Solo se anula una cuenta sin pagos. No se puede deshacer; si hace falta, se vuelve a generar el mes.</p>
          <Input id="v-reason" name="reason" label="Motivo *" required />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn--danger">Anular</button>
            <button type="button" className="btn btn--ghost" onClick={() => setVoiding(null)}>Cancelar</button>
          </div>
        </form>
      )}

      <div className="card">
        <table className="table">
          <thead><tr><th>Número</th><th>Cliente</th><th>Total</th><th>Pagado</th><th>Saldo</th><th>Vence</th><th>Estado</th><th style={{ width: 230 }}>Acciones</th></tr></thead>
          <tbody>
            {list.loading && <tr><td colSpan={8} className="muted">Cargando…</td></tr>}
            {!list.loading && list.data?.length === 0 && (
              <tr><td colSpan={8} className="muted">No hay cuentas de cobro de {monthLabel(period)}. Usa “Generar cuentas”.</td></tr>
            )}
            {list.data?.map((v) => (
              <Fragment key={v.invoice.id}>
                <tr>
                  <td><strong>{v.invoice.number}</strong><br /><span className="muted">{monthLabel(v.invoice.period)}</span></td>
                  <td>{v.invoice.customerName}<br /><span className="muted">NIT {v.invoice.customerNit} · {v.invoice.planName ?? 'sin plan'}</span></td>
                  <td>{formatCop(v.invoice.totalCop)}<br /><span className="muted">IVA {formatCop(v.invoice.taxCop)}</span></td>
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
                {open === v.invoice.id && <tr><td colSpan={8}><Payments gateway={gateway} id={v.invoice.id} /></td></tr>}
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
