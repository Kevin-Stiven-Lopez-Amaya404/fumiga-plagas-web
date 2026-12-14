// Dominio operations (R1) en el frontend: tipos del contrato y reglas de UI puras.

export type LicenseStatus = 'VALID' | 'EXPIRING' | 'EXPIRED'

export interface Technician { id: string; code: string; fullName: string; document: string; phone: string | null; email: string | null; zone: string | null; dailyCapacity: number }
export interface License { id: string; number: string; issuer: string; issuedOn: string; expiresOn: string }
export interface TechnicianSummary { technician: Technician; license: License | null; licenseStatus: LicenseStatus | null }

export interface Product { id: string; commercialName: string; activeIngredient: string | null; registryNumber: string; category: string | null; unit: string; minStock: number }
export interface ProductLot { id: string; lotNumber: string; expiresOn: string; stock: number }
export interface ProductSummary { product: Product; lots: ProductLot[]; usableStock: number; lowStock: boolean; nextExpiry: string | null }

/** RN-OPS-02: sin CAP o con CAP vencido el tecnico no puede recibir ordenes. */
export function licenseBadge(status: LicenseStatus | null): { label: string; chip: string; canWork: boolean } {
  switch (status) {
    case 'VALID': return { label: 'Carné vigente', chip: 'chip--ok', canWork: true }
    case 'EXPIRING': return { label: 'Carné por vencer', chip: 'chip--warn', canWork: true }
    case 'EXPIRED': return { label: 'Carné vencido', chip: 'chip--bad', canWork: false }
    default: return { label: 'Sin carné', chip: 'chip--bad', canWork: false }
  }
}

/** Dias entre hoy y una fecha ISO; negativo si ya paso. */
export function daysUntil(iso: string, today: Date = new Date()): number {
  const target = Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((target - now) / 86_400_000)
}
