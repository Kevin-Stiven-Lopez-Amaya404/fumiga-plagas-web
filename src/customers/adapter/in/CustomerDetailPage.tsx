import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatCop, formatDate } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { CustomersGateway } from '../../application/ports'
import { FREQUENCY_LABEL } from '../../domain/customers'

/** HU-ADM-004: detalle del cliente, sedes, contrato, editar y desactivar (diseno/export-5/detalle_de_cliente). */
/** renderHistory: la composicion (App) agrega el historial de otros servicios sin que customers dependa de ellos. */
export function CustomerDetailPage({ gateway, renderHistory }: { gateway: CustomersGateway; renderHistory?: (customerId: string) => ReactNode }) {
  const { id = '' } = useParams()
  const { data, error, loading, reload } = useAsync(() => gateway.detail(id), [gateway, id])
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [newSite, setNewSite] = useState({ name: '', address: '' })

  if (loading && !data) return <p className="muted">Cargando…</p>
  if (error || !data) return <p className="alert alert--error" role="alert">{error ?? 'Cliente no encontrado'}</p>

  const { customer, sites, contacts, contract, plan } = data
  const active = customer.status === 'ACTIVE'

  async function run(action: () => Promise<unknown>) {
    setActionError(null)
    try {
      await action()
      await reload()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'No se pudo completar la acción')
    }
  }

  async function addSite(e: FormEvent) {
    e.preventDefault()
    await run(() => gateway.addSite(id, newSite))
    setNewSite({ name: '', address: '' })
  }

  return (
    <>
      <p><Link to="/clientes">← Volver a clientes</Link></p>
      <div className="page-head">
        <div>
          <h1>{customer.legalName} <span className={`chip ${active ? 'chip--ok' : 'chip--off'}`}>{active ? 'Activo' : 'Inactivo'}</span></h1>
          <p>{customer.kind === 'PERSON' ? 'C.C.' : 'NIT'} {customer.nit.value} · {customer.city}{customer.sector ? ` · ${customer.sector}` : ''}</p>
        </div>
        {active && !confirming && <button className="btn btn--danger" onClick={() => setConfirming(true)}>Desactivar cliente</button>}
      </div>

      {confirming && (
        <div className="alert alert--error" role="alertdialog" aria-label="Confirmar desactivación">
          <p style={{ margin: '0 0 8px' }}>
            Al desactivar a <strong>{customer.legalName}</strong> no podrá recibir órdenes nuevas y sus órdenes
            programadas se cancelarán o reasignarán (RN-CUS-03). ¿Continuar?
          </p>
          <div className="row">
            <button className="btn btn--danger btn--sm" onClick={() => { setConfirming(false); void run(() => gateway.deactivate(id)) }}>Sí, desactivar</button>
            <button className="btn btn--ghost btn--sm" onClick={() => setConfirming(false)}>Cancelar</button>
          </div>
        </div>
      )}
      {actionError && <p className="alert alert--error" role="alert">{actionError}</p>}

      <div className="grid2">
        <section className="card">
          <h2>Contactos</h2>
          {contacts.map((c) => (
            <p key={c.id} style={{ margin: '0 0 8px' }}>
              <strong>{c.fullName}</strong>{c.primary && <span className="chip chip--ok" style={{ marginLeft: 8 }}>Principal</span>}<br />
              <span className="muted">{c.role ?? '—'} · {c.email}{c.phone ? ` · ${c.phone}` : ''}</span>
            </p>
          ))}
        </section>
        <section className="card">
          <h2>Cobro</h2>
          <label className="row" style={{ gap: 6, marginBottom: 8 }}>
            <input type="checkbox" checked={customer.chargesVat} disabled={!active}
                   onChange={(e) => void run(() => gateway.update(id, { legalName: customer.legalName, city: customer.city, sector: customer.sector ?? '', chargesVat: e.target.checked }))} />
            Cobrar IVA (19 %) en sus cuentas de cobro
          </label>
          <p className="muted" style={{ marginTop: 0 }}>Cada servicio se cobra con el valor puesto en su orden.</p>
          {contract && plan ? (
            <>
              <p style={{ margin: 0 }}><strong>{plan.name}</strong> · visitas {FREQUENCY_LABEL[plan.frequency].toLowerCase()}</p>
              <p className="muted">Certificado con vigencia de {plan.certificateValidityDays} días</p>
              <p>Cuota mensual: <strong>{formatCop(contract.monthlyFeeCop)}</strong></p>
              <p className="muted">Vigencia: {formatDate(contract.startsOn)} – {formatDate(contract.endsOn)}</p>
            </>
          ) : <p className="muted">Sin contrato fijo.</p>}
        </section>
      </div>

      <section className="card">
        <h2>Sedes ({sites.length})</h2>
        <table className="table">
          <thead><tr><th>Sede</th><th style={{ width: '40%' }}>Dirección</th><th>Estaciones</th><th></th></tr></thead>
          <tbody>
            {sites.map(({ site, stationCount }) => (
              <tr key={site.id}>
                <td><strong>{site.name}</strong><br /><span className="muted">{site.propertyType ?? ''}</span></td>
                <td>{site.address}, {site.city}</td>
                <td>{stationCount}</td>
                <td><Link to={`/sedes/${site.id}/estaciones`} state={{ siteName: site.name, customer: customer.legalName }}>Estaciones y QR →</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {active && (
          <form className="row" style={{ marginTop: 16, alignItems: 'flex-end' }} onSubmit={addSite}>
            <div className="field"><label htmlFor="site-name">Nueva sede</label>
              <input id="site-name" required placeholder="Nombre" value={newSite.name} onChange={(e) => setNewSite({ ...newSite, name: e.target.value })} /></div>
            <div className="field" style={{ flex: 1 }}><label htmlFor="site-address">Dirección</label>
              <input id="site-address" required value={newSite.address} onChange={(e) => setNewSite({ ...newSite, address: e.target.value })} /></div>
            <button className="btn">Agregar sede</button>
          </form>
        )}
      </section>
      {renderHistory?.(customer.id)}
    </>
  )
}
