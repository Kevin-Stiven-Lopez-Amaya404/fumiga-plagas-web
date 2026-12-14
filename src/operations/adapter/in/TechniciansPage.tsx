import { useState, type ComponentProps, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { formatDate } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { LicenseInput, OperationsGateway } from '../../application/ports'
import { daysUntil, licenseBadge, type TechnicianSummary } from '../../domain/operations'

const EMPTY_LICENSE: LicenseInput = { number: '', issuer: '', issuedOn: '', expiresOn: '' }

/** HU-ADM-006: tecnicos y su CAP (diseno/export-5/t_cnicos, export-7/nuevo_t_cnico). */
export function TechniciansPage({ gateway }: { gateway: OperationsGateway }) {
  const { data, error, loading, reload } = useAsync(() => gateway.technicians(), [gateway])
  const [showForm, setShowForm] = useState(false)
  const [renewing, setRenewing] = useState<TechnicianSummary | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function run(action: () => Promise<unknown>, ok: string) {
    setMsg(null)
    try { await action(); setMsg({ ok: true, text: ok }); setShowForm(false); setRenewing(null); await reload() }
    catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : 'Error' }) }
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Técnicos de campo</h1><p>Solo un técnico con su carné de aplicador vigente puede recibir órdenes.</p></div>
        <button className="btn" onClick={() => { setShowForm(!showForm); setRenewing(null) }}>{showForm ? 'Cerrar' : '+ Nuevo técnico'}</button>
      </div>
      {(error || msg) && <p className={`alert ${msg?.ok ? 'alert--ok' : 'alert--error'}`} role="alert">{error ?? msg?.text}</p>}

      {showForm && <NewTechnicianForm onSubmit={(input) => run(() => gateway.registerTechnician(input), 'Técnico registrado')} />}
      {renewing && (
        <LicenseForm title={`Renovar carné de ${renewing.technician.fullName}`}
                     onSubmit={(l) => run(() => gateway.renewLicense(renewing.technician.id, l), 'Carné renovado')}
                     onCancel={() => setRenewing(null)} />
      )}

      <div className="card">
        <table className="table">
          <thead><tr><th>Código</th><th style={{ width: '24%' }}>Técnico</th><th>Zona</th><th>Capacidad</th><th>Carné</th><th>Vence</th><th></th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="muted">Cargando…</td></tr>}
            {data?.map((t) => {
              const badge = licenseBadge(t.licenseStatus)
              const days = t.license ? daysUntil(t.license.expiresOn) : null
              return (
                <tr key={t.technician.id}>
                  <td><Link to={`/tecnicos/${t.technician.id}`}><strong>{t.technician.code}</strong></Link></td>
                  <td>{t.technician.fullName}<br /><span className="muted">{t.technician.email}</span></td>
                  <td>{t.technician.zone ?? '—'}</td>
                  <td>{t.technician.dailyCapacity} / día</td>
                  <td><span className={`chip ${badge.chip}`}>{badge.label}</span><br /><span className="muted">{t.license?.number}</span></td>
                  <td>{formatDate(t.license?.expiresOn)}{days !== null && days >= 0 && days <= 30 && <><br /><span className="muted">en {days} días</span></>}</td>
                  <td><button className="btn btn--ghost btn--sm" onClick={() => { setRenewing(t); setShowForm(false) }}>Renovar carné</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

function NewTechnicianForm({ onSubmit }: { onSubmit: (input: Parameters<OperationsGateway['registerTechnician']>[0]) => void }) {
  const [f, setF] = useState({ fullName: '', document: '', phone: '', email: '', zone: '', dailyCapacity: '4' })
  const [license, setLicense] = useState(EMPTY_LICENSE)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  function submit(e: FormEvent) {
    e.preventDefault()
    onSubmit({ ...f, dailyCapacity: Number(f.dailyCapacity), license })
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Nuevo técnico</h2>
      <div className="grid3">
        <Input id="t-name" label="Nombre completo *" required value={f.fullName} onChange={set('fullName')} />
        <Input id="t-doc" label="Documento *" required value={f.document} onChange={set('document')} />
        <Input id="t-email" label="Correo *" type="email" required value={f.email} onChange={set('email')} />
        <Input id="t-phone" label="Celular" value={f.phone} onChange={set('phone')} />
        <Input id="t-zone" label="Zona asignada" value={f.zone} onChange={set('zone')} />
        <Input id="t-cap" label="Capacidad diaria (1-8)" type="number" min="1" max="8" required value={f.dailyCapacity} onChange={set('dailyCapacity')} />
      </div>
      <h2 style={{ marginTop: 16 }}>Carné de aplicador (CAP)</h2>
      <LicenseFields value={license} onChange={setLicense} />
      <button className="btn" style={{ marginTop: 16 }}>Registrar técnico</button>
    </form>
  )
}

function LicenseForm({ title, onSubmit, onCancel }: { title: string; onSubmit: (l: LicenseInput) => void; onCancel: () => void }) {
  const [license, setLicense] = useState(EMPTY_LICENSE)
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); onSubmit(license) }}>
      <h2>{title}</h2>
      <LicenseFields value={license} onChange={setLicense} />
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn">Guardar carné</button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  )
}

function LicenseFields({ value, onChange }: { value: LicenseInput; onChange: (l: LicenseInput) => void }) {
  const set = (k: keyof LicenseInput) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value })
  return (
    <div className="grid2">
      <Input id="l-number" label="Número de carné *" required value={value.number} onChange={set('number')} />
      <Input id="l-issuer" label="Entidad emisora *" required value={value.issuer} onChange={set('issuer')} placeholder="Secretaría de Salud…" />
      <Input id="l-issued" label="Fecha de expedición *" type="date" required value={value.issuedOn} onChange={set('issuedOn')} />
      <Input id="l-expires" label="Fecha de vencimiento *" type="date" required value={value.expiresOn} onChange={set('expiresOn')} />
    </div>
  )
}

function Input({ id, label, ...props }: { id: string; label: string } & ComponentProps<'input'>) {
  return <div className="field"><label htmlFor={id}>{label}</label><input id={id} {...props} /></div>
}
