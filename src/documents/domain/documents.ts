// Dominio documents en el portal: tipos del contrato de documents-service y reglas de presentacion.

export type Validity = 'VALID' | 'EXPIRED' | 'REVOKED'

export interface CertificateView {
  id: string
  number: string
  orderCode: string
  orderId: string
  customerId: string
  customerName: string
  siteName: string
  serviceDate: string
  validUntil: string
  validity: Validity
  revokedReason: string | null
  verificationUrl: string
}

export interface CertificateSnapshot {
  company: CompanySettings
  customer: { name: string; nit: string }
  site: { name: string; address: string }
  service: { orderCode: string; date: string; slot: string; serviceType: string; technicianName: string | null; technicianCode: string | null; technicianLicense: string | null }
  summary: { stations: number; inspected: number; notInspected: number; captures: number; rodentsCaptured: number }
  stations: { code: string; type: string; zone: string | null; result: string }[]
  products: { name: string; registryNumber: string; lotNumber: string; quantity: string; unit: string; area: string | null }[]
  signatures: { role: string; name: string; svgPath: string }[]
}

export interface CertificateDetail { certificate: CertificateView; snapshot: CertificateSnapshot }

export interface CompanySettings {
  companyName: string
  nit: string
  address: string
  city: string
  phone: string | null
  email: string | null
  sanitaryLicense: string | null
  technicalLeadName: string
  technicalLeadLicense: string
}

/** Lo que ve el auditor al escanear el QR (HU-PUB-001). */
export interface PublicVerification {
  number: string
  validity: Validity
  revokedReason: string | null
  customerName: string
  siteName: string
  siteAddress: string
  serviceDate: string
  validUntil: string
  serviceType: string
  companyName: string
  companyNit: string
  technicalLead: string
}

export const VALIDITY: Record<Validity, { label: string; chip: string }> = {
  VALID: { label: 'Vigente', chip: 'chip--ok' },
  EXPIRED: { label: 'Vencido', chip: 'chip--warn' },
  REVOKED: { label: 'Anulado', chip: 'chip--bad' },
}

/** RN-DOC-07: aviso cuando faltan 30 dias o menos para vencer. */
export function expiresSoon(c: CertificateView, today: Date = new Date()): boolean {
  if (c.validity !== 'VALID') return false
  const days = (Date.parse(c.validUntil + 'T00:00:00Z') - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86_400_000
  return days <= 30
}
