import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { CustomersGateway } from '../../../customers/application/ports'
import { useAsync } from '../../../shared/useAsync'
import type { OperationsGateway } from '../../application/ports'
import { licenseBadge } from '../../domain/operations'
import { RECURRENCE_LABEL, SERVICE_TYPES, type RecurrenceFrequency } from '../../domain/orders'

/** HU-ADM-008: nueva orden con recurrencia (diseno/export-5/nueva_orden_de_servicio). */
export function NewOrderPage({ gateway, customers }: { gateway: OperationsGateway; customers: CustomersGateway }) {
  const navigate = useNavigate()
  const activeCustomers = useAsync(() => customers.search({ status: 'ACTIVE' }), [customers])
  const techs = useAsync(() => gateway.technicians(), [gateway])
  const products = useAsync(() => gateway.products(), [gateway])
  const [customerId, setCustomerId] = useState('')
  const detail = useAsync(() => (customerId ? customers.detail(customerId) : Promise.resolve(null)), [customers, customerId])
  const [types, setTypes] = useState<string[]>([])
  const [f, setF] = useState({ siteId: '', date: '', slotStart: '08:00', slotEnd: '10:00', technicianId: '', until: '', price: '' })
  const [recurrence, setRecurrence] = useState<RecurrenceFrequency>('ONCE')
  const [doses, setDoses] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  // RN-OPS-04: la frecuencia sugerida es la del plan del cliente.
  const planFrequency = detail.data?.plan?.frequency
  function pickCustomer(id: string) {
    setCustomerId(id)
    setF({ ...f, siteId: '' })
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (types.length === 0) return setError('Marca al menos un tipo de servicio')
    setError(null)
    setSaving(true)
    try {
      const created = await gateway.createOrder({
        customerId, siteId: f.siteId, serviceType: SERVICE_TYPES.filter((t) => types.includes(t)).join(', '), date: f.date, slotStart: f.slotStart, slotEnd: f.slotEnd,
        technicianId: f.technicianId || null, recurrence, until: recurrence === 'ONCE' ? null : f.until || null,
        products: Object.entries(doses).map(([productId, dose]) => ({ productId, dose })),
        priceCop: f.price === '' ? null : Number(f.price),
      })
      navigate('/ordenes', { state: { created: created.map((o) => o.code) } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la orden')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="page-head">
        <div><h1>Nueva orden de servicio</h1><p>El alcance son todas las estaciones activas de la sede.</p></div>
        <div className="row">
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/ordenes')}>Cancelar</button>
          <button className="btn" disabled={saving}>{saving ? 'Creando…' : 'Crear y programar'}</button>
        </div>
      </div>
      {error && <p className="alert alert--error" role="alert">{error}</p>}

      <section className="card">
        <h2>1. Cliente y sede</h2>
        <div className="grid2">
          <div className="field"><label htmlFor="o-customer">Cliente *</label>
            <select id="o-customer" required value={customerId} onChange={(e) => pickCustomer(e.target.value)}>
              <option value="">Selecciona un cliente activo</option>
              {activeCustomers.data?.map((c) => <option key={c.id} value={c.id}>{c.legalName} · {c.planName ?? 'sin plan'}</option>)}
            </select></div>
          <div className="field"><label htmlFor="o-site">Sede *</label>
            <select id="o-site" required value={f.siteId} onChange={set('siteId')} disabled={!detail.data}>
              <option value="">Selecciona la sede</option>
              {detail.data?.sites.map(({ site, stationCount }) => (
                <option key={site.id} value={site.id} disabled={stationCount === 0}>{site.name} · {stationCount} estaciones</option>
              ))}
            </select></div>
        </div>
      </section>

      <section className="card">
        <h2>2. Servicio, fecha y técnico</h2>
        <div className="grid3">
          <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}><legend>Tipo de servicio *</legend>
            {SERVICE_TYPES.map((s) => (
              <label key={s} className="row">
                <input type="checkbox" checked={types.includes(s)}
                       onChange={(e) => setTypes(e.target.checked ? [...types, s] : types.filter((t) => t !== s))} /> {s}
              </label>
            ))}
          </fieldset>
          <div className="field"><label htmlFor="o-date">Fecha *</label><input id="o-date" type="date" required value={f.date} onChange={set('date')} /></div>
          <div className="row">
            <div className="field"><label htmlFor="o-start">Desde *</label><input id="o-start" type="time" required value={f.slotStart} onChange={set('slotStart')} /></div>
            <div className="field"><label htmlFor="o-end">Hasta *</label><input id="o-end" type="time" required value={f.slotEnd} onChange={set('slotEnd')} /></div>
          </div>
          <div className="field"><label htmlFor="o-tech">Técnico</label>
            <select id="o-tech" value={f.technicianId} onChange={set('technicianId')}>
              <option value="">Sin asignar (se asigna en la agenda)</option>
              {techs.data?.map((t) => {
                const b = licenseBadge(t.licenseStatus)
                return <option key={t.technician.id} value={t.technician.id} disabled={!b.canWork}>{t.technician.fullName} · {b.label}</option>
              })}
            </select></div>
        </div>
      </section>

      <section className="card">
        <h2>3. Recurrencia</h2>
        {planFrequency && <p className="muted">Plan del cliente: {detail.data?.plan?.name} · {RECURRENCE_LABEL[planFrequency]}. Si no indicas fecha límite, se programa hasta el fin del contrato.</p>}
        {!detail.data?.contract && recurrence !== 'ONCE' && <p className="muted">El cliente no tiene contrato fijo: indica hasta cuándo se repite.</p>}
        <div className="row" role="radiogroup" aria-label="Recurrencia">
          {(Object.keys(RECURRENCE_LABEL) as RecurrenceFrequency[]).map((r) => (
            <label key={r} className="row" style={{ gap: 6 }}>
              <input type="radio" name="recurrence" checked={recurrence === r} onChange={() => setRecurrence(r)} />
              {RECURRENCE_LABEL[r]}{r === planFrequency ? ' (plan)' : ''}
            </label>
          ))}
          {recurrence !== 'ONCE' && (
            <div className="field"><label htmlFor="o-until">Hasta{detail.data?.contract ? '' : ' *'}</label><input id="o-until" type="date" required={!detail.data?.contract} value={f.until} onChange={set('until')} /></div>
          )}
        </div>
      </section>

      <section className="card">
        <h2>4. Productos a aplicar</h2>
        <div className="stack">
          {products.data?.map(({ product: p, usableStock, lowStock }) => (
            <label key={p.id} className="row">
              <input type="checkbox" checked={p.id in doses}
                     onChange={(e) => { const next = { ...doses }; if (e.target.checked) next[p.id] = ''; else delete next[p.id]; setDoses(next) }} />
              <span style={{ minWidth: 280 }}>{p.commercialName} <span className="muted">· {p.registryNumber} · disponible {usableStock} {p.unit}</span>
                {lowStock && <span className="chip chip--bad" style={{ marginLeft: 6 }}>Por agotarse</span>}</span>
              {p.id in doses && <input aria-label={`Dosis de ${p.commercialName}`} placeholder="Dosis (20 g / estación)"
                                       value={doses[p.id]} onChange={(e) => setDoses({ ...doses, [p.id]: e.target.value })} />}
            </label>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>5. Valor del servicio</h2>
        <p className="muted">Antes de IVA. Si se repite, cada visita se cobra con este valor. Se puede poner o corregir después en la orden; el técnico no lo ve.</p>
        <div className="field" style={{ maxWidth: 260 }}>
          <label htmlFor="o-price">Valor (COP)</label>
          <input id="o-price" type="number" min="0" step="1" inputMode="numeric" placeholder="180000" value={f.price} onChange={set('price')} />
        </div>
      </section>
    </form>
  )
}
