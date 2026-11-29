import { Fragment, useState, type FormEvent } from 'react'
import type { CustomersGateway } from '../../../customers/application/ports'
import type { OperationsGateway } from '../../../operations/application/ports'
import { attempt, Input, Notice, Select } from '../../../shared/ui'
import { useAsync } from '../../../shared/useAsync'
import type { UsersGateway } from '../../application/ports'
import type { Role } from '../../domain/session'
import { ROLE_LABEL, type AccessGrant, type NewUserInput, type UserView } from '../../domain/users'

const dateTime = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
const STATUS_LABEL = { ACTIVE: 'Activo', INVITED: 'Invitado', INACTIVE: 'Inactivo' } as const

/**
 * HU-ADM-002 (ADR-006): crear accesos para administradores, técnicos (ligados a su ficha) y clientes (con sus sedes).
 * La clave temporal se muestra UNA vez; el usuario la cambia al entrar.
 */
export function UsersPage({ gateway, customers, operations }: { gateway: UsersGateway; customers: CustomersGateway; operations: OperationsGateway }) {
  const users = useAsync(() => gateway.list(), [gateway])
  const clients = useAsync(() => customers.search({}), [customers])
  const techs = useAsync(() => operations.technicians(), [operations])
  const [roleFilter, setRoleFilter] = useState<Role | ''>('')
  const [creating, setCreating] = useState(false)
  const [secret, setSecret] = useState<({ who: string; email: string } & AccessGrant) | null>(null)
  const [editingSites, setEditingSites] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const clientName = (id: string | null) => clients.data?.find((c) => c.id === id)?.legalName ?? '—'
  const techName = (id: string | null) => techs.data?.find((t) => t.technician.id === id)?.technician
  const linkedTechs = new Set(users.data?.map((u) => u.technicianId).filter(Boolean))
  const list = (users.data ?? []).filter((u) => !roleFilter || u.role === roleFilter)

  async function create(input: NewUserInput) {
    setMsg(null)
    try {
      const r = await gateway.create(input)
      setSecret({ who: r.user.fullName, email: r.user.email, temporaryPassword: r.temporaryPassword, emailedTo: r.emailedTo, link: r.link })
      setCreating(false)
      await users.reload()
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'No se pudo crear el usuario' })
    }
  }

  async function reset(u: UserView) {
    setMsg(null)
    try {
      setSecret({ who: u.fullName, email: u.email, ...(await gateway.resetPassword(u.id)) })
      await users.reload()
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'No se pudo restablecer la clave' })
    }
  }

  async function toggle(u: UserView) {
    const active = u.status === 'ACTIVE'
    setMsg(await attempt(() => (active ? gateway.deactivate(u.id) : gateway.activate(u.id)),
      active ? `${u.fullName} ya no puede entrar` : `${u.fullName} puede entrar de nuevo`))
    await users.reload()
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Usuarios y accesos</h1>
          <p>{users.data?.length ?? 0} usuarios. Cada persona recibe por correo un enlace para crear su propia clave.</p>
        </div>
        <button className="btn" onClick={() => { setCreating(!creating); setSecret(null) }}>{creating ? 'Cerrar' : '+ Nuevo usuario'}</button>
      </div>
      <Notice msg={users.error ? { ok: false, text: users.error } : msg} />

      {secret?.emailedTo && (
        <div className="card" role="status" style={{ borderColor: 'var(--primary)' }}>
          <h2>{secret.link ? 'Invitación enviada' : 'Enlace para cambiar la clave enviado'}</h2>
          <p>Enviamos un correo a <strong>{secret.emailedTo}</strong> para que {secret.who} {secret.link
            ? 'cree su clave (el enlace vence en 72 horas).' : 'elija una clave nueva (el enlace vence en 1 hora).'}</p>
          {secret.link && <p className="muted">Si el correo no le llega, compártele este enlace por un medio seguro:</p>}
          <div className="row">
            {secret.link && <code style={{ fontSize: 13, padding: '8px 12px', background: '#eef4ee', borderRadius: 8, wordBreak: 'break-all' }}>{secret.link}</code>}
            {secret.link && <button className="btn btn--ghost" onClick={() => void navigator.clipboard?.writeText(secret.link!)}>Copiar</button>}
            <button className="btn btn--ghost" onClick={() => setSecret(null)}>Listo</button>
          </div>
        </div>
      )}
      {secret?.temporaryPassword && (
        <div className="card" role="status" style={{ borderColor: 'var(--primary)' }}>
          <h2>Clave temporal de {secret.who}</h2>
          <p>Entrégala a la persona por un medio seguro. <strong>No se volverá a mostrar.</strong> Al entrar con <strong>{secret.email}</strong> se le pedirá crear su propia clave.</p>
          <div className="row">
            <code style={{ fontSize: 22, letterSpacing: '0.08em', padding: '8px 14px', background: '#eef4ee', borderRadius: 8 }}>{secret.temporaryPassword}</code>
            <button className="btn btn--ghost" onClick={() => void navigator.clipboard?.writeText(secret.temporaryPassword!)}>Copiar</button>
            <button className="btn btn--ghost" onClick={() => setSecret(null)}>Listo</button>
          </div>
        </div>
      )}

      {creating && (
        <NewUserForm customers={customers} clients={clients.data ?? []}
          technicians={(techs.data ?? []).filter((t) => !linkedTechs.has(t.technician.id))} onSubmit={create} />
      )}

      <div className="card filters">
        <Select id="u-role" label="Rol" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | '')}>
          <option value="">Todos</option>
          {Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </div>

      <div className="card">
        <table className="table">
          <thead><tr><th>Usuario</th><th>Rol</th><th>Acceso a</th><th>Último ingreso</th><th>Estado</th><th style={{ width: 300 }}>Acciones</th></tr></thead>
          <tbody>
            {users.loading && <tr><td colSpan={6} className="muted">Cargando…</td></tr>}
            {list.map((u) => {
              const t = techName(u.technicianId)
              return (
                <Fragment key={u.id}>
                <tr>
                  <td><strong>{u.fullName}</strong><br /><span className="muted">{u.email}</span></td>
                  <td>{ROLE_LABEL[u.role]}</td>
                  <td>
                    {u.role === 'CUSTOMER' && <>{clientName(u.customerId)}<br /><span className="muted">{u.siteIds.length} sede(s)</span></>}
                    {u.role === 'TECHNICIAN' && (t ? `${t.fullName} (${t.code})` : '—')}
                    {u.role === 'ADMIN' && 'Portal completo'}
                  </td>
                  <td>{u.lastLoginAt ? dateTime.format(new Date(u.lastLoginAt)) : <span className="muted">Nunca</span>}</td>
                  <td>
                    <span className={`chip ${u.status === 'ACTIVE' ? 'chip--ok' : u.status === 'INVITED' ? 'chip--warn' : 'chip--off'}`}>{STATUS_LABEL[u.status]}</span>
                    {u.mustChangePassword && u.status === 'ACTIVE' && <><br /><span className="chip chip--warn">Clave temporal</span></>}
                  </td>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
                      <button className="btn btn--ghost btn--sm" onClick={() => void reset(u)} title={u.status === 'INVITED' ? 'Reenviar la invitación por correo' : 'Enviar un enlace para cambiar la clave'}>{u.status === 'INVITED' ? 'Reenviar invitación' : 'Nueva clave'}</button>
                      <button className="btn btn--ghost btn--sm" onClick={() => void toggle(u)}>{u.status === 'INACTIVE' ? 'Activar' : 'Desactivar'}</button>
                      {u.role === 'CUSTOMER' && <button className="btn btn--ghost btn--sm" onClick={() => setEditingSites(editingSites === u.id ? null : u.id)}>Sedes</button>}
                    </div>
                  </td>
                </tr>
                {editingSites === u.id && u.customerId && (
                  <tr><td colSpan={6}>
                    <SitesEditor customers={customers} user={u} onCancel={() => setEditingSites(null)}
                      onSave={async (siteIds) => {
                        setMsg(await attempt(() => gateway.setSites(u.id, siteIds), `Sedes de ${u.fullName} actualizadas. Aplican en su próximo inicio de sesión.`))
                        setEditingSites(null)
                        await users.reload()
                      }} />
                  </td></tr>
                )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

function NewUserForm({ customers, clients, technicians, onSubmit }: {
  customers: CustomersGateway
  clients: { id: string; legalName: string }[]
  technicians: { technician: { id: string; fullName: string; code: string; email: string | null } }[]
  onSubmit: (input: NewUserInput) => Promise<void>
}) {
  const [f, setF] = useState<NewUserInput>({ email: '', fullName: '', role: 'CUSTOMER', customerId: null, technicianId: null, siteIds: [] })
  const detail = useAsync(async () => (f.customerId ? customers.detail(f.customerId) : null), [customers, f.customerId])

  function pickTechnician(id: string) {
    const t = technicians.find((x) => x.technician.id === id)?.technician
    setF({ ...f, technicianId: id || null, fullName: t?.fullName ?? f.fullName, email: t?.email ?? f.email })
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    void onSubmit(f)
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Nuevo usuario</h2>
      <div className="grid3">
        <Select id="n-role" label="Rol *" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role, customerId: null, technicianId: null, siteIds: [] })}>
          <option value="CUSTOMER">Cliente (app móvil)</option>
          <option value="TECHNICIAN">Técnico (app móvil)</option>
          <option value="ADMIN">Administrador (portal web)</option>
        </Select>
        {f.role === 'CUSTOMER' && (
          <Select id="n-client" label="Cliente *" required value={f.customerId ?? ''} onChange={(e) => setF({ ...f, customerId: e.target.value || null, siteIds: [] })}>
            <option value="">Elige el cliente</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}
          </Select>
        )}
        {f.role === 'TECHNICIAN' && (
          <Select id="n-tech" label="Técnico registrado *" required value={f.technicianId ?? ''} onChange={(e) => pickTechnician(e.target.value)}>
            <option value="">{technicians.length ? 'Elige el técnico' : 'Todos los técnicos ya tienen usuario'}</option>
            {technicians.map((t) => <option key={t.technician.id} value={t.technician.id}>{t.technician.fullName} ({t.technician.code})</option>)}
          </Select>
        )}
        <Input id="n-name" label="Nombre completo *" required value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
        <Input id="n-email" label="Correo (usuario) *" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      </div>
      {f.role === 'CUSTOMER' && detail.data && (
        <fieldset style={{ border: 0, padding: 0, marginTop: 12 }}>
          <legend className="muted">Sedes que puede ver (RN-IAM-02)</legend>
          <div className="row">
            {detail.data.sites.map(({ site }) => (
              <label key={site.id} className="row" style={{ gap: 6 }}>
                <input type="checkbox" checked={f.siteIds.includes(site.id)}
                  onChange={(e) => setF({ ...f, siteIds: e.target.checked ? [...f.siteIds, site.id] : f.siteIds.filter((s) => s !== site.id) })} />
                {site.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <button className="btn" style={{ marginTop: 16 }}
        disabled={!f.email || !f.fullName || (f.role === 'CUSTOMER' && (!f.customerId || f.siteIds.length === 0)) || (f.role === 'TECHNICIAN' && !f.technicianId)}>
        Crear usuario y generar clave temporal
      </button>
    </form>
  )
}

/** RN-IAM-02: sedes que ve un usuario cliente. El cambio aplica en su proximo inicio de sesion (van en el token). */
function SitesEditor({ customers, user, onSave, onCancel }: {
  customers: CustomersGateway; user: UserView; onSave: (siteIds: string[]) => void; onCancel: () => void
}) {
  const detail = useAsync(() => customers.detail(user.customerId!), [customers, user.customerId])
  const [sites, setSites] = useState<string[]>(user.siteIds)
  return (
    <div className="row" style={{ alignItems: 'center' }}>
      <strong>Sedes que ve {user.fullName}:</strong>
      {detail.data?.sites.map(({ site }) => (
        <label key={site.id} className="row" style={{ gap: 6 }}>
          <input type="checkbox" checked={sites.includes(site.id)}
            onChange={(e) => setSites(e.target.checked ? [...sites, site.id] : sites.filter((s) => s !== site.id))} />
          {site.name}
        </label>
      ))}
      <button className="btn btn--sm" disabled={sites.length === 0} onClick={() => onSave(sites)}>Guardar</button>
      <button className="btn btn--ghost btn--sm" onClick={onCancel}>Cancelar</button>
    </div>
  )
}
