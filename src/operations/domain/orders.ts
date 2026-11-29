// Dominio de ordenes en el frontend: tipos del contrato y reglas de UI puras.

export type OrderStatus = 'SCHEDULED' | 'EN_ROUTE' | 'IN_PROGRESS' | 'FINALIZED' | 'CANCELLED'
export type RecurrenceFrequency = 'ONCE' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'

export interface ScopeStation { stationId: string; type: 'EC' | 'UV' | 'TP'; code: string; zone: string | null; qrCode: string }

export interface ServiceOrder {
  id: string
  code: string
  customerId: string
  siteId: string
  site: { customerName: string; siteName: string; siteAddress: string; contactName: string | null; contactPhone: string | null }
  serviceType: string
  date: string
  slotStart: string
  slotEnd: string
  technicianId: string | null
  status: OrderStatus
  cancelReason: string | null
  recurrenceGroupId: string | null
  scope: ScopeStation[]
  plannedProducts: { productId: string; name: string; dose: string | null }[]
}

export interface OrderDetail {
  order: ServiceOrder
  inspections: { id: string; stationId: string; stationType: 'EC' | 'UV' | 'TP'; data: Record<string, number | boolean | string>; observation: string | null; recordedAt: string }[]
  skippedStations: Record<string, string>
  applications: { id: string; productName: string; registryNumber: string; lotNumber: string; quantity: number; unit: string; area: string | null }[]
  signatures: { signer: 'TECHNICIAN' | 'CUSTOMER'; signerName: string; svgPath: string; signedAt: string }[]
  photos: { id: string; stationId: string | null; takenAt: string }[]
  missingToFinalize: string[]
}

export const ORDER_STATUS: Record<OrderStatus, { label: string; chip: string }> = {
  SCHEDULED: { label: 'Programada', chip: 'chip--off' },
  EN_ROUTE: { label: 'En ruta', chip: 'chip--warn' },
  IN_PROGRESS: { label: 'En ejecución', chip: 'chip--warn' },
  FINALIZED: { label: 'Finalizada', chip: 'chip--ok' },
  CANCELLED: { label: 'Cancelada', chip: 'chip--bad' },
}

export const RECURRENCE_LABEL: Record<RecurrenceFrequency, string> = {
  ONCE: 'Única', WEEKLY: 'Semanal', BIWEEKLY: 'Quincenal', MONTHLY: 'Mensual',
}

export const SERVICE_TYPES = [
  'Control integral de roedores', 'Control de voladores', 'Control de rastreros', 'Fumigación general', 'Desinfección ambiental',
]

/** "09:00:00" -> "09:00" (RNF-02: 24 h). */
export function hhmm(time: string): string {
  return time.slice(0, 5)
}

export function isPlannable(o: ServiceOrder): boolean {
  return o.status === 'SCHEDULED' || o.status === 'EN_ROUTE'
}

/** Lunes de la semana de una fecha ISO, y los 6 dias de trabajo (lunes a sabado). */
export function workWeek(isoDate: string): string[] {
  const d = new Date(isoDate + 'T00:00:00Z')
  const monday = new Date(d)
  monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return Array.from({ length: 6 }, (_, i) => {
    const x = new Date(monday)
    x.setUTCDate(monday.getUTCDate() + i)
    return x.toISOString().slice(0, 10)
  })
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Resumen legible del resultado de una inspeccion segun el tipo de estacion (RN-OPS-05). */
export function inspectionSummary(type: 'EC' | 'UV' | 'TP', data: Record<string, number | boolean | string>): string {
  if (type === 'EC') {
    const status: Record<string, string> = { GOOD: 'buena', DAMAGED: 'dañada', MISSING: 'faltante', REPLACED: 'reemplazada' }
    return [`Cebo ${data.baitConsumptionPct}%`, data.rodentCaptured ? 'roedor capturado' : null,
      data.baitReplaced ? 'cebo repuesto' : null, `estación ${status[String(data.stationStatus)] ?? data.stationStatus}`]
      .filter(Boolean).join(' · ')
  }
  const keys = type === 'UV' ? ['flies', 'mosquitoes', 'moths', 'wasps', 'others'] : ['cockroaches', 'ants', 'spiders', 'others']
  const total = keys.reduce((sum, k) => sum + Number(data[k] ?? 0), 0)
  const lamp: Record<string, string> = { OK: 'lámpara OK', TUBE_BROKEN: 'tubo fundido', NEEDS_CLEANING: 'requiere limpieza', BALLAST_FAILING: 'balastro fallando' }
  return type === 'UV' ? `${total} capturas · ${lamp[String(data.lampStatus)] ?? data.lampStatus}` : `${total} capturas`
}
