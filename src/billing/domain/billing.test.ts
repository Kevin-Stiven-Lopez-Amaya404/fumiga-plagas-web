import { describe, expect, it } from 'vitest'
import { totals, type InvoiceView } from './billing'

const v = (total: number, paid: number, display: InvoiceView['display']) =>
  ({ invoice: { totalCop: total }, paidCop: paid, balanceCop: display === 'VOID' ? 0 : total - paid, display }) as InvoiceView

describe('totals (HU-ADM-013)', () => {
  it('suma facturado, recaudado, por cobrar y vencido sin contar las anuladas', () => {
    expect(totals([v(1000, 1000, 'PAID'), v(500, 100, 'OVERDUE'), v(300, 0, 'PENDING'), v(999, 0, 'VOID')]))
      .toEqual({ billed: 1800, collected: 1100, pending: 700, overdue: 400 })
  })
})
