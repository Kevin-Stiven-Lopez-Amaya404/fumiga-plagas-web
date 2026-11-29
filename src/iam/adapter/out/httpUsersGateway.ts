import type { Http } from '../../../shared/http'
import type { UsersGateway } from '../../application/ports'

export function httpUsersGateway(http: Http): UsersGateway {
  return {
    list: () => http('/users'),
    create: (input) => http('/users', { method: 'POST', body: input }),
    activate: (id) => http(`/users/${id}/activate`, { method: 'POST' }),
    deactivate: (id) => http(`/users/${id}/deactivate`, { method: 'POST' }),
    resetPassword: async (id) => (await http<{ temporaryPassword: string }>(`/users/${id}/reset-password`, { method: 'POST' })).temporaryPassword,
    setSites: (id, siteIds) => http(`/users/${id}/sites`, { method: 'PUT', body: { siteIds } }),
    changePassword: (currentPassword, newPassword) => http('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  }
}
