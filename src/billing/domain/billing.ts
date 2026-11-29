// Dominio billing en el portal: tipos del contrato de billing-service (HU-ADM-013, RN-BIL-01/02).

export type InvoiceDisplay = 'PENDING' | 'PAID' | 'OVERDUE' | 'VOID'
export type PaymentMethod = 'TRANSFER' | 'CASH' | 'CHECK' | 'CARD'

export interface Invoice {
  id: string
  number: string
  customerId: string
  customerName: string
  customerNit: string
  planName: string | null
  period: string // yyyy-mm-01
  issuedOn: string
  dueOn: string
  subtotalCop: number
  taxCop: number
  totalCop: number
  status: 'ISSUED' | 'PAID' | 'VOID'
  voidReason: string | null
}

export interface InvoiceView { invoice: Invoice; paidCop: number; balanceCop: number; display: InvoiceDisplay }

export interface Payment { id: string; amountCop: number; paidOn: string; method: PaymentMethod; reference: string | null }

export interface InvoiceDetail { invoice: InvoiceView; payments: Payment[] }

export interface GenerateResult { period: string; created: number; numbers: string[]; skipped: string[] }

export const DISPLAY: Record<InvoiceDisplay, { label: string; chip: string }> = {
  PENDING: { label: 'Pendiente', chip: 'chip--warn' },
  PAID: { label: 'Pagada', chip: 'chip--ok' },
  OVERDUE: { label: 'Vencida', chip: 'chip--bad' },
  VOID: { label: 'Anulada', chip: 'chip--off' },
}

export const METHOD: Record<PaymentMethod, string> = { TRANSFER: 'Transferencia', CASH: 'Efectivo', CHECK: 'Cheque', CARD: 'Tarjeta' }

/** Totales del mes para las tarjetas de la pantalla (las anuladas no cuentan). */
export function totals(list: InvoiceView[]) {
  const live = list.filter((v) => v.display !== 'VOID')
  return {
    billed: live.reduce((s, v) => s + v.invoice.totalCop, 0),
    collected: live.reduce((s, v) => s + v.paidCop, 0),
    pending: live.reduce((s, v) => s + v.balanceCop, 0),
    overdue: live.filter((v) => v.display === 'OVERDUE').reduce((s, v) => s + v.balanceCop, 0),
  }
}

export function monthLabel(period: string): string {
  const [y, m] = period.split('-').map(Number)
  return new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)))
}
