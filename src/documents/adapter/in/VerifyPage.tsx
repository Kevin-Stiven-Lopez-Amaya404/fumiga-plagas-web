import { useParams } from 'react-router-dom'
import { formatDate } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { PublicVerifier } from '../../application/ports'
import type { Validity } from '../../domain/documents'
import './verify.css'

const STATE: Record<Validity, { title: string; text: string; tone: string }> = {
  VALID: { title: 'Certificado VIGENTE', text: 'Este certificado es auténtico y está vigente.', tone: 'ok' },
  EXPIRED: { title: 'Certificado VENCIDO', text: 'Este certificado es auténtico, pero ya no está vigente.', tone: 'warn' },
  REVOKED: { title: 'Certificado ANULADO', text: 'Este certificado fue anulado por la empresa y no tiene validez.', tone: 'bad' },
}

/** HU-PUB-001: el auditor escanea el QR del certificado y ve si es autentico y vigente. Pagina publica, sin sesion. */
export function VerifyPage({ verifier }: { verifier: PublicVerifier }) {
  const { code = '' } = useParams()
  const { data, error, loading } = useAsync(() => verifier.verify(code), [verifier, code])
  const state = data ? STATE[data.validity] : null

  return (
    <main className="verify">
      <div className="verify__card">
        <p className="verify__brand"><img className="verify__mark" src="/logo.png" alt="" /> Verificación de certificados</p>
        {loading && <p>Verificando…</p>}
        {error && (
          <div className="verify__state verify__state--bad" role="alert">
            <h1>No encontramos este certificado</h1>
            <p>El código <strong>{code}</strong> no corresponde a ningún certificado emitido. Puede ser falso o estar mal escrito.</p>
          </div>
        )}
        {data && state && (
          <>
            <div className={`verify__state verify__state--${state.tone}`} role="status">
              <h1>{state.title}</h1>
              <p>{state.text}</p>
              {data.revokedReason && <p>Motivo: {data.revokedReason}</p>}
            </div>
            <dl className="verify__data">
              <dt>Número</dt><dd>{data.number}</dd>
              <dt>Cliente</dt><dd>{data.customerName}</dd>
              <dt>Sede</dt><dd>{data.siteName} · {data.siteAddress}</dd>
              <dt>Servicio</dt><dd>{data.serviceType}</dd>
              <dt>Fecha del servicio</dt><dd>{formatDate(data.serviceDate)}</dd>
              <dt>Vigente hasta</dt><dd>{formatDate(data.validUntil)}</dd>
              <dt>Emitido por</dt><dd>{data.companyName} · NIT {data.companyNit}</dd>
              <dt>Responsable técnico</dt><dd>{data.technicalLead}</dd>
            </dl>
          </>
        )}
        <p className="verify__foot">Compare estos datos con el certificado impreso. Si no coinciden, el documento fue alterado.</p>
      </div>
    </main>
  )
}
