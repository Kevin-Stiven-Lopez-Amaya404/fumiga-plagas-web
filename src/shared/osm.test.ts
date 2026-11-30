import { describe, expect, it } from 'vitest'
import { TILE, tilesFor, worldPx } from './osm'


describe('mapa OpenStreetMap', () => {
  it('ubica Neiva en la tesela correcta (zoom 15)', () => {
    const p = worldPx(2.9273, -75.2819, 15)
    expect(Math.floor(p.x / TILE)).toBe(9531)
    expect(Math.floor(p.y / TILE)).toBe(16117)
  })

  it('cubre toda la vista y deja el punto en el centro', () => {
    const tiles = tilesFor(2.9273, -75.2819, 15, 360, 240)
    expect(tiles.some((t) => t.x <= 180 && t.x + TILE > 180 && t.y <= 120 && t.y + TILE > 120)).toBe(true)
    expect(tiles.every((t) => t.url.startsWith('https://tile.openstreetmap.org/15/'))).toBe(true)
    expect(tiles.length).toBeGreaterThanOrEqual(4)
  })
})
