import { describe, expect, it } from 'vitest'
import { allowedStatuses, countByType, normalizeNit, type Station } from './customers'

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
