import type { CertificateDetail, CertificateView, CompanySettings, PublicVerification } from '../domain/documents'

export interface CertificateFilter { customerId?: string; from?: string; to?: string }

/** Puerto de salida del modulo documents (lo implementa adapter/out con HTTP). */
export interface DocumentsGateway {
  certificates(filter: CertificateFilter): Promise<CertificateView[]>
  certificate(id: string): Promise<CertificateDetail>
  /** El PDF necesita el JWT: se descarga y se devuelve como blob URL. */
  pdfUrl(id: string): Promise<string>
  issue(orderId: string): Promise<CertificateView>
  revoke(id: string, reason: string): Promise<CertificateView>
  settings(): Promise<CompanySettings>
  saveSettings(settings: CompanySettings): Promise<CompanySettings>
}

/** Sin sesion: la pagina publica de verificacion (HU-PUB-001). */
export interface PublicVerifier {
  verify(code: string): Promise<PublicVerification>
}
