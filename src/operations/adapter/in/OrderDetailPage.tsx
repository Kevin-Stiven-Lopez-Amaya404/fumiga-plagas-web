import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatCop, formatDate } from '../../../shared/format'
import { OrderCertificate } from '../../../documents/adapter/in/OrderCertificate'
import type { DocumentsGateway } from '../../../documents/application/ports'
import { useAsync } from '../../../shared/useAsync'
import type { OperationsGateway } from '../../application/ports'
import { INFESTATION_LABEL, hhmm, inspectionSummary, isPlannable, ORDER_STATUS } from '../../domain/orders'

/** HU-ADM-009: detalle de la orden con el resultado de campo (diseno/export-6/detalle_de_orden_os_2026_125). */
export function OrderDetailPage({ gateway, documents }: { gateway: OperationsGateway; documents?: DocumentsGateway }) {
  const { id = '' } = useParams()
  const { data, error, loading, reload } = useAsync(() => gateway.orderDetail(id), [gateway, id])
  const techs = useAsync(() => gateway.technicians(), [gateway])
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  if (loading && !data) return <p className="muted">Cargando…</p>
  if (error || !data) return <p className="alert alert--error" role="alert">{error ?? 'Orden no encontrada'}</p>

  const { order: o, inspections, skippedStations, applications, signatures, photos, missingToFinalize, visit: findings } = data
  const byStation = new Map(inspections.map((i) => [i.stationId, i]))
  const tech = techs.data?.find((t) => t.technician.id === o.technicianId)?.technician
  const done = inspections.length + Object.keys(skippedStations).length

  async function cancel(e: FormEvent) {
    e.preventDefault()
    setActionError(null)
    try { await gateway.cancel(o.id, reason); setCancelling(false); await reload() }
    catch (err) { setActionError(err instanceof Error ? err.message : 'No se pudo cancelar') }
  }

  return (
    <>
      <p><Link to="/ordenes">← Órdenes</Link></p>
      <div className="page-head">
        <div>
          <h1>Orden {o.code} <span className={`chip ${ORDER_STATUS[o.status].chip}`}>{ORDER_STATUS[o.status].label}</span></h1>
          <p>{o.site.customerName} · {o.site.siteName} · {formatDate(o.date)} {hhmm(o.slotStart)}–{hhmm(o.slotEnd)} · {tech ? `${tech.fullName} (${tech.code})` : 'sin técnico'}</p>
        </div>
        {isPlannable(o) && !cancelling && <button className="btn btn--danger" onClick={() => setCancelling(true)}>Cancelar orden</button>}
      </div>
      {o.status === 'CANCELLED' && <p className="alert alert--error">Cancelada: {o.cancelReason}</p>}
      {o.status === 'FINALIZED' && documents && <OrderCertificate gateway={documents} orderId={o.id} customerId={o.customerId} />}
      {cancelling && (
        <form className="card row" style={{ alignItems: 'flex-end' }} onSubmit={cancel}>
          <div className="field" style={{ flex: 1 }}><label htmlFor="c-reason">Motivo de la cancelación *</label>
            <input id="c-reason" required value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          <button className="btn btn--danger">Confirmar cancelación</button>
          <button type="button" className="btn btn--ghost" onClick={() => setCancelling(false)}>Volver</button>
        </form>
      )}
      {actionError && <p className="alert alert--error" role="alert">{actionError}</p>}
      <OrderPrice price={data.priceCop ?? null} editable={o.status !== 'CANCELLED'} finalized={o.status === 'FINALIZED'}
                  onSave={async (p) => { setActionError(null); try { await gateway.setPrice(o.id, p); await reload() } catch (err) { setActionError(err instanceof Error ? err.message : 'No se pudo guardar el valor') } }} />

      <div className="grid3">
        <section className="card"><h2>Estaciones</h2><p style={{ fontSize: 28, margin: 0 }}><strong>{done}</strong> / {o.scope.length}</p>
          <p className="muted">inspeccionadas o justificadas</p></section>
        <section className="card"><h2>Sede</h2><p style={{ margin: 0 }}>{o.site.siteAddress}</p>
          <p className="muted">{o.site.contactName ?? '—'} · {o.site.contactPhone ?? ''}</p></section>
        <section className="card"><h2>Para finalizar</h2>
          {o.status === 'FINALIZED' ? <p className="chip chip--ok">Completa y firmada</p>
            : missingToFinalize.length ? <ul style={{ margin: 0, paddingLeft: 18 }}>{missingToFinalize.map((m) => <li key={m}>{m}</li>)}</ul>
              : <p>Lista para finalizar</p>}
        </section>
      </div>

      <section className="card">
        <h2>Resultado por estación (RN-OPS-05)</h2>
        <table className="table table--wrap">
          <thead><tr><th>Código</th><th>Zona</th><th style={{ width: '40%' }}>Resultado</th><th>Observación</th></tr></thead>
          <tbody>
            {o.scope.map((s) => {
              const i = byStation.get(s.stationId)
              const skipped = skippedStations[s.stationId]
              return (
                <tr key={s.stationId}>
                  <td><strong>{s.code}</strong></td>
                  <td>{s.zone ?? '—'}</td>
                  <td>{i ? inspectionSummary(i.stationType, i.data) : skipped ? <span className="chip chip--warn">No inspeccionada: {skipped}</span> : <span className="muted">Pendiente</span>}</td>
                  <td title={i?.observation ?? ''}>{i?.observation ?? '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <div className="grid2">
        <section className="card">
          <h2>Productos aplicados (RN-OPS-07)</h2>
          {applications.length === 0 ? <p className="muted">Sin aplicaciones registradas.</p> : (
            <table className="table table--wrap"><thead><tr><th>Producto</th><th>Lote</th><th>Dosis</th><th>Organismo · método</th><th>Sitio</th></tr></thead>
              <tbody>{applications.map((a) => (
                <tr key={a.id}><td>{a.productName}<br /><span className="muted">{[a.activeIngredient, a.registryNumber].filter(Boolean).join(' · ')}</span></td>
                  <td>{a.lotNumber}</td><td>{a.quantity} {a.unit}</td>
                  <td>{[a.targetPest, a.method, a.controlType && (a.controlType === 'CHEMICAL' ? 'químico' : 'físico')].filter(Boolean).join(' · ') || '—'}</td>
                  <td>{a.area ?? '—'}</td></tr>
              ))}</tbody></table>
          )}
          {o.plannedProducts.length > 0 && <p className="muted">Previstos: {o.plannedProducts.map((p) => `${p.name}${p.dose ? ` (${p.dose})` : ''}`).join(', ')}</p>}
        </section>
        <section className="card">
          <h2>Firmas</h2>
          {signatures.length === 0 && <p className="muted">Sin firmas.</p>}
          <div className="row">
            {signatures.map((s) => (
              <figure key={s.signer} style={{ margin: 0 }}>
                <svg viewBox="0 0 300 150" width="220" height="110" style={{ border: '1px solid var(--outline-variant)', borderRadius: 8, background: '#fff' }}
                     role="img" aria-label={`Firma de ${s.signerName}`}>
                  <path d={s.svgPath} fill="none" stroke="#141d23" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <figcaption><strong>{s.signerName}</strong>{s.signerDocument && <> · CC {s.signerDocument}</>}<br /><span className="muted">{s.signer === 'TECHNICIAN' ? 'Técnico' : 'Cliente'}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>
      </div>

      {findings?.infestationLevel && (
        <section className="card">
          <h2>Percepción de infestación: {INFESTATION_LABEL[findings.infestationLevel] ?? findings.infestationLevel}</h2>
          <p>{findings.findings ?? <span className="muted">Sin hallazgos escritos.</span>}</p>
        </section>
      )}

      <section className="card">
        <h2>Evidencias fotográficas ({photos.length})</h2>
        <div className="row">{photos.map((p) => <Photo key={p.id} load={() => gateway.photoUrl(o.id, p.id)} />)}</div>
        {photos.length === 0 && <p className="muted">Sin fotos.</p>}
      </section>
    </>
  )
}

function Photo({ load }: { load: () => Promise<string> }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let url: string | null = null
    load().then((u) => { url = u; setSrc(u) }).catch(() => setSrc(null))
    return () => { if (url) URL.revokeObjectURL(url) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return src ? <img src={src} alt="Evidencia" style={{ width: 160, height: 120, objectFit: 'cover', borderRadius: 8 }} />
    : <div className="muted" style={{ width: 160, height: 120, display: 'grid', placeItems: 'center', border: '1px dashed var(--outline-variant)', borderRadius: 8 }}>Foto</div>
}

/** Cobro por servicio: el valor (antes de IVA) que se cobra al finalizar. Solo la oficina lo ve. */
function OrderPrice({ price, editable, finalized, onSave }: { price: number | null; editable: boolean; finalized: boolean; onSave: (p: number) => Promise<void> }) {
  const [value, setValue] = useState<string | null>(null) // null = no se esta editando
  return (
    <section className="card row" style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
      <div>
        <h2 style={{ margin: 0 }}>Valor del servicio</h2>
        <p className="muted" style={{ margin: '4px 0 0' }}>
          {price == null ? 'Sin valor: no saldrá cuenta de cobro hasta que lo pongas.'
            : finalized ? 'Cobrado en Facturación. Para corregirlo, anula esa cuenta y guarda el valor correcto.'
            : 'Se cobra al finalizar el servicio (más IVA si el cliente lo paga).'}
        </p>
      </div>
      {value === null ? (
        <div className="row">
          <strong style={{ fontSize: 22 }}>{price == null ? '—' : formatCop(price)}</strong>
          {editable && <button className="btn btn--ghost btn--sm" onClick={() => setValue(price == null ? '' : String(price))}>{price == null ? 'Poner valor' : 'Cambiar'}</button>}
        </div>
      ) : (
        <form className="row" style={{ alignItems: 'flex-end' }} onSubmit={async (e) => { e.preventDefault(); await onSave(Number(value)); setValue(null) }}>
          <div className="field"><label htmlFor="o-price">Valor antes de IVA (COP)</label>
            <input id="o-price" type="number" min="0" step="1" inputMode="numeric" required autoFocus value={value} onChange={(e) => setValue(e.target.value)} /></div>
          <button className="btn btn--sm">Guardar</button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setValue(null)}>Cancelar</button>
        </form>
      )}
    </section>
  )
}
