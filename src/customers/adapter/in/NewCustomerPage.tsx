import { useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatCop } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { CustomersGateway } from '../../application/ports'
import { FREQUENCY_LABEL, normalizeNit } from '../../domain/customers'

interface SiteForm { name: string; address: string; propertyType: string }

/** HU-ADM-003: alta de cliente con sedes, contacto, plan y contrato (diseno/export-6/nuevo_cliente). */
export function NewCustomerPage({ gateway }: { gateway: CustomersGateway }) {
  const navigate = useNavigate()
  const plans = useAsync(() => gateway.plans(), [gateway])
  const [f, setF] = useState({
    nit: '', legalName: '', city: '', sector: '',
    contactName: '', contactRole: '', contactEmail: '', contactPhone: '',
    planCode: '', monthlyFee: '', startsOn: '', endsOn: '',
  })
  const [sites, setSites] = useState<SiteForm[]>([{ name: '', address: '', propertyType: '' }])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const setSite = (i: number, k: keyof SiteForm, v: string) => setSites(sites.map((s, j) => (j === i ? { ...s, [k]: v } : s)))
  const selectedPlan = plans.data?.find((p) => p.code === f.planCode)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const nit = normalizeNit(f.nit)
    if (!nit) return setError('El NIT debe tener 10 dígitos, por ejemplo 900.123.456-7')
    if (f.endsOn <= f.startsOn) return setError('El fin del contrato debe ser posterior al inicio')
    setError(null)
    setSaving(true)
    try {
      const id = await gateway.create({
        nit, legalName: f.legalName, city: f.city, sector: f.sector,
        sites: sites.map((s) => ({ name: s.name, address: s.address, propertyType: s.propertyType || undefined })),
        contact: { fullName: f.contactName, role: f.contactRole, email: f.contactEmail, phone: f.contactPhone },
        planCode: f.planCode, monthlyFeeCop: Number(f.monthlyFee), startsOn: f.startsOn, endsOn: f.endsOn,
      })
      navigate(`/clientes/${id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el cliente')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="page-head">
        <div><h1>Nuevo cliente</h1><p>Datos, sedes, contacto principal y contrato.</p></div>
        <div className="row">
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/clientes')}>Cancelar</button>
          <button className="btn" disabled={saving}>{saving ? 'Guardando…' : 'Crear cliente'}</button>
        </div>
      </div>
      {error && <p className="alert alert--error" role="alert">{error}</p>}

      <section className="card">
        <h2>1. Empresa</h2>
        <div className="grid2">
          <Field label="NIT" required value={f.nit} onChange={set('nit')} placeholder="900.123.456-7" />
          <Field label="Razón social" required value={f.legalName} onChange={set('legalName')} />
          <Field label="Ciudad" required value={f.city} onChange={set('city')} />
          <Field label="Sector" value={f.sector} onChange={set('sector')} placeholder="Alimentos, logística…" />
        </div>
      </section>

      <section className="card">
        <h2>2. Contacto principal</h2>
        <p className="muted">Recibe los certificados y las alertas.</p>
        <div className="grid2">
          <Field label="Nombre completo" required value={f.contactName} onChange={set('contactName')} />
          <Field label="Cargo" value={f.contactRole} onChange={set('contactRole')} />
          <Field label="Correo" type="email" required value={f.contactEmail} onChange={set('contactEmail')} />
          <Field label="Celular" value={f.contactPhone} onChange={set('contactPhone')} />
        </div>
      </section>

      <section className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>3. Sedes</h2>
          <button type="button" className="btn btn--ghost btn--sm"
                  onClick={() => setSites([...sites, { name: '', address: '', propertyType: '' }])}>+ Añadir sede</button>
        </div>
        <div className="stack">
          {sites.map((s, i) => (
            <div key={i} className="grid3">
              <Field label={`Sede ${i + 1}: nombre`} required value={s.name} onChange={(e) => setSite(i, 'name', e.target.value)} />
              <Field label="Dirección" required value={s.address} onChange={(e) => setSite(i, 'address', e.target.value)} />
              <div className="row" style={{ alignItems: 'flex-end' }}>
                <Field label="Tipo de predio" value={s.propertyType} onChange={(e) => setSite(i, 'propertyType', e.target.value)} />
                {sites.length > 1 && (
                  <button type="button" className="btn btn--ghost btn--sm" aria-label={`Quitar sede ${i + 1}`}
                          onClick={() => setSites(sites.filter((_, j) => j !== i))}>Quitar</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>4. Plan y contrato</h2>
        <div className="grid2">
          <div className="field">
            <label htmlFor="plan">Plan *</label>
            <select id="plan" required value={f.planCode} onChange={set('planCode')}>
              <option value="">Selecciona un plan</option>
              {plans.data?.map((p) => (
                <option key={p.code} value={p.code}>{p.name} · {FREQUENCY_LABEL[p.frequency]} · certificado {p.certificateValidityDays} días</option>
              ))}
            </select>
            {selectedPlan && <small className="muted">Referencia por sede: {formatCop(selectedPlan.baseFeeCop)} / mes</small>}
          </div>
          <Field label="Cuota mensual acordada (COP)" type="number" min="1" required value={f.monthlyFee} onChange={set('monthlyFee')} />
          <Field label="Inicio del contrato" type="date" required value={f.startsOn} onChange={set('startsOn')} />
          <Field label="Fin del contrato" type="date" required value={f.endsOn} onChange={set('endsOn')} />
        </div>
      </section>
    </form>
  )
}

function Field({ label, required, ...input }: { label: string; required?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return (
    <div className="field">
      <label htmlFor={id}>{label}{required ? ' *' : ''}</label>
      <input id={id} required={required} {...input} />
    </div>
  )
}
