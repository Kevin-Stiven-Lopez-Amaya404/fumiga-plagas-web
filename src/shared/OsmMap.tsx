import { useLayoutEffect, useRef, useState } from 'react'
import { tilesFor, worldPx } from './osm'

export interface MapMarker { id: string; lat: number; lng: number; label: string; tone?: 'route' | 'site' }

/** Encuadre: centro y el mayor zoom (hasta 16) en que caben todos los marcadores. */
function fit(markers: MapMarker[], width: number, height: number): { lat: number; lng: number; zoom: number } {
  const lat = markers.reduce((s, m) => s + m.lat, 0) / markers.length
  const lng = markers.reduce((s, m) => s + m.lng, 0) / markers.length
  for (let zoom = 16; zoom > 3; zoom--) {
    const c = worldPx(lat, lng, zoom)
    const inside = markers.every((m) => {
      const p = worldPx(m.lat, m.lng, zoom)
      return Math.abs(p.x - c.x) < width / 2 - 30 && Math.abs(p.y - c.y) < height / 2 - 30
    })
    if (inside) return { lat, lng, zoom }
  }
  return { lat, lng, zoom: 3 }
}

/** Mapa de OpenStreetMap (decision del dueno: gratis, sin clave) con marcadores; sin dependencias. */
export function OsmMap({ markers, height = 320 }: { markers: MapMarker[]; height?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    setWidth(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const view = width && markers.length ? fit(markers, width, height) : null
  const center = view ? worldPx(view.lat, view.lng, view.zoom) : null

  return (
    <div ref={ref} className="osm" style={{ height }} role="img"
      aria-label={`Mapa: ${markers.map((m) => m.label).join('; ') || 'sin técnicos en ruta'}`}>
      {view && tilesFor(view.lat, view.lng, view.zoom, width, height).map((t) => (
        <img key={t.key} src={t.url} alt="" className="osm__tile" style={{ left: t.x, top: t.y }} />
      ))}
      {view && center && markers.map((m) => {
        const p = worldPx(m.lat, m.lng, view.zoom)
        return (
          <span key={m.id} className={`osm__marker osm__marker--${m.tone ?? 'route'}`} title={m.label}
            style={{ left: p.x - center.x + width / 2, top: p.y - center.y + height / 2 }} />
        )
      })}
      <span className="osm__credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></span>
    </div>
  )
}
