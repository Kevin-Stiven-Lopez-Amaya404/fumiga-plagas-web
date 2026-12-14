import { describe, expect, it } from 'vitest'
import { daysUntil, licenseBadge } from './operations'

describe('dominio operations', () => {
  it('RN-OPS-02: sin CAP o con CAP vencido no puede trabajar', () => {
    expect(licenseBadge('VALID').canWork).toBe(true)
    expect(licenseBadge('EXPIRING')).toMatchObject({ canWork: true, label: 'Carné por vencer' })
    expect(licenseBadge('EXPIRED').canWork).toBe(false)
    expect(licenseBadge(null).label).toBe('Sin carné')
  })

  it('calcula días hasta una fecha', () => {
    const today = new Date(2026, 9, 20) // 20 oct 2026
    expect(daysUntil('2026-11-15', today)).toBe(26)
    expect(daysUntil('2026-10-20', today)).toBe(0)
    expect(daysUntil('2026-10-19', today)).toBe(-1)
  })
})
