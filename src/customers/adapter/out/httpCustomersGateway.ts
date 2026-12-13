import type { Http } from '../../../shared/http'
import type { CustomersGateway } from '../../application/ports'

// Rutas segun docs/07-api/api-surface-map.md (dominio customers).
export function httpCustomersGateway(http: Http, token = ''): CustomersGateway {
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
    addStations: (siteId, data) => http(`/sites/${siteId}/stations/batch`, { method: 'POST', body: data }),
    updateStation: (id, data) => http(`/stations/${id}`, { method: 'PATCH', body: data }),
    // RN-CUS-06: plano de la sede. <img> no envia el JWT: se descarga y se muestra como blob URL (null si no hay plano).
    async floorPlanUrl(siteId) {
      const res = await fetch(`/api/v1/sites/${siteId}/floor-plan`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.status === 404) return null
      if (!res.ok) throw new Error('No se pudo cargar el plano')
      return URL.createObjectURL(await res.blob())
    },
    async uploadFloorPlan(siteId, file) {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch(`/api/v1/sites/${siteId}/floor-plan`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: form })
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null
        throw new Error(body?.message ?? 'No se pudo subir el plano')
      }
    },
  }
}
