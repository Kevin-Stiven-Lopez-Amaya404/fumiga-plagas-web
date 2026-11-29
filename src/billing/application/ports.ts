import type { GenerateResult, InvoiceDetail, InvoiceDisplay, InvoiceView, PaymentMethod } from '../domain/billing'

/** Puerto de salida del modulo billing (lo implementa adapter/out con HTTP). */
export interface BillingGateway {
  invoices(filter: { period?: string; customerId?: string; status?: InvoiceDisplay | '' }): Promise<InvoiceView[]>
  invoice(id: string): Promise<InvoiceDetail>
  generate(period: string): Promise<GenerateResult>
  pay(id: string, payment: { amountCop: number; paidOn: string; method: PaymentMethod; reference: string }): Promise<InvoiceView>
  voidInvoice(id: string, reason: string): Promise<InvoiceView>
}
