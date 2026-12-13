import type { CertificateDetail, CertificateView, CompanySettings, PublicVerification } from '../domain/documents'

export interface CertificateFilter { customerId?: string; from?: string; to?: string }

/** Puerto de salida del modulo documents (lo implementa adapter/out con HTTP). */
export interface DocumentsGateway {
  certificates(filter: CertificateFilter): Promise<CertificateView[]>
  certificate(id: string): Promise<CertificateDetail>
  /** El PDF necesita el JWT: se descarga y se devuelve como blob URL. */
  /** forms: los formatos en papel del cliente (FMP-SST-F-037, 036 y 034) llenos con el servicio. */
  pdfUrl(id: string, kind?: 'certificate' | 'forms'): Promise<string>
  issue(orderId: string): Promise<CertificateView>
  revoke(id: string, reason: string): Promise<CertificateView>
  settings(): Promise<CompanySettings>
  saveSettings(settings: CompanySettings): Promise<CompanySettings>
}

/** Sin sesion: la pagina publica de verificacion (HU-PUB-001). */
export interface PublicVerifier {
  verify(code: string): Promise<PublicVerification>
}
