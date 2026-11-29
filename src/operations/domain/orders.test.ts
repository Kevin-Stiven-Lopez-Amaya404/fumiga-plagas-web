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
    expect(inspectionSummary('UV', { flies: 3, mosquitoes: 1, moths: 0, wasps: 0, others: 0, lampStatus: 'OK' })).toBe('4 capturas · lámpara OK')
    expect(inspectionSummary('TP', { cockroaches: 2, ants: 1, spiders: 0, others: 0 })).toBe('3 capturas')
  })
})
