import { useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatCop } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { CustomersGateway } from '../../application/ports'
import { FREQUENCY_LABEL, normalizeDocument, type CustomerKind } from '../../domain/customers'

interface SiteForm { name: string; address: string; propertyType: string }

/**
 * HU-ADM-003: alta de cliente con sedes y contacto (diseno/export-6/nuevo_cliente). Cobro por servicio (2026-12-13):
 * empresa (NIT) o persona (cedula, p. ej. una casa); IVA segun el cliente; plan y contrato solo si hay contrato fijo.
 */
export function NewCustomerPage({ gateway }: { gateway: CustomersGateway }) {
  const navigate = useNavigate()
  const plans = useAsync(() => gateway.plans(), [gateway])
  const [kind, setKind] = useState<CustomerKind>('COMPANY')
  const [vat, setVat] = useState<boolean | null>(null) // null = lo que corresponde al tipo
  const [hasContract, setHasContract] = useState(false)
  const person = kind === 'PERSON'
  const chargesVat = vat ?? !person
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
    const nit = normalizeDocument(kind, f.nit)
    if (!nit) return setError(person ? 'La cédula debe tener de 5 a 12 dígitos' : 'El NIT debe tener 10 dígitos, por ejemplo 900.123.456-7')
    if (hasContract && f.endsOn <= f.startsOn) return setError('El fin del contrato debe ser posterior al inicio')
    setError(null)
    setSaving(true)
    try {
      const id = await gateway.create({
        kind, nit, chargesVat, legalName: f.legalName, city: f.city, sector: f.sector,
        sites: sites.map((s) => ({ name: s.name, address: s.address, propertyType: s.propertyType || undefined })),
        // persona: el contacto es ella misma si no se escribio otro nombre
        contact: { fullName: f.contactName || f.legalName, role: f.contactRole, email: f.contactEmail, phone: f.contactPhone },
        ...(hasContract ? { planCode: f.planCode, monthlyFeeCop: Number(f.monthlyFee), startsOn: f.startsOn, endsOn: f.endsOn } : {}),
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
        <div><h1>Nuevo cliente</h1><p>Empresa o persona. Cada servicio se cobra con el valor que pongas en su orden.</p></div>
        <div className="row">
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/clientes')}>Cancelar</button>
          <button className="btn" disabled={saving}>{saving ? 'Guardando…' : 'Crear cliente'}</button>
        </div>
      </div>
      {error && <p className="alert alert--error" role="alert">{error}</p>}

      <section className="card">
        <h2>1. Cliente</h2>
        <div className="row" role="radiogroup" aria-label="Tipo de cliente" style={{ marginBottom: 12 }}>
          {([['COMPANY', 'Empresa (NIT)'], ['PERSON', 'Persona (cédula), p. ej. una casa']] as const).map(([k, label]) => (
            <label key={k} className="row" style={{ gap: 6 }}>
              <input type="radio" name="kind" checked={kind === k} onChange={() => { setKind(k); setVat(null) }} /> {label}
            </label>
          ))}
        </div>
        <div className="grid2">
          <Field label={person ? 'Cédula' : 'NIT'} required value={f.nit} onChange={set('nit')} placeholder={person ? '1012345678' : '900.123.456-7'} inputMode={person ? 'numeric' : undefined} />
          <Field label={person ? 'Nombre completo' : 'Razón social'} required value={f.legalName} onChange={set('legalName')} />
          <Field label="Ciudad" required value={f.city} onChange={set('city')} />
          {!person && <Field label="Sector" value={f.sector} onChange={set('sector')} placeholder="Alimentos, logística…" />}
        </div>
        <label className="row" style={{ gap: 6, marginTop: 12 }}>
          <input type="checkbox" checked={chargesVat} onChange={(e) => setVat(e.target.checked)} />
          Cobrar IVA (19 %) en sus cuentas de cobro
        </label>
      </section>

      <section className="card">
        <h2>2. Contacto principal</h2>
        <p className="muted">Recibe los certificados y las alertas.{person ? ' Si es la misma persona, deja el nombre vacío.' : ''}</p>
        <div className="grid2">
          <Field label="Nombre completo" required={!person} value={f.contactName} onChange={set('contactName')} placeholder={person ? f.legalName : undefined} />
          <Field label="Cargo" value={f.contactRole} onChange={set('contactRole')} />
          <Field label="Correo" type="email" required value={f.contactEmail} onChange={set('contactEmail')} />
          <Field label="Celular" value={f.contactPhone} onChange={set('contactPhone')} />
        </div>
      </section>

      <section className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>{person ? '3. Dirección del servicio' : '3. Sedes'}</h2>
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
        <h2>4. Contrato fijo (opcional)</h2>
        <label className="row" style={{ gap: 6 }}>
          <input type="checkbox" checked={hasContract} onChange={(e) => setHasContract(e.target.checked)} />
          Este cliente tiene un contrato con plan y fechas
        </label>
        {hasContract && <div className="grid2" style={{ marginTop: 12 }}>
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
          <Field label="Cuota mensual de referencia (COP)" type="number" min="1" required value={f.monthlyFee} onChange={set('monthlyFee')} />
          <Field label="Inicio del contrato" type="date" required value={f.startsOn} onChange={set('startsOn')} />
          <Field label="Fin del contrato" type="date" required value={f.endsOn} onChange={set('endsOn')} />
        </div>}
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
