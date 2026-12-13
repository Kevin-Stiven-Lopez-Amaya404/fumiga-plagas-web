import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CustomersGateway } from '../../../customers/application/ports'
import type { OperationsGateway } from '../../../operations/application/ports'
import { formatDate } from '../../../shared/format'
import { attempt, Input, Notice, Select } from '../../../shared/ui'
import { useAsync } from '../../../shared/useAsync'
import type { CertificateFilter, DocumentsGateway } from '../../application/ports'
import { expiresSoon, VALIDITY, type CertificateView } from '../../domain/documents'

/** HU-ADM-011: certificados emitidos (se emiten solos al finalizar la orden), PDF, anulacion y emision manual. */
export function CertificatesPage({ gateway, customers, operations }: {
  gateway: DocumentsGateway; customers: CustomersGateway; operations: OperationsGateway
}) {
  const [filter, setFilter] = useState<CertificateFilter>({})
  const certs = useAsync(() => gateway.certificates(filter), [gateway, filter])
  const clients = useAsync(() => customers.search({}), [customers])
  // Ordenes finalizadas sin certificado: p. ej. si documents-service estaba caido cuando se cerraron.
  const finalized = useAsync(() => operations.orders({ status: 'FINALIZED' }), [operations])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [revoking, setRevoking] = useState<CertificateView | null>(null)
  const [reason, setReason] = useState('')

  const certified = new Set(certs.data?.map((c) => c.orderId))
  const missing = filter.customerId || filter.from || filter.to ? [] : (finalized.data ?? []).filter((o) => !certified.has(o.id))
  const valid = certs.data?.filter((c) => c.validity === 'VALID').length ?? 0
  const soon = certs.data?.filter((c) => expiresSoon(c)).length ?? 0

  async function openPdf(c: CertificateView, download = false, kind: 'certificate' | 'forms' = 'certificate') {
    const r = await attempt(async () => {
      const url = await gateway.pdfUrl(c.id, kind)
      if (download) {
        const a = document.createElement('a')
        a.href = url
        a.download = kind === 'forms' ? `formatos-${c.orderCode}.pdf` : `certificado-${c.number}.pdf`
        a.click()
      } else {
        window.open(url, '_blank', 'noopener')
      }
    }, '')
    if (!r.ok) setMsg(r)
  }

  async function issue(orderId: string, code: string) {
    setMsg(await attempt(() => gateway.issue(orderId), `Certificado emitido para la orden ${code}`))
    await certs.reload()
  }

  async function revoke() {
    if (!revoking) return
    setMsg(await attempt(() => gateway.revoke(revoking.id, reason), `Certificado ${revoking.number} anulado`))
    setRevoking(null)
    setReason('')
    await certs.reload()
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Reportes y certificados</h1>
          <p>{certs.data?.length ?? 0} certificados · {valid} vigentes · {soon} vencen en 30 días o menos. Se emiten solos al finalizar cada orden (RN-DOC-01).</p>
        </div>
      </div>
      <Notice msg={certs.error ? { ok: false, text: certs.error } : msg} />

      <div className="card filters">
        <Select id="c-client" label="Cliente" value={filter.customerId ?? ''} onChange={(e) => setFilter({ ...filter, customerId: e.target.value || undefined })}>
          <option value="">Todos</option>
          {clients.data?.map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}
        </Select>
        <Input id="c-from" label="Servicio desde" type="date" value={filter.from ?? ''} onChange={(e) => setFilter({ ...filter, from: e.target.value || undefined })} />
        <Input id="c-to" label="Servicio hasta" type="date" value={filter.to ?? ''} onChange={(e) => setFilter({ ...filter, to: e.target.value || undefined })} />
      </div>

      {missing.length > 0 && (
        <div className="card">
          <h2>Órdenes finalizadas sin certificado ({missing.length})</h2>
          <p className="muted">Normalmente el certificado sale solo en segundos. Si una orden quedó aquí, emítelo a mano.</p>
          <table className="table">
            <thead><tr><th>Orden</th><th>Cliente</th><th>Sede</th><th>Fecha</th><th></th></tr></thead>
            <tbody>
              {missing.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/ordenes/${o.id}`}>{o.code}</Link></td>
                  <td>{o.site.customerName}</td>
                  <td>{o.site.siteName}</td>
                  <td>{formatDate(o.date)}</td>
                  <td><button className="btn btn--sm" onClick={() => void issue(o.id, o.code)}>Emitir certificado</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {revoking && (
        <div className="card" role="dialog" aria-label={`Anular ${revoking.number}`}>
          <h2>Anular el certificado {revoking.number}</h2>
          <p className="muted">El QR seguirá funcionando, pero mostrará ANULADO con este motivo. No se puede deshacer.</p>
          <Input id="r-reason" label="Motivo *" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej.: datos del cliente equivocados" />
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn--danger" disabled={!reason.trim()} onClick={() => void revoke()}>Anular certificado</button>
            <button className="btn btn--ghost" onClick={() => setRevoking(null)}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="card">
        <table className="table">
          <thead><tr><th>Número</th><th>Cliente y sede</th><th>Orden</th><th>Servicio</th><th>Vigente hasta</th><th>Estado</th><th style={{ width: 290 }}>Acciones</th></tr></thead>
          <tbody>
            {certs.loading && <tr><td colSpan={7} className="muted">Cargando…</td></tr>}
            {!certs.loading && certs.data?.length === 0 && <tr><td colSpan={7} className="muted">No hay certificados con estos filtros.</td></tr>}
            {certs.data?.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.number}</strong></td>
                <td>{c.customerName}<br /><span className="muted">{c.siteName}</span></td>
                <td><Link to={`/ordenes/${c.orderId}`}>{c.orderCode}</Link></td>
                <td>{formatDate(c.serviceDate)}</td>
                <td>{formatDate(c.validUntil)}{expiresSoon(c) && <><br /><span className="chip chip--warn">Vence pronto</span></>}</td>
                <td>
                  <span className={`chip ${VALIDITY[c.validity].chip}`}>{VALIDITY[c.validity].label}</span>
                  {c.revokedReason && <><br /><span className="muted">{c.revokedReason}</span></>}
                </td>
                <td>
                  <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
                    <button className="btn btn--ghost btn--sm" onClick={() => void openPdf(c)}>PDF</button>
                    <button className="btn btn--ghost btn--sm" onClick={() => void openPdf(c, true)}>Descargar</button>
                    <button className="btn btn--ghost btn--sm" title="Formatos FMP-SST-F-037, 036 y 034" onClick={() => void openPdf(c, false, 'forms')}>Formatos</button>
                    <a className="btn btn--ghost btn--sm" href={c.verificationUrl} target="_blank" rel="noreferrer">Verificar</a>
                    {c.validity !== 'REVOKED' && <button className="btn btn--ghost btn--sm" onClick={() => setRevoking(c)}>Anular</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
