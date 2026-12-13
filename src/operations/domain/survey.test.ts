import { describe, expect, it } from 'vitest'
import { toggle, topToImprove, type Satisfaction } from './survey'

describe('encuesta de satisfacción', () => {
  it('marca y desmarca aspectos', () => {
    expect(toggle(['RESULT'], 'PUNCTUALITY')).toEqual(['RESULT', 'PUNCTUALITY'])
    expect(toggle(['RESULT', 'PUNCTUALITY'], 'RESULT')).toEqual(['PUNCTUALITY'])
  })

  it('lo que más piden mejorar va primero', () => {
    const s = { responses: 3, average: 4, liked: {}, latest: [],
      improve: { PUNCTUALITY: 1, TECHNICIAN: 0, EXPLANATION: 2, CLEANLINESS: 0, RESULT: 0 } } as unknown as Satisfaction
    expect(topToImprove(s)).toEqual([{ aspect: 'EXPLANATION', count: 2 }, { aspect: 'PUNCTUALITY', count: 1 }])
  })
})
