import type { Http } from '../../../shared/http'
import type { OperationsGateway } from '../../application/ports'

export function httpOperationsGateway(http: Http, token: string): OperationsGateway {
  return {
    technicians: () => http('/technicians'),
    registerTechnician: (input) => http('/technicians', { method: 'POST', body: input }),
    renewLicense: (id, license) => http(`/technicians/${id}/licenses`, { method: 'POST', body: license }),
    products: () => http('/products'),
    registerProduct: (input) => http('/products', { method: 'POST', body: input }),
    addLot: (id, lot) => http(`/products/${id}/lots`, { method: 'POST', body: lot }),

    orders({ from, to, status, technicianId, customerId, unassigned }) {
      const p = new URLSearchParams()
      if (from) p.set('from', from)
      if (to) p.set('to', to)
      if (status) p.set('status', status)
      if (technicianId) p.set('technicianId', technicianId)
      if (customerId) p.set('customerId', customerId)
      if (unassigned) p.set('unassigned', 'true')
      return http(`/orders?${p}`)
    },
    createOrder: (input) => http('/orders', { method: 'POST', body: input }),
    orderDetail: (id) => http(`/orders/${id}`),
    assign: (id, data) => http(`/orders/${id}/assignment`, { method: 'PATCH', body: data }),
    cancel: (id, reason) => http(`/orders/${id}/cancel`, { method: 'POST', body: { reason } }),
    setPrice: (id, priceCop) => http(`/orders/${id}/price`, { method: 'PUT', body: { priceCop } }),
    // <img> no puede enviar el JWT: se descarga con fetch y se muestra como blob URL.
    async photoUrl(orderId, photoId) {
      const res = await fetch(`/api/v1/orders/${orderId}/photos/${photoId}`, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error('No se pudo cargar la foto')
      return URL.createObjectURL(await res.blob())
    },
    alerts({ status, severity, customerId }) {
      const p = new URLSearchParams()
      if (status) p.set('status', status)
      if (severity) p.set('severity', severity)
      if (customerId) p.set('customerId', customerId)
      return http(`/alerts?${p}`)
    },
    createAlert: (input) => http('/alerts', { method: 'POST', body: input }),
    scheduleCorrectiveVisit: (id, visit) => http(`/alerts/${id}/corrective-visit`, { method: 'POST', body: visit }),
    resolveAlert: (id, note) => http(`/alerts/${id}/resolve`, { method: 'POST', body: { note } }),
    dashboard: () => http('/dashboard'),
    satisfaction: () => http('/dashboard/satisfaction'),
    tracking: () => http('/orders/tracking'),
  }
}
