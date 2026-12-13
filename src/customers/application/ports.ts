import type { CustomerDetail, CustomerKind, CustomerStatus, CustomerSummary, Plan, Site, Station, StationStatus, StationType } from '../domain/customers'

export interface NewCustomerInput {
  kind: CustomerKind
  nit: string
  chargesVat: boolean
  legalName: string
  city: string
  sector: string
  sites: { name: string; address: string; city?: string; propertyType?: string }[]
  contact: { fullName: string; role: string; email: string; phone: string }
  /** opcionales: solo clientes con contrato fijo */
  planCode?: string
  monthlyFeeCop?: number
  startsOn?: string
  endsOn?: string
}

/** Puerto de salida del modulo customers (lo implementa adapter/out con HTTP). */
export interface CustomersGateway {
  search(filter: { q?: string; status?: CustomerStatus | ''; city?: string }): Promise<CustomerSummary[]>
  detail(id: string): Promise<CustomerDetail>
  create(input: NewCustomerInput): Promise<string>
  update(id: string, data: { legalName: string; city: string; sector: string; chargesVat: boolean }): Promise<void>
  deactivate(id: string): Promise<void>
  addSite(customerId: string, site: { name: string; address: string; city?: string; propertyType?: string }): Promise<Site>
  plans(): Promise<Plan[]>
  stations(siteId: string): Promise<Station[]>
  addStation(siteId: string, data: { type: StationType; zone?: string; locationDetail?: string }): Promise<Station>
  /** Cliente 2026-12-12: N estaciones de un tipo en una zona, de golpe */
  addStations(siteId: string, data: { type: StationType; zone: string; quantity: number }): Promise<Station[]>
  updateStation(id: string, data: { status: StationStatus; zone: string | null; locationDetail: string | null; mapX: number | null; mapY: number | null }): Promise<Station>
  /** RN-CUS-06: plano de la sede (blob URL, o null si no tiene). */
  floorPlanUrl(siteId: string): Promise<string | null>
  uploadFloorPlan(siteId: string, file: File): Promise<void>
}
