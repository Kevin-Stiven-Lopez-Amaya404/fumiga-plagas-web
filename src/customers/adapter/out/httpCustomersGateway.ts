import type { Http } from '../../../shared/http'
import type { CustomersGateway } from '../../application/ports'

// Rutas segun docs/07-api/api-surface-map.md (dominio customers).
export function httpCustomersGateway(http: Http): CustomersGateway {
  return {
    search({ q, status, city }) {
      const params = new URLSearchParams()
      if (q) params.set('q', q)
      if (status) params.set('status', status)
      if (city) params.set('city', city)
      const qs = params.toString()
      return http(`/customers${qs ? '?' + qs : ''}`)
    },
    detail: (id) => http(`/customers/${id}`),
    create: async (input) => (await http<{ id: string }>('/customers', { method: 'POST', body: input })).id,
    update: (id, data) => http(`/customers/${id}`, { method: 'PATCH', body: data }),
    deactivate: (id) => http(`/customers/${id}/deactivate`, { method: 'POST' }),
    addSite: (customerId, site) => http(`/customers/${customerId}/sites`, { method: 'POST', body: site }),
    plans: () => http('/plans'),
    stations: (siteId) => http(`/sites/${siteId}/stations`),
    addStation: (siteId, data) => http(`/sites/${siteId}/stations`, { method: 'POST', body: data }),
    updateStation: (id, data) => http(`/stations/${id}`, { method: 'PATCH', body: data }),
  }
}
