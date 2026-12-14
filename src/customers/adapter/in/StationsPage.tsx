import QRCode from 'qrcode'
import { Fragment, useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAsync } from '../../../shared/useAsync'
import { FloorPlan } from './FloorPlan'
import type { CustomersGateway } from '../../application/ports'
import {
  allowedStatuses, countByType, STATION_STATUS, STATION_TYPE_LABEL,
  type Station, type StationStatus, type StationType,
} from '../../domain/customers'

/**
 * HU-ADM-005: estaciones de una sede, alta con codigo/QR automatico, cambio de estado e impresion de QR.
 * Cliente 2026-12-12: se crean zonas a mano y en cada zona se agregan N estaciones de golpe (ej. 7 lamparas → UV-01…UV-07).
 */
export function StationsPage({ gateway }: { gateway: CustomersGateway }) {
  const { siteId = '' } = useParams()
  const navigate = useNavigate()
  const ctx = (useLocation().state ?? {}) as { siteName?: string; customer?: string }
  const { data, error, loading, reload } = useAsync(() => gateway.stations(siteId), [gateway, siteId])
  const [actionError, setActionError] = useState<string | null>(null)
  const [form, setForm] = useState<{ type: StationType; zone: string; locationDetail: string; quantity: string }>({ type: 'EC', zone: '', locationDetail: '', quantity: '1' })
  const [printing, setPrinting] = useState(false)

  async function run(action: () => Promise<unknown>) {
    setActionError(null)
    try { await action(); await reload() } catch (e) { setActionError(e instanceof Error ? e.message : 'Error') }
  }

  function onAdd(e: FormEvent) {
    e.preventDefault()
    const quantity = Number(form.quantity)
    void run(async () => {
      if (quantity > 1) await gateway.addStations(siteId, { type: form.type, zone: form.zone.trim(), quantity })
      else await gateway.addStation(siteId, { type: form.type, zone: form.zone.trim() || undefined, locationDetail: form.locationDetail || undefined })
      setForm((f) => ({ ...f, quantity: '1', locationDetail: '' }))
    })
  }

  function changeStatus(s: Station, status: StationStatus) {
    void run(() => gateway.updateStation(s.id, { status, zone: s.zone, locationDetail: s.locationDetail, mapX: s.mapX, mapY: s.mapY }))
  }

  // Agrupadas por zona (las sin zona al final) y por codigo dentro de cada zona
  const stations = [...(data ?? [])].sort((a, b) =>
    (a.zone ?? '\uffff').localeCompare(b.zone ?? '\uffff', 'es') || a.code.localeCompare(b.code, 'es', { numeric: true }))
  const zones = [...new Set(stations.map((s) => s.zone).filter((z): z is string => !!z))]
  const counts = countByType(stations)
  const printable = stations.filter((s) => s.status !== 'RETIRED')

  if (printing) return <QrSheet stations={printable} title={`${ctx.customer ?? ''} · ${ctx.siteName ?? 'Sede'}`} onClose={() => setPrinting(false)} />

  return (
    <>
      <p className="no-print"><button className="btn btn--ghost btn--sm" onClick={() => navigate(-1)}>← Volver</button></p>
      <div className="page-head">
        <div>
          <h1>Estaciones · {ctx.siteName ?? 'Sede'}</h1>
          <p>{ctx.customer ?? ''} · {stations.length} estaciones · {STATION_TYPE_LABEL.EC} {counts.EC} · {STATION_TYPE_LABEL.UV} {counts.UV} · {STATION_TYPE_LABEL.TP} {counts.TP}</p>
        </div>
        <button className="btn btn--ghost" disabled={!printable.length} onClick={() => setPrinting(true)}>Imprimir códigos QR</button>
      </div>

      {(error || actionError) && <p className="alert alert--error" role="alert">{error ?? actionError}</p>}

      <FloorPlan gateway={gateway} siteId={siteId} stations={stations}
        onPlace={(s, mapX, mapY) => run(() => gateway.updateStation(s.id, { status: s.status, zone: s.zone, locationDetail: s.locationDetail, mapX, mapY }))} />

      <form className="card row" style={{ alignItems: 'flex-end' }} onSubmit={onAdd}>
        <div className="field"><label htmlFor="st-type">Tipo</label>
          <select id="st-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as StationType })}>
            {(Object.keys(STATION_TYPE_LABEL) as StationType[]).map((t) => <option key={t} value={t}>{t} · {STATION_TYPE_LABEL[t]}</option>)}
          </select></div>
        <div className="field"><label htmlFor="st-zone">Zona (nueva o existente)</label>
          <input id="st-zone" list="st-zones" placeholder="Bodega, cocina, perímetro…" required={Number(form.quantity) > 1}
                 value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} />
          <datalist id="st-zones">{zones.map((z) => <option key={z} value={z} />)}</datalist></div>
        <div className="field" style={{ width: 110 }}><label htmlFor="st-qty">Cantidad</label>
          <input id="st-qty" type="number" min={1} max={50} required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
        {Number(form.quantity) <= 1 && <div className="field" style={{ flex: 1 }}><label htmlFor="st-loc">Ubicación exacta</label>
          <input id="st-loc" placeholder="Muelle 2, junto al portón" value={form.locationDetail} onChange={(e) => setForm({ ...form, locationDetail: e.target.value })} /></div>}
        <button className="btn">{Number(form.quantity) > 1 ? `Agregar ${form.quantity} estaciones` : 'Agregar estación'}</button>
      </form>

      <div className="card">
        <table className="table">
          <thead><tr><th>Código</th><th>Tipo</th><th>Zona</th><th style={{ width: '28%' }}>Ubicación</th><th>QR</th><th>Estado</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="muted">Cargando…</td></tr>}
            {!loading && stations.length === 0 && <tr><td colSpan={6} className="muted">Esta sede aún no tiene estaciones. Agrégalas con el formulario de arriba; cada una sale con su código QR para imprimir y pegar en el sitio.</td></tr>}
            {stations.map((s, i) => (
              <Fragment key={s.id}>
              {(i === 0 || stations[i - 1].zone !== s.zone) && (
                <tr className="zone-row"><th colSpan={6} scope="colgroup">
                  {s.zone ?? 'Sin zona'} · {stations.filter((x) => x.zone === s.zone).length} estaciones
                </th></tr>
              )}
              <tr>
                <td><strong>{s.code}</strong></td>
                <td>{STATION_TYPE_LABEL[s.type]}</td>
                <td>{s.zone ?? '—'}</td>
                <td title={s.locationDetail ?? ''}>{s.locationDetail ?? '—'}</td>
                <td><code>{s.qrCode}</code></td>
                <td>
                  <select aria-label={`Estado de ${s.code}`} value={s.status} disabled={s.status === 'RETIRED'}
                          onChange={(e) => changeStatus(s, e.target.value as StationStatus)}>
                    {allowedStatuses(s.status).map((st) => <option key={st} value={st}>{STATION_STATUS[st].label}</option>)}
                  </select>{' '}
                  <span className={`chip ${STATION_STATUS[s.status].chip}`}>{STATION_STATUS[s.status].label}</span>
                </td>
              </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

/** Hoja imprimible: una etiqueta por estacion con su QR (el tecnico lo escanea en campo, HU-TEC-004). */
function QrSheet({ stations, title, onClose }: { stations: Station[]; title: string; onClose: () => void }) {
  const [images, setImages] = useState<Record<string, string>>({})

  useEffect(() => {
    Promise.all(stations.map(async (s) => [s.id, await QRCode.toDataURL(s.qrCode, { margin: 1, width: 240 })] as const))
      .then((pairs) => setImages(Object.fromEntries(pairs)))
  }, [stations])

  return (
    <>
      <div className="page-head no-print">
        <div><h1>Códigos QR</h1><p>{title} · {stations.length} etiquetas</p></div>
        <div className="row">
          <button className="btn btn--ghost" onClick={onClose}>Volver</button>
          <button className="btn" onClick={() => window.print()}>Imprimir</button>
        </div>
      </div>
      <div className="qr-sheet">
        {stations.map((s) => (
          <div key={s.id} className="qr-label">
            {images[s.id] ? <img src={images[s.id]} alt={`QR ${s.code}`} /> : <div style={{ height: 120 }} />}
            <strong>{s.code}</strong>
            <small>{STATION_TYPE_LABEL[s.type]}</small>
            <small>{title}</small>
          </div>
        ))}
      </div>
    </>
  )
}
