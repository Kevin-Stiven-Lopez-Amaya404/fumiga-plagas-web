/** Encuesta de satisfacción (dueño, 2026-12-13): los mismos aspectos que cuenta operations-service (SurveyAspects). */
export const ASPECTS = {
  PUNCTUALITY: 'Puntualidad',
  TECHNICIAN: 'Atención del técnico',
  EXPLANATION: 'Explicación y recomendaciones',
  CLEANLINESS: 'Orden y limpieza',
  RESULT: 'Resultado contra las plagas',
} as const
export type Aspect = keyof typeof ASPECTS

export interface SurveyAnswer { stars: number; comment: string; liked: Aspect[]; improve: Aspect[] }

export function toggle(list: Aspect[], a: Aspect): Aspect[] {
  return list.includes(a) ? list.filter((x) => x !== a) : [...list, a]
}

/** GET /dashboard/satisfaction: respuestas de los últimos 90 días. */
export interface Satisfaction {
  responses: number
  average: number | null
  liked: Record<Aspect, number>
  improve: Record<Aspect, number>
  latest: { orderCode: string; customerName: string; technicianName: string | null; stars: number; liked: Aspect[]; improve: Aspect[]
    comment: string | null; ratedAt: string }[]
}

/** Lo que más piden mejorar primero; sin los que nadie marcó. */
export function topToImprove(s: Satisfaction): { aspect: Aspect; count: number }[] {
  return (Object.keys(ASPECTS) as Aspect[]).map((aspect) => ({ aspect, count: s.improve[aspect] ?? 0 }))
    .filter((x) => x.count > 0).sort((a, b) => b.count - a.count)
}
