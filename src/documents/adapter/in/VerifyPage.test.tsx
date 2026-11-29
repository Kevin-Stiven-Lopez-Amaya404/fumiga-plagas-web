import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ApiError } from '../../../shared/http'
import type { PublicVerifier } from '../../application/ports'
import { expiresSoon, type CertificateView, type PublicVerification } from '../../domain/documents'
import { VerifyPage } from './VerifyPage'

const verification = (validity: PublicVerification['validity'], revokedReason: string | null = null): PublicVerification => ({
  number: 'FP-2026-000001', validity, revokedReason, customerName: 'Empresa Ejemplo S.A.', siteName: 'Sede Norte',
  siteAddress: 'Autopista Norte Km 19', serviceDate: '2026-11-29', validUntil: '2027-05-28', serviceType: 'Control integrado',
  companyName: 'Fumiga Plagas S.A.S.', companyNit: '901.884.210-9', technicalLead: 'Ing. Mauricio Restrepo',
})

function show(verifier: PublicVerifier) {
  render(<MemoryRouter initialEntries={['/verificar/AASJERHHAXTB']}><Routes>
    <Route path="/verificar/:code" element={<VerifyPage verifier={verifier} />} />
  </Routes></MemoryRouter>)
}

describe('VerifyPage (HU-PUB-001)', () => {
  it('un certificado vigente muestra sus datos', async () => {
    show({ verify: async (code) => { expect(code).toBe('AASJERHHAXTB'); return verification('VALID') } })
    expect(await screen.findByText('Certificado VIGENTE')).toBeInTheDocument()
    expect(screen.getByText('Empresa Ejemplo S.A.')).toBeInTheDocument()
  })

  it('un certificado anulado lo dice con su motivo', async () => {
    show({ verify: async () => verification('REVOKED', 'Datos equivocados') })
    expect(await screen.findByText('Certificado ANULADO')).toBeInTheDocument()
    expect(screen.getByText('Motivo: Datos equivocados')).toBeInTheDocument()
  })

  it('un código que no existe se marca como posible falso', async () => {
    show({ verify: async () => { throw new ApiError(404, { code: 'DOC_CERTIFICATE_NOT_FOUND', message: 'No existe', details: [] }) } })
    expect(await screen.findByText('No encontramos este certificado')).toBeInTheDocument()
  })
})

describe('expiresSoon (RN-DOC-07)', () => {
  const cert = (validUntil: string, validity: CertificateView['validity'] = 'VALID') => ({ validUntil, validity }) as CertificateView
  it('avisa a 30 días o menos, solo si está vigente', () => {
    const today = new Date(2026, 10, 29)
    expect(expiresSoon(cert('2026-12-29'), today)).toBe(true)
    expect(expiresSoon(cert('2026-12-30'), today)).toBe(false)
    expect(expiresSoon(cert('2026-12-01', 'REVOKED'), today)).toBe(false)
  })
})
