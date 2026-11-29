import type { Http } from '../../../shared/http'
import type { BillingGateway } from '../../application/ports'

export function httpBillingGateway(http: Http): BillingGateway {
  return {
    invoices({ period, customerId, status }) {
      const p = new URLSearchParams()
      if (period) p.set('period', period)
      if (customerId) p.set('customerId', customerId)
      if (status) p.set('status', status)
      return http(`/invoices?${p}`)
    },
    invoice: (id) => http(`/invoices/${id}`),
    generate: (period) => http('/billing/generate', { method: 'POST', body: { period } }),
    pay: (id, payment) => http(`/invoices/${id}/payments`, { method: 'POST', body: payment }),
    voidInvoice: (id, reason) => http(`/invoices/${id}/void`, { method: 'POST', body: { reason } }),
  }
}
