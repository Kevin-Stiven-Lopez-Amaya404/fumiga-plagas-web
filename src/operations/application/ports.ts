import type { License, Product, ProductLot, ProductSummary, Technician, TechnicianSummary } from '../domain/operations'
import type { OrderDetail, OrderStatus, RecurrenceFrequency, ServiceOrder } from '../domain/orders'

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
}

export interface OrderFilter { from?: string; to?: string; status?: OrderStatus | ''; technicianId?: string; unassigned?: boolean }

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
  photoUrl(orderId: string, photoId: string): Promise<string>
}
