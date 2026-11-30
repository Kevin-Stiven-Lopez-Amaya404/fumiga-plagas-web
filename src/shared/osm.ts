// Mapa con teselas de OpenStreetMap (decisión del dueño: gratis, sin clave). Matemática estándar "slippy map".
export const TILE = 256

/** Posición en píxeles del mundo (a un zoom) de una coordenada. */
export function worldPx(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const n = 2 ** zoom * TILE
  const rad = (lat * Math.PI) / 180
  return {
    x: ((lng + 180) / 360) * n,
    y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n,
  }
}

/** Teselas que cubren una vista de width×height centrada en (lat, lng), con su posición dentro de la vista. */
export function tilesFor(lat: number, lng: number, zoom: number, width: number, height: number) {
  const c = worldPx(lat, lng, zoom)
  const left = c.x - width / 2
  const top = c.y - height / 2
  const max = 2 ** zoom
  const tiles: { key: string; url: string; x: number; y: number }[] = []
  for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + width) / TILE); tx++) {
    for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + height) / TILE); ty++) {
      if (ty < 0 || ty >= max) continue
      const wx = ((tx % max) + max) % max
      tiles.push({ key: `${zoom}/${tx}/${ty}`, url: `https://tile.openstreetmap.org/${zoom}/${wx}/${ty}.png`, x: tx * TILE - left, y: ty * TILE - top })
    }
  }
  return tiles
}
