import { useEffect, useState, type FormEvent } from 'react'
import { attempt, Input, Notice } from '../../../shared/ui'
import { useAsync } from '../../../shared/useAsync'
import type { DocumentsGateway } from '../../application/ports'
import type { CompanySettings } from '../../domain/documents'

/** HU-ADM-014: datos de la empresa y responsable tecnico que salen en los certificados nuevos. */
export function SettingsPage({ gateway }: { gateway: DocumentsGateway }) {
  const { data, error } = useAsync(() => gateway.settings(), [gateway])
  const [form, setForm] = useState<CompanySettings | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => { if (data) setForm(data) }, [data])

  const set = (k: keyof CompanySettings) => (e: { target: { value: string } }) => form && setForm({ ...form, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (form) setMsg(await attempt(() => gateway.saveSettings(form), 'Datos guardados. Se usan en los certificados que se emitan desde ahora.'))
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Configuración</h1><p>Datos de la empresa y del responsable técnico que firma los certificados.</p></div>
      </div>
      <Notice msg={error ? { ok: false, text: error } : msg} />
      {form && (
        <form className="card" onSubmit={submit}>
          <h2>Empresa</h2>
          <div className="grid3">
            <Input id="s-name" label="Razón social *" required value={form.companyName} onChange={set('companyName')} />
            <Input id="s-nit" label="NIT *" required value={form.nit} onChange={set('nit')} />
            <Input id="s-license" label="Concepto o licencia sanitaria" value={form.sanitaryLicense ?? ''} onChange={set('sanitaryLicense')} />
            <Input id="s-address" label="Dirección *" required value={form.address} onChange={set('address')} />
            <Input id="s-city" label="Ciudad *" required value={form.city} onChange={set('city')} />
            <Input id="s-phone" label="Teléfono" value={form.phone ?? ''} onChange={set('phone')} />
            <Input id="s-email" label="Correo" type="email" value={form.email ?? ''} onChange={set('email')} />
          </div>
          <h2 style={{ marginTop: 20 }}>Responsable técnico</h2>
          <p className="muted">Aparece como firmante en cada certificado. Los certificados ya emitidos no cambian (RN-DOC-02).</p>
          <div className="grid2">
            <Input id="s-lead" label="Nombre *" required value={form.technicalLeadName} onChange={set('technicalLeadName')} />
            <Input id="s-lead-license" label="Matrícula o tarjeta profesional *" required value={form.technicalLeadLicense} onChange={set('technicalLeadLicense')} />
          </div>
          <button className="btn" style={{ marginTop: 16 }}>Guardar cambios</button>
        </form>
      )}
    </>
  )
}
