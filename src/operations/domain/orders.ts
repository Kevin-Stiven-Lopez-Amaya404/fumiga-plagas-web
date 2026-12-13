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
  applications: { id: string; productName: string; activeIngredient: string | null; registryNumber: string; lotNumber: string; quantity: number; unit: string
    area: string | null; targetPest: string | null; method: string | null; controlType: 'CHEMICAL' | 'PHYSICAL' | null }[]
  signatures: { signer: 'TECHNICIAN' | 'CUSTOMER'; signerName: string; signerDocument?: string | null; svgPath: string; signedAt: string }[]
  /** FMP-SST-F-037: percepción de infestación y hallazgos generales (órdenes viejas: vacío). */
  visit?: { infestationLevel: string | null; findings: string | null; startedAt: string | null; finalizedAt: string | null }
  photos: { id: string; stationId: string | null; takenAt: string }[]
  missingToFinalize: string[]
  /** Cobro por servicio: valor antes de IVA (null = sin valor; sin valor no sale cuenta de cobro). */
  priceCop?: number | null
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

// Casillas "TIPO DE SERVICIO REQUERIDO" del formato FMP-SST-F-037; la orden guarda las marcadas separadas por coma.
export const SERVICE_TYPES = ['Control general', 'Desinsectación', 'Lavado y desinfección de tanques', 'Desratización', 'Poda y jardinería']
export const INFESTATION_LABEL: Record<string, string> = { HIGH: 'Alta', MEDIUM: 'Media', LOW: 'Baja', NONE: 'Sin evidencia' }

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
/** Resumen de la inspeccion; agrega la brecha estructural si el tecnico la marco (RN-OPS-08). */
export function inspectionSummary(type: 'EC' | 'UV' | 'TP', data: Record<string, number | boolean | string>): string {
  const base = baseSummary(type, data)
  return data.structuralBreach ? `${base} · brecha estructural` : base
}

function baseSummary(type: 'EC' | 'UV' | 'TP', data: Record<string, number | boolean | string>): string {
  if (type === 'EC') {
    const status: Record<string, string> = { GOOD: 'buena', LOOSE: 'suelta', DAMAGED: 'dañada', MISSING: 'faltante', REPLACED: 'reemplazada' }
    // FMP-SST-F-036: con peso se muestra "5 → 2 g (60%)"; las órdenes viejas solo traen el %
    const bait = data.baitFinalG !== undefined ? `Cebo ${data.baitInitialG} → ${data.baitFinalG} g (${data.baitConsumptionPct}%)` : `Cebo ${data.baitConsumptionPct}%`
    return [bait, data.rodenticide ? String(data.rodenticide) : null, EVIDENCE_LABEL[String(data.evidence)] ?? (data.rodentCaptured ? 'roedor capturado' : null),
      data.baitReplaced ? 'cebo repuesto' : null, `estación ${status[String(data.stationStatus)] ?? data.stationStatus}`]
      .filter(Boolean).join(' · ')
  }
  const counters = type === 'UV' ? UV_SPECIES : TP_SPECIES
  const total = Object.keys(counters).reduce((sum, k) => sum + Number(data[k] ?? 0), 0)
  if (type === 'TP') return `${total} capturas`
  // FMP-SST-F-034: detalle por especie (el rango lo calcula el servidor para la gráfica)
  const detail = Object.entries(counters).filter(([k]) => Number(data[k] ?? 0) > 0).map(([k, label]) => `${label} ${data[k]}`).join(', ')
  return [`${total} capturas${data.catchRange !== undefined ? ` (${data.catchRange})` : ''}`, detail || null,
    data.unitCleaned ? 'unidad limpiada' : null, LAMP_LABEL[String(data.lampStatus)] ?? data.lampStatus].filter(Boolean).join(' · ')
}

const UV_SPECIES: Record<string, string> = { flies: 'moscas', mosquitoes: 'zancudos', midges: 'mosquitos', moths: 'polillas', wasps: 'avispas', others: 'otros' }
const TP_SPECIES: Record<string, string> = { cockroaches: 'cucarachas', ants: 'hormigas', spiders: 'arañas', others: 'otros' }
const LAMP_LABEL: Record<string, string> = { OK: 'lámpara OK', TUBE_BROKEN: 'tubo fundido', NEEDS_CLEANING: 'requiere limpieza', BALLAST_FAILING: 'balastro fallando' }
const EVIDENCE_LABEL: Record<string, string | null> = {
  NONE: null, ALIVE: 'roedor capturado vivo', DEAD: 'roedor capturado muerto', TRACES: 'rastros o excremento', GNAWED: 'cebo roído',
}

// ---------- HU-ADM-012: alertas (RN-OPS-08) ----------
export type AlertSeverity = 'HIGH' | 'MEDIUM' | 'LOW'
export type AlertStatus = 'OPEN' | 'SCHEDULED' | 'RESOLVED'
export type AlertType = 'RODENT_CAPTURED' | 'STRUCTURAL_BREACH' | 'HIGH_BAIT_CONSUMPTION' | 'HIGH_CAPTURES' | 'STATION_DAMAGED' | 'STATION_MISSING' | 'LAMP_FAILURE'
  | 'STATION_NOT_INSPECTED' | 'MANUAL' | 'CUSTOMER_REQUEST'

export interface Alert {
  id: string
  code: string
  customerId: string
  siteId: string
  customerName: string
  siteName: string
  orderId: string | null
  stationId: string | null
  stationCode: string | null
  type: AlertType
  severity: AlertSeverity
  title: string
  description: string | null
  status: AlertStatus
  correctiveOrderId: string | null
  createdAt: string
  dueAt: string
  resolvedAt: string | null
  resolutionNote: string | null
}

export interface AlertView { alert: Alert; overdue: boolean }

export const SEVERITY: Record<AlertSeverity, { label: string; chip: string; sla: string }> = {
  HIGH: { label: 'Alta', chip: 'chip--bad', sla: '24 h' },
  MEDIUM: { label: 'Media', chip: 'chip--warn', sla: '72 h' },
  LOW: { label: 'Baja', chip: 'chip--off', sla: '7 días' },
}

export const ALERT_STATUS: Record<AlertStatus, { label: string; chip: string }> = {
  OPEN: { label: 'Abierta', chip: 'chip--warn' },
  SCHEDULED: { label: 'Visita programada', chip: 'chip--ok' },
  RESOLVED: { label: 'Resuelta', chip: 'chip--off' },
}

export const ALERT_TYPE: Record<AlertType, string> = {
  RODENT_CAPTURED: 'Roedor capturado', STRUCTURAL_BREACH: 'Brecha estructural', HIGH_BAIT_CONSUMPTION: 'Consumo alto de cebo', HIGH_CAPTURES: 'Capturas altas', STATION_DAMAGED: 'Estación dañada',
  STATION_MISSING: 'Estación faltante', LAMP_FAILURE: 'Lámpara UV', STATION_NOT_INSPECTED: 'Sin inspeccionar',
  MANUAL: 'Manual', CUSTOMER_REQUEST: 'Solicitud del cliente',
}

/** Horas que faltan para el plazo (negativo = vencida). */
export function hoursLeft(a: Alert, now: number = Date.now()): number {
  return Math.round((Date.parse(a.dueAt) - now) / 3_600_000)
}

// ---------- HU-ADM-015: tablero ----------
export interface Dashboard {
  today: string
  todayByStatus: Partial<Record<OrderStatus, number>>
  /** rating: promedio de calificaciones de clientes, últimos 90 días (null si no tiene) */
  technicians: { code: string; fullName: string; orders: number; finalized: number; rating?: number | null; ratings?: number }[]
  unassignedUpcoming: number
  monthScheduled: number
  monthFinalized: number
  openAlertsBySeverity: Record<AlertSeverity, number>
  overdueAlerts: number
  licenses: { code: string; fullName: string; expiresOn: string; expired: boolean }[]
  lowStockProducts: number
  captures: { month: string; insects: number; rodents: number }[]
  /** Lámparas UV del mes por rango de capturas (cliente 2026-12-12) */
  uvRanges?: { range: string; lamps: number }[]
}

/** Seguimiento en vivo (operations GET /orders/tracking): tecnicos en camino o en una sede ahora. */
export interface TrackingPosition {
  orderId: string; orderCode: string; status: 'EN_ROUTE' | 'IN_PROGRESS'; technicianName: string; customerName: string
  siteName: string; siteAddress: string; lat: number; lng: number; accuracyM: number | null; recordedAt: string
}
