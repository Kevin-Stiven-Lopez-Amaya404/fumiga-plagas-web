import { describe, expect, it } from 'vitest'
import { lastSixMonths } from './DashboardPage'

describe('lastSixMonths (HU-ADM-015)', () => {
  it('completa los 6 meses con cero y cruza el cambio de año', () => {
    const r = lastSixMonths('2026-02', [{ month: '2026-01', insects: 7, rodents: 1 }])
    expect(r.map((m) => m.month)).toEqual(['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02'])
    expect(r[4]).toEqual({ month: '2026-01', insects: 7, rodents: 1 })
    expect(r[5].insects).toBe(0)
  })
})
