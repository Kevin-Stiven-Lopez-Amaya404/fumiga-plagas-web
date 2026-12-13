import { useCallback, useMemo, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CustomerDetailPage } from './customers/adapter/in/CustomerDetailPage'
import { CustomersPage } from './customers/adapter/in/CustomersPage'
import { NewCustomerPage } from './customers/adapter/in/NewCustomerPage'
import { StationsPage } from './customers/adapter/in/StationsPage'
import { httpCustomersGateway } from './customers/adapter/out/httpCustomersGateway'
import { CertificatesPage } from './documents/adapter/in/CertificatesPage'
import { SettingsPage } from './documents/adapter/in/SettingsPage'
import { VerifyPage } from './documents/adapter/in/VerifyPage'
import { httpDocumentsGateway, httpPublicVerifier } from './documents/adapter/out/httpDocumentsGateway'
import { AccountLinkPage } from './iam/adapter/in/AccountLinkPage'
import { ChangePasswordPage } from './iam/adapter/in/ChangePasswordPage'
import { LoginPage } from './iam/adapter/in/LoginPage'
import { UsersPage } from './iam/adapter/in/UsersPage'
import { httpAccountGateway } from './iam/adapter/out/httpAccountGateway'
import { httpAuthGateway } from './iam/adapter/out/httpAuthGateway'
import { httpUsersGateway } from './iam/adapter/out/httpUsersGateway'
import { isExpired, type Session } from './iam/domain/session'
import { AgendaPage } from './operations/adapter/in/AgendaPage'
import { AlertsPage } from './operations/adapter/in/AlertsPage'
import { NewOrderPage } from './operations/adapter/in/NewOrderPage'
import { OrderDetailPage } from './operations/adapter/in/OrderDetailPage'
import { OrdersPage } from './operations/adapter/in/OrdersPage'
import { ProductsPage } from './operations/adapter/in/ProductsPage'
import { TechnicianDetailPage } from './operations/adapter/in/TechnicianDetailPage'
import { TechniciansPage } from './operations/adapter/in/TechniciansPage'
import { httpOperationsGateway } from './operations/adapter/out/httpOperationsGateway'
import { SurveyPage } from './operations/adapter/in/SurveyPage'
import { httpPublicSurvey } from './operations/adapter/out/httpPublicSurvey'
import { BillingPage } from './billing/adapter/in/BillingPage'
import { httpBillingGateway } from './billing/adapter/out/httpBillingGateway'
import { AdminLayout } from './shared/AdminLayout'
import { CustomerHistory } from './shared/CustomerHistory'
import { DashboardPage } from './shared/DashboardPage'
import { createHttp } from './shared/http'

const KEY = 'fumiga.session'

function loadSession(): Session | null {
  const raw = sessionStorage.getItem(KEY)
  const s = raw ? (JSON.parse(raw) as Session) : null
  return s && !isExpired(s, Date.now()) ? s : null
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* HU-PUB-001: el QR del certificado abre esta pagina, sin iniciar sesion */}
        <Route path="/verificar/:code" element={<VerifyPage verifier={httpPublicVerifier} />} />
        {/* RN-IAM-04 / HU-IAM-001: enlaces del correo (invitacion y restablecer clave), sin sesion */}
        <Route path="/activar/:token" element={<AccountLinkPage gateway={httpAccountGateway} />} />
        <Route path="/restablecer/:token" element={<AccountLinkPage gateway={httpAccountGateway} />} />
        {/* Cliente 2026-12-12: encuesta del servicio (correo y WhatsApp), sin sesion */}
        <Route path="/encuesta/:token" element={<SurveyPage survey={httpPublicSurvey} />} />
        <Route path="*" element={<AdminApp />} />
      </Routes>
    </BrowserRouter>
  )
}

function AdminApp() {
  const [session, setSession] = useState<Session | null>(loadSession)

  const logout = useCallback(() => {
    sessionStorage.removeItem(KEY)
    setSession(null)
  }, [])

  // Composicion: un cliente HTTP con el token de la sesion y un gateway por modulo.
  const gateways = useMemo(() => {
    if (!session) return null
    const http = createHttp(session.accessToken, logout)
    return {
      customers: httpCustomersGateway(http, session.accessToken),
      operations: httpOperationsGateway(http, session.accessToken),
      documents: httpDocumentsGateway(http, session.accessToken),
      users: httpUsersGateway(http),
      billing: httpBillingGateway(http),
    }
  }, [session, logout])

  function onLogin(s: Session) {
    sessionStorage.setItem(KEY, JSON.stringify(s))
    setSession(s)
  }

  if (!session || !gateways) return <LoginPage gateway={httpAuthGateway} onLogin={onLogin} account={httpAccountGateway} />
  if (session.mustChangePassword) {
    return <ChangePasswordPage gateway={gateways.users} fullName={session.fullName} onLogout={logout}
      onDone={() => onLogin({ ...session, mustChangePassword: false })} />
  }

  return (
    <Routes>
      <Route element={<AdminLayout fullName={session.fullName} onLogout={logout} />}>
        <Route path="/dashboard" element={<DashboardPage operations={gateways.operations} documents={gateways.documents} billing={gateways.billing} />} />
        <Route path="/clientes" element={<CustomersPage gateway={gateways.customers} />} />
        <Route path="/clientes/nuevo" element={<NewCustomerPage gateway={gateways.customers} />} />
        <Route path="/clientes/:id" element={<CustomerDetailPage gateway={gateways.customers}
          renderHistory={(id) => <CustomerHistory customerId={id} operations={gateways.operations} documents={gateways.documents} billing={gateways.billing} />} />} />
        <Route path="/sedes/:siteId/estaciones" element={<StationsPage gateway={gateways.customers} />} />
        <Route path="/ordenes" element={<OrdersPage gateway={gateways.operations} />} />
        <Route path="/ordenes/nueva" element={<NewOrderPage gateway={gateways.operations} customers={gateways.customers} />} />
        <Route path="/ordenes/:id" element={<OrderDetailPage gateway={gateways.operations} documents={gateways.documents} />} />
        <Route path="/agenda" element={<AgendaPage gateway={gateways.operations} />} />
        <Route path="/tecnicos" element={<TechniciansPage gateway={gateways.operations} />} />
        <Route path="/tecnicos/:id" element={<TechnicianDetailPage gateway={gateways.operations} />} />
        <Route path="/productos" element={<ProductsPage gateway={gateways.operations} />} />
        <Route path="/alertas" element={<AlertsPage gateway={gateways.operations} customers={gateways.customers} />} />
        <Route path="/facturacion" element={<BillingPage gateway={gateways.billing} />} />
        <Route path="/certificados" element={<CertificatesPage gateway={gateways.documents} customers={gateways.customers} operations={gateways.operations} />} />
        <Route path="/configuracion" element={<SettingsPage gateway={gateways.documents} />} />
        <Route path="/usuarios" element={<UsersPage gateway={gateways.users} customers={gateways.customers} operations={gateways.operations} />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  )
}
