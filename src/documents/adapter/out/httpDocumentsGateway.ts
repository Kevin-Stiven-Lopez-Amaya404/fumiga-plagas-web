import { ApiError, type Http } from '../../../shared/http'
import type { DocumentsGateway, PublicVerifier } from '../../application/ports'
import type { PublicVerification } from '../../domain/documents'

export function httpDocumentsGateway(http: Http, token: string): DocumentsGateway {
  return {
    certificates({ customerId, from, to }) {
      const p = new URLSearchParams()
      if (customerId) p.set('customerId', customerId)
      if (from) p.set('from', from)
      if (to) p.set('to', to)
      return http(`/certificates?${p}`)
    },
    certificate: (id) => http(`/certificates/${id}`),
    async pdfUrl(id, kind = 'certificate') {
      const res = await fetch(`/api/v1/certificates/${id}/${kind === 'forms' ? 'forms' : 'pdf'}`, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error(kind === 'forms' ? 'No se pudieron descargar los formatos' : 'No se pudo descargar el PDF del certificado')
      return URL.createObjectURL(await res.blob())
    },
    issue: (orderId) => http('/certificates/issue', { method: 'POST', body: { orderId } }),
    revoke: (id, reason) => http(`/certificates/${id}/revoke`, { method: 'POST', body: { reason } }),
    settings: () => http('/settings/company'),
    saveSettings: (s) => http('/settings/company', { method: 'PUT', body: s }),
  }
}

export const httpPublicVerifier: PublicVerifier = {
  async verify(code) {
    let res: Response
    try {
      res = await fetch(`/api/v1/public/certificates/${encodeURIComponent(code)}`)
    } catch {
      throw new Error('No hay conexión con el servidor')
    }
    const body = await res.json().catch(() => null)
    if (!res.ok) throw new ApiError(res.status, body ?? { code: 'HTTP_' + res.status, message: 'No se pudo verificar', details: [] })
    return body as PublicVerification
  },
}
