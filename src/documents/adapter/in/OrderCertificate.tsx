import { useState } from 'react'
import { formatDate } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { DocumentsGateway } from '../../application/ports'
import { VALIDITY } from '../../domain/documents'

/** Certificado de una orden finalizada, para el detalle de la orden (HU-ADM-009 + HU-ADM-011). */
export function OrderCertificate({ gateway, orderId, customerId }: { gateway: DocumentsGateway; orderId: string; customerId: string }) {
  const { data, loading, reload } = useAsync(
    async () => (await gateway.certificates({ customerId })).find((c) => c.orderId === orderId) ?? null, [gateway, orderId, customerId])
  const [error, setError] = useState<string | null>(null)

  async function issue() {
    setError(null)
    try { await gateway.issue(orderId); await reload() } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }

  async function open(kind: 'certificate' | 'forms' = 'certificate') {
    if (!data) return
    try { window.open(await gateway.pdfUrl(data.id, kind), '_blank', 'noopener') } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }

  if (loading) return null
  return (
    <div className="card row" style={{ justifyContent: 'space-between' }}>
      {data ? (
        <>
          <div>
            <strong>Certificado {data.number}</strong> <span className={`chip ${VALIDITY[data.validity].chip}`}>{VALIDITY[data.validity].label}</span>
            <br /><span className="muted">Vigente hasta {formatDate(data.validUntil)}</span>
          </div>
          <div className="row">
            <button className="btn btn--ghost" onClick={() => void open()}>Ver certificado PDF</button>
            <button className="btn btn--ghost" title="FMP-SST-F-037, 036 y 034" onClick={() => void open('forms')}>Formatos en PDF</button>
          </div>
        </>
      ) : (
        <>
          <div><strong>Sin certificado todavía</strong><br /><span className="muted">Se emite solo al finalizar; si no apareció, emítelo aquí.</span></div>
          <button className="btn" onClick={() => void issue()}>Emitir certificado</button>
        </>
      )}
      {error && <p className="alert alert--error" role="alert" style={{ width: '100%' }}>{error}</p>}
    </div>
  )
}
