import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { CustomersGateway } from '../../../customers/application/ports'
import { attempt, Input, Notice, Select } from '../../../shared/ui'
import { useAsync } from '../../../shared/useAsync'
import type { OperationsGateway } from '../../application/ports'
import { ALERT_STATUS, ALERT_TYPE, hoursLeft, SEVERITY, type AlertSeverity, type AlertStatus, type AlertView } from '../../domain/orders'

const when = new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

/** HU-ADM-012: alertas automaticas (RN-OPS-08) y manuales, con plazo segun severidad y visita correctiva. */
export function AlertsPage({ gateway, customers }: { gateway: OperationsGateway; customers: CustomersGateway }) {
  const [filter, setFilter] = useState<{ status: AlertStatus | ''; severity: AlertSeverity | ''; customerId: string }>({ status: '', severity: '', customerId: '' })
  const alerts = useAsync(() => gateway.alerts(filter), [gateway, filter])
  const clients = useAsync(() => customers.search({}), [customers])
  const techs = useAsync(() => gateway.technicians(), [gateway])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [action, setAction] = useState<{ kind: 'visit' | 'resolve'; alert: AlertView['alert'] } | null>(null)
  const [creating, setCreating] = useState(false)

  const all = alerts.data ?? []
  const open = all.filter((a) => a.alert.status !== 'RESOLVED')
  const high = open.filter((a) => a.alert.severity === 'HIGH').length
  const overdue = open.filter((a) => a.overdue).length

  async function done(r: { ok: boolean; text: string }) {
    setMsg(r)
    if (r.ok) { setAction(null); setCreating(false) }
    await alerts.reload()
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Alertas</h1>
          <p>{open.length} abiertas · {high} urgentes · {overdue} fuera de plazo. Se crean solas al cerrar cada servicio.</p>
        </div>
        <button className="btn" onClick={() => setCreating(!creating)}>{creating ? 'Cerrar' : '+ Alerta manual'}</button>
      </div>
      <Notice msg={alerts.error ? { ok: false, text: alerts.error } : msg} />

      {creating && <ManualAlertForm customers={customers} clients={clients.data ?? []}
        onSubmit={async (input) => done(await attempt(() => gateway.createAlert(input), `Alerta "${input.title}" creada`))} />}

      {action?.kind === 'visit' && (
        <VisitForm alert={action.alert} technicians={techs.data ?? []} onCancel={() => setAction(null)}
          onSubmit={async (v) => done(await attempt(() => gateway.scheduleCorrectiveVisit(action.alert.id, v),
            `Visita correctiva programada para ${action.alert.code}. Está en la agenda; al finalizarla, la alerta se cierra sola.`))} />
      )}
      {action?.kind === 'resolve' && (
        <ResolveForm alert={action.alert} onCancel={() => setAction(null)}
          onSubmit={async (note) => done(await attempt(() => gateway.resolveAlert(action.alert.id, note), `Alerta ${action.alert.code} resuelta`))} />
      )}

      <div className="card filters">
        <Select id="a-status" label="Estado" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value as AlertStatus | '' })}>
          <option value="">Todas</option>
          {Object.entries(ALERT_STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
        </Select>
        <Select id="a-sev" label="Severidad" value={filter.severity} onChange={(e) => setFilter({ ...filter, severity: e.target.value as AlertSeverity | '' })}>
          <option value="">Todas</option>
          {Object.entries(SEVERITY).map(([v, s]) => <option key={v} value={v}>{s.label} (plazo {s.sla})</option>)}
        </Select>
        <Select id="a-client" label="Cliente" value={filter.customerId} onChange={(e) => setFilter({ ...filter, customerId: e.target.value })}>
          <option value="">Todos</option>
          {clients.data?.map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}
        </Select>
      </div>

      <div className="card">
        <table className="table">
          <thead><tr><th style={{ width: '36%' }}>Alerta</th><th>Cliente y sede</th><th>Severidad</th><th>Plazo</th><th>Estado</th><th style={{ width: 230 }}>Acciones</th></tr></thead>
          <tbody>
            {alerts.loading && <tr><td colSpan={6} className="muted">Cargando…</td></tr>}
            {!alerts.loading && all.length === 0 && <tr><td colSpan={6} className="muted">No hay alertas con estos filtros. Aparecen solas cuando el técnico reporta un hallazgo, como un roedor o una estación dañada.</td></tr>}
            {all.map(({ alert: a, overdue: late }) => {
              const left = hoursLeft(a)
              return (
                <tr key={a.id}>
                  <td style={{ whiteSpace: 'normal' }}>
                    <strong>{a.code}</strong> · <span className="muted">{ALERT_TYPE[a.type]}</span><br />
                    {a.title}
                    {a.description && <><br /><span className="muted">{a.description}</span></>}
                    {a.orderId && <><br /><Link to={`/ordenes/${a.orderId}`}>Ver orden de origen</Link></>}
                  </td>
                  <td>{a.customerName}<br /><span className="muted">{a.siteName}{a.stationCode ? ` · ${a.stationCode}` : ''}</span></td>
                  <td><span className={`chip ${SEVERITY[a.severity].chip}`}>{SEVERITY[a.severity].label}</span></td>
                  <td>
                    {a.status === 'RESOLVED'
                      ? <span className="muted">{a.resolvedAt ? when.format(new Date(a.resolvedAt)) : '—'}</span>
                      : <>{when.format(new Date(a.dueAt))}<br />
                          <span className={`chip ${late ? 'chip--bad' : 'chip--off'}`}>{late ? `Vencida hace ${-left} h` : `Faltan ${left} h`}</span></>}
                  </td>
                  <td>
                    <span className={`chip ${ALERT_STATUS[a.status].chip}`}>{ALERT_STATUS[a.status].label}</span>
                    {a.correctiveOrderId && <><br /><Link to={`/ordenes/${a.correctiveOrderId}`}>Visita correctiva</Link></>}
                    {a.resolutionNote && <><br /><span className="muted">{a.resolutionNote}</span></>}
                  </td>
                  <td>
                    {a.status !== 'RESOLVED' && (
                      <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
                        {a.status === 'OPEN' && <button className="btn btn--sm" onClick={() => setAction({ kind: 'visit', alert: a })}>Programar visita</button>}
                        <button className="btn btn--ghost btn--sm" onClick={() => setAction({ kind: 'resolve', alert: a })}>Resolver</button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

function VisitForm({ alert, technicians, onSubmit, onCancel }: {
  alert: AlertView['alert']
  technicians: { technician: { id: string; fullName: string; code: string }; licenseStatus: string | null }[]
  onSubmit: (v: { date: string; slotStart: string; slotEnd: string; technicianId: string | null }) => void
  onCancel: () => void
}) {
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
  const [v, setV] = useState({ date: tomorrow, slotStart: '08:00', slotEnd: '09:00', technicianId: '' })
  function submit(e: FormEvent) {
    e.preventDefault()
    onSubmit({ ...v, technicianId: v.technicianId || null })
  }
  return (
    <form className="card" onSubmit={submit}>
      <h2>Visita correctiva para {alert.code}</h2>
      <p className="muted">{alert.title} · {alert.customerName}, {alert.siteName}. {alert.stationCode ? `Solo se revisa ${alert.stationCode}.` : 'Se revisan todas las estaciones de la sede.'}</p>
      <div className="grid3">
        <Input id="v-date" label="Fecha *" type="date" required value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} />
        <Input id="v-start" label="Desde *" type="time" required value={v.slotStart} onChange={(e) => setV({ ...v, slotStart: e.target.value })} />
        <Input id="v-end" label="Hasta *" type="time" required value={v.slotEnd} onChange={(e) => setV({ ...v, slotEnd: e.target.value })} />
        <Select id="v-tech" label="Técnico" value={v.technicianId} onChange={(e) => setV({ ...v, technicianId: e.target.value })}>
          <option value="">Sin asignar (se asigna en la agenda)</option>
          {technicians.filter((t) => t.licenseStatus && t.licenseStatus !== 'EXPIRED')
            .map((t) => <option key={t.technician.id} value={t.technician.id}>{t.technician.fullName} ({t.technician.code})</option>)}
        </Select>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn">Programar visita</button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  )
}

function ResolveForm({ alert, onSubmit, onCancel }: { alert: AlertView['alert']; onSubmit: (note: string) => void; onCancel: () => void }) {
  const [note, setNote] = useState('')
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); onSubmit(note) }}>
      <h2>Resolver {alert.code}</h2>
      <Input id="r-note" label="¿Cómo se resolvió? *" required value={note} onChange={(e) => setNote(e.target.value)}
        placeholder="Ej.: se selló el punto de ingreso en el muelle 3" />
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn" disabled={!note.trim()}>Marcar como resuelta</button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  )
}

function ManualAlertForm({ customers, clients, onSubmit }: {
  customers: CustomersGateway
  clients: { id: string; legalName: string }[]
  onSubmit: (input: { customerId: string; siteId: string; customerName: string; siteName: string; severity: AlertSeverity; title: string; description: string }) => void
}) {
  const [f, setF] = useState({ customerId: '', siteId: '', severity: 'MEDIUM' as AlertSeverity, title: '', description: '' })
  const detail = useAsync(async () => (f.customerId ? customers.detail(f.customerId) : null), [customers, f.customerId])
  const site = detail.data?.sites.find((s) => s.site.id === f.siteId)?.site
  function submit(e: FormEvent) {
    e.preventDefault()
    onSubmit({ ...f, customerName: detail.data?.customer.legalName ?? '', siteName: site?.name ?? '' })
  }
  return (
    <form className="card" onSubmit={submit}>
      <h2>Nueva alerta manual</h2>
      <div className="grid3">
        <Select id="m-client" label="Cliente *" required value={f.customerId} onChange={(e) => setF({ ...f, customerId: e.target.value, siteId: '' })}>
          <option value="">Elige el cliente</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}
        </Select>
        <Select id="m-site" label="Sede *" required value={f.siteId} onChange={(e) => setF({ ...f, siteId: e.target.value })}>
          <option value="">{f.customerId ? 'Elige la sede' : 'Primero el cliente'}</option>
          {detail.data?.sites.map(({ site: s }) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
        <Select id="m-sev" label="Severidad *" value={f.severity} onChange={(e) => setF({ ...f, severity: e.target.value as AlertSeverity })}>
          {Object.entries(SEVERITY).map(([v, s]) => <option key={v} value={v}>{s.label} (plazo {s.sla})</option>)}
        </Select>
      </div>
      <div className="grid2">
        <Input id="m-title" label="Título *" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ej.: avistamiento de cucarachas en cocina" />
        <Input id="m-desc" label="Detalle" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <button className="btn" style={{ marginTop: 16 }} disabled={!f.siteId || !f.title.trim()}>Crear alerta</button>
    </form>
  )
}
