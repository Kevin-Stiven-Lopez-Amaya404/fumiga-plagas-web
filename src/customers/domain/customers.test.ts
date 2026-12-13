import { describe, expect, it } from 'vitest'
import { allowedStatuses, countByType, normalizeDocument, normalizeNit, type Station } from './customers'

const st = (type: Station['type'], status: Station['status']): Station =>
  ({ id: type + status, siteId: 's', type, code: type + '-01', zone: null, locationDetail: null, qrCode: 'q', status, mapX: null, mapY: null })

describe('dominio customers', () => {
  it('RN-CUS-01: normaliza el NIT en cualquier formato de 10 dígitos', () => {
    expect(normalizeNit('9001234567')).toBe('900.123.456-7')
    expect(normalizeNit('900123456-7')).toBe('900.123.456-7')
    expect(normalizeNit('900.123.456-7')).toBe('900.123.456-7')
    expect(normalizeNit('12345')).toBeNull()
  })

  it('cuenta estaciones por tipo sin las retiradas', () => {
    expect(countByType([st('EC', 'ACTIVE'), st('EC', 'DAMAGED'), st('UV', 'RETIRED'), st('TP', 'MISSING')]))
      .toEqual({ EC: 2, UV: 0, TP: 1 })
  })

  it('RN-CUS-05: una estación retirada no vuelve a otro estado', () => {
    expect(allowedStatuses('RETIRED')).toEqual(['RETIRED'])
    expect(allowedStatuses('DAMAGED')).toContain('ACTIVE')
  })
})

describe('toMapPoint (RN-CUS-06)', () => {
  it('convierte el clic a por mil del plano y no se sale de 0..1000', async () => {
    const { toMapPoint } = await import('./customers')
    const box = { left: 100, top: 50, width: 400, height: 200 }
    expect(toMapPoint(box, 300, 150)).toEqual({ mapX: 500, mapY: 500 })
    expect(toMapPoint(box, 90, 260)).toEqual({ mapX: 0, mapY: 1000 })
  })
})

describe('normalizeDocument (cobro por servicio)', () => {
  it('empresa usa el NIT; persona acepta cedula con puntos y rechaza letras o largos fuera de 5 a 12', () => {
    expect(normalizeDocument('COMPANY', '9001234567')).toBe('900.123.456-7')
    expect(normalizeDocument('PERSON', '1.012.345.678')).toBe('1012345678')
    expect(normalizeDocument('PERSON', '12AB')).toBeNull()
    expect(normalizeDocument('PERSON', '1234')).toBeNull()
  })
})
