// Dominio customers en el frontend: tipos segun el contrato de la API y reglas de UI puras (sin React ni fetch).

export type CustomerStatus = 'ACTIVE' | 'INACTIVE'
/** Cobro por servicio (2026-12-13): empresa con NIT o persona (una casa) con cedula. */
export type CustomerKind = 'COMPANY' | 'PERSON'
export type Frequency = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'
export type StationType = 'EC' | 'UV' | 'TP'
export type StationStatus = 'ACTIVE' | 'DAMAGED' | 'MISSING' | 'RETIRED'

export interface CustomerSummary {
  id: string
  kind: CustomerKind
  nit: string
  legalName: string
  city: string
  status: CustomerStatus
  planName: string | null
  siteCount: number
}

export interface Site { id: string; customerId: string; name: string; address: string; city: string; propertyType: string | null }
export interface Contact { id: string; fullName: string; role: string | null; email: string; phone: string | null; primary: boolean }
export interface Plan { id: string; code: string; name: string; frequency: Frequency; certificateValidityDays: number; baseFeeCop: number }
export interface Contract { id: string; planId: string; monthlyFeeCop: number | null; startsOn: string; endsOn: string; status: 'ACTIVE' | 'ENDED' }

export interface CustomerDetail {
  customer: { id: string; kind: CustomerKind; nit: { value: string }; legalName: string; city: string; sector: string | null; status: CustomerStatus; chargesVat: boolean }
  sites: { site: Site; stationCount: number }[]
  contacts: Contact[]
  contract: Contract | null
  plan: Plan | null
}

export interface Station {
  id: string
  siteId: string
  type: StationType
  code: string
  zone: string | null
  locationDetail: string | null
  qrCode: string
  status: StationStatus
  mapX: number | null
  mapY: number | null
}

export const FREQUENCY_LABEL: Record<Frequency, string> = { WEEKLY: 'Semanal', BIWEEKLY: 'Quincenal', MONTHLY: 'Mensual' }

export const STATION_TYPE_LABEL: Record<StationType, string> = {
  EC: 'Cebo roedores',
  UV: 'Luz UV voladores',
  TP: 'Pegamento rastreros',
}

export const STATION_STATUS: Record<StationStatus, { label: string; chip: string }> = {
  ACTIVE: { label: 'Activa', chip: 'chip--ok' },
  DAMAGED: { label: 'Dañada', chip: 'chip--warn' },
  MISSING: { label: 'Faltante', chip: 'chip--bad' },
  RETIRED: { label: 'Retirada', chip: 'chip--off' },
}

/** RN-CUS-01 en el formulario: acepta "900123456-7", "9001234567" o "900.123.456-7". */
export function normalizeNit(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')
  if (digits.length !== 10) return null
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits[9]}`
}

/** Documento segun el tipo: NIT normalizado para empresa, cedula de 5 a 12 digitos para persona. */
export function normalizeDocument(kind: CustomerKind, raw: string): string | null {
  if (kind === 'COMPANY') return normalizeNit(raw)
  const digits = raw.replace(/[.\s]/g, '')
  return /^\d{5,12}$/.test(digits) ? digits : null
}

/** Resumen por tipo para la cabecera de Estaciones: { EC: 14, UV: 6, TP: 8 } (sin retiradas). */
export function countByType(stations: Station[]): Record<StationType, number> {
  const counts: Record<StationType, number> = { EC: 0, UV: 0, TP: 0 }
  for (const s of stations) if (s.status !== 'RETIRED') counts[s.type]++
  return counts
}

/** RN-CUS-05: una retirada no vuelve a ningun estado. */
export function allowedStatuses(current: StationStatus): StationStatus[] {
  return current === 'RETIRED' ? ['RETIRED'] : ['ACTIVE', 'DAMAGED', 'MISSING', 'RETIRED']
}

/** RN-CUS-06: convierte un clic sobre el plano a por mil del ancho y del alto (0 a 1000). */
export function toMapPoint(box: { left: number; top: number; width: number; height: number }, clientX: number, clientY: number) {
  const clamp = (v: number) => Math.max(0, Math.min(1000, Math.round(v)))
  return { mapX: clamp(((clientX - box.left) / box.width) * 1000), mapY: clamp(((clientY - box.top) / box.height) * 1000) }
}
