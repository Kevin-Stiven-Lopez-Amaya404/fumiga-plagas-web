// RNF-02: es-CO, COP y fechas "24 oct 2026".

const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const date = new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function formatCop(value: number): string {
  return cop.format(value)
}

/** Fechas de negocio ISO (yyyy-mm-dd). Se formatean en UTC para que no "retrocedan" un dia por zona horaria. */
export function formatDate(iso: string | null | undefined): string {
  return iso ? date.format(new Date(iso + 'T00:00:00Z')).replace('.', '') : '—'
}
