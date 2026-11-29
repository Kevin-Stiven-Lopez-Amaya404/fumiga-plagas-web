import { useState, type MouseEvent } from 'react'
import { useAsync } from '../../../shared/useAsync'
import type { CustomersGateway } from '../../application/ports'
import { STATION_TYPE_LABEL, toMapPoint, type Station } from '../../domain/customers'
import './floor-plan.css'

/**
 * HU-ADM-005 / RN-CUS-06: plano de la sede con sus estaciones. Para ubicar una, se elige y se hace clic en el plano;
 * la posicion se guarda en por mil del ancho y del alto, asi no depende del tamaño de la pantalla.
 */
export function FloorPlan({ gateway, siteId, stations, onPlace }: {
  gateway: CustomersGateway
  siteId: string
  stations: Station[]
  onPlace: (station: Station, mapX: number, mapY: number) => Promise<void>
}) {
  const plan = useAsync(() => gateway.floorPlanUrl(siteId), [gateway, siteId])
  const [placing, setPlacing] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const visible = stations.filter((s) => s.status !== 'RETIRED')
  const unplaced = visible.filter((s) => s.mapX === null || s.mapY === null)

  async function upload(file: File | undefined) {
    if (!file) return
    setError(null)
    try { await gateway.uploadFloorPlan(siteId, file); await plan.reload() } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }

  async function click(e: MouseEvent<HTMLDivElement>) {
    const station = visible.find((s) => s.id === placing)
    if (!station) return
    const { mapX, mapY } = toMapPoint(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY)
    await onPlace(station, mapX, mapY)
    setPlacing('')
  }

  return (
    <section className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ margin: 0 }}>Plano de la sede</h2>
          <span className="muted">{plan.data ? `${visible.length - unplaced.length} de ${visible.length} estaciones ubicadas` : 'Sube el plano (PNG, JPEG o WebP, hasta 5 MB) para ubicar las estaciones.'}</span>
        </div>
        <label className="btn btn--ghost btn--sm">
          {plan.data ? 'Cambiar plano' : 'Subir plano'}
          <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => void upload(e.target.files?.[0])} />
        </label>
      </div>
      {(error || plan.error) && <p className="alert alert--error" role="alert">{error ?? plan.error}</p>}

      {plan.data && (
        <>
          <div className="row" style={{ margin: '12px 0' }}>
            <div className="field"><label htmlFor="fp-station">Ubicar estación</label>
              <select id="fp-station" value={placing} onChange={(e) => setPlacing(e.target.value)}>
                <option value="">Elige una estación…</option>
                {visible.map((s) => <option key={s.id} value={s.id}>{s.code}{s.mapX === null ? ' (sin ubicar)' : ''}</option>)}
              </select></div>
            {placing && <span className="muted">Haz clic en el plano donde está la estación.</span>}
          </div>
          <div className={`fp ${placing ? 'fp--placing' : ''}`} onClick={(e) => void click(e)} role="img"
            aria-label={`Plano con ${visible.length - unplaced.length} estaciones ubicadas`}>
            <img src={plan.data} alt="" draggable={false} />
            {visible.filter((s) => s.mapX !== null && s.mapY !== null).map((s) => (
              <span key={s.id} className={`fp__pin fp__pin--${s.type} ${s.status !== 'ACTIVE' ? 'fp__pin--warn' : ''}`}
                style={{ left: `${s.mapX! / 10}%`, top: `${s.mapY! / 10}%` }}
                title={`${s.code} · ${STATION_TYPE_LABEL[s.type]}${s.zone ? ` · ${s.zone}` : ''}`}>{s.code}</span>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 8 }}>
            <span className="fp__key fp__pin--EC" /> EC cebo roedores · <span className="fp__key fp__pin--UV" /> UV luz · <span className="fp__key fp__pin--TP" /> TP pegamento · borde rojo = dañada o faltante
          </p>
        </>
      )}
    </section>
  )
}
