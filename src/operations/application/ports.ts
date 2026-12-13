import type { License, Product, ProductLot, ProductSummary, Technician, TechnicianSummary } from '../domain/operations'
import type { AlertSeverity, AlertStatus, AlertView, Dashboard, TrackingPosition, OrderDetail, OrderStatus, RecurrenceFrequency, ServiceOrder } from '../domain/orders'
import type { Satisfaction, SurveyAnswer } from '../domain/survey'

export interface LicenseInput { number: string; issuer: string; issuedOn: string; expiresOn: string }

export interface NewOrderInput {
  customerId: string
  siteId: string
  serviceType: string
  date: string
  slotStart: string
  slotEnd: string
  technicianId: string | null
  recurrence: RecurrenceFrequency
  until: string | null
  products: { productId: string; dose: string }[]
  /** Cobro por servicio: valor antes de IVA; null = se pone despues. El tecnico nunca lo ve. */
  priceCop: number | null
}

export interface OrderFilter { from?: string; to?: string; status?: OrderStatus | ''; technicianId?: string; customerId?: string; unassigned?: boolean }

export interface OperationsGateway {
  technicians(): Promise<TechnicianSummary[]>
  registerTechnician(input: { fullName: string; document: string; phone: string; email: string; zone: string; dailyCapacity: number; license: LicenseInput }): Promise<Technician>
  renewLicense(technicianId: string, license: LicenseInput): Promise<License>
  products(): Promise<ProductSummary[]>
  registerProduct(input: { commercialName: string; activeIngredient: string; registryNumber: string; category: string; unit: string; minStock: number }): Promise<Product>
  addLot(productId: string, lot: { lotNumber: string; expiresOn: string; stock: number }): Promise<ProductLot>
  // R2: ordenes y agenda
  orders(filter: OrderFilter): Promise<ServiceOrder[]>
  createOrder(input: NewOrderInput): Promise<ServiceOrder[]>
  orderDetail(id: string): Promise<OrderDetail>
  assign(id: string, data: { technicianId: string | null; date?: string; slotStart?: string; slotEnd?: string }): Promise<ServiceOrder>
  cancel(id: string, reason: string): Promise<ServiceOrder>
  setPrice(id: string, priceCop: number): Promise<OrderDetail>
  photoUrl(orderId: string, photoId: string): Promise<string>
  // R4: alertas (HU-ADM-012)
  alerts(filter: { status?: AlertStatus | ''; severity?: AlertSeverity | ''; customerId?: string }): Promise<AlertView[]>
  createAlert(input: { customerId: string; siteId: string; customerName: string; siteName: string; severity: AlertSeverity; title: string; description: string }): Promise<AlertView>
  scheduleCorrectiveVisit(alertId: string, visit: { date: string; slotStart: string; slotEnd: string; technicianId: string | null }): Promise<ServiceOrder>
  resolveAlert(alertId: string, note: string): Promise<AlertView>
  // R5: tablero (HU-ADM-015)
  dashboard(): Promise<Dashboard>
  /** Encuesta de satisfacción: qué gustó y qué mejorar (últimos 90 días). */
  satisfaction(): Promise<Satisfaction>
  /** Tecnicos en camino o en una sede (solo durante la visita). */
  tracking(): Promise<TrackingPosition[]>
}

/** Cliente 2026-12-12: encuesta del servicio por enlace publico firmado (correo y WhatsApp), sin sesion. */
export interface Survey { orderCode: string; customerName: string; siteName: string; date: string; technicianName: string | null; rated: boolean }
export interface PublicSurvey {
  get(token: string): Promise<Survey>
  answer(token: string, answer: SurveyAnswer): Promise<void>
}
