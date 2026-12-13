import { describe, expect, it } from 'vitest'
import { addDays, hhmm, inspectionSummary, workWeek } from './orders'

describe('dominio órdenes (web)', () => {
  it('la semana laboral va de lunes a sábado', () => {
    expect(workWeek('2026-10-22')).toEqual(['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24'])
    expect(workWeek('2026-10-25')[0]).toBe('2026-10-19') // domingo -> semana que termino
    expect(addDays('2026-10-31', 1)).toBe('2026-11-01')
  })

  it('formatea horas en 24 h (RNF-02)', () => {
    expect(hhmm('15:30:00')).toBe('15:30')
  })

  it('resume la inspección según el tipo de estación (RN-OPS-05)', () => {
    expect(inspectionSummary('EC', { baitConsumptionPct: 75, rodentCaptured: true, baitReplaced: true, stationStatus: 'DAMAGED' }))
      .toBe('Cebo 75% · roedor capturado · cebo repuesto · estación dañada')
    expect(inspectionSummary('UV', { flies: 3, mosquitoes: 1, moths: 0, wasps: 0, others: 0, lampStatus: 'OK' })).toBe('4 capturas · moscas 3, zancudos 1 · lámpara OK')
    expect(inspectionSummary('TP', { cockroaches: 2, ants: 1, spiders: 0, others: 0 })).toBe('3 capturas')
  })

  it('muestra el rango de la lámpara y la evidencia de roedor (cliente 2026-12-12)', () => {
    expect(inspectionSummary('UV', { flies: 150, moths: 8, midges: 0, catchRange: '100+', unitCleaned: true, lampStatus: 'OK' }))
      .toBe('158 capturas (100+) · moscas 150, polillas 8 · unidad limpiada · lámpara OK')
    expect(inspectionSummary('EC', { baitInitialG: 5, baitFinalG: 2, baitConsumptionPct: 60, rodenticide: 'Brodifacoum', evidence: 'NONE', stationStatus: 'LOOSE' }))
      .toBe('Cebo 5 → 2 g (60%) · Brodifacoum · estación suelta')
    expect(inspectionSummary('EC', { baitConsumptionPct: 50, evidence: 'DEAD', rodentCaptured: true, baitReplaced: false, stationStatus: 'GOOD' }))
      .toBe('Cebo 50% · roedor capturado muerto · estación buena')
    expect(inspectionSummary('EC', { baitConsumptionPct: 0, evidence: 'NONE', rodentCaptured: false, baitReplaced: false, stationStatus: 'GOOD' }))
      .toBe('Cebo 0% · estación buena')
  })
})

describe('hoursLeft (RN-OPS-13)', () => {
  it('cuenta las horas al plazo y da negativo si ya venció', async () => {
    const { hoursLeft } = await import('./orders')
    const now = Date.parse('2026-11-29T12:00:00Z')
    const alert = (dueAt: string) => ({ dueAt }) as Parameters<typeof hoursLeft>[0]
    expect(hoursLeft(alert('2026-11-30T12:00:00Z'), now)).toBe(24)
    expect(hoursLeft(alert('2026-11-29T09:00:00Z'), now)).toBe(-3)
  })
})

describe('inspectionSummary con brecha (RN-OPS-08)', () => {
  it('agrega la brecha estructural al resumen', async () => {
    const { inspectionSummary } = await import('./orders')
    expect(inspectionSummary('TP', { cockroaches: 2, structuralBreach: true })).toBe('2 capturas · brecha estructural')
    expect(inspectionSummary('TP', { cockroaches: 2, structuralBreach: false })).toBe('2 capturas')
  })
})
