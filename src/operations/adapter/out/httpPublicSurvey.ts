import { ApiError } from '../../../shared/http'
import type { PublicSurvey, Survey } from '../../application/ports'

async function call(path: string, init?: RequestInit): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(`/api/v1/surveys/${encodeURIComponent(path)}`, init)
  } catch {
    throw new Error('No hay conexión con el servidor')
  }
  const body = res.status === 201 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, body ?? { code: 'HTTP_' + res.status, message: 'No se pudo abrir la encuesta', details: [] })
  return body
}

export const httpPublicSurvey: PublicSurvey = {
  get: async (token) => (await call(token)) as Survey,
  answer: async (token, a) => {
    await call(token, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stars: a.stars, comment: a.comment || null, liked: a.liked, improve: a.improve }) })
  },
}
