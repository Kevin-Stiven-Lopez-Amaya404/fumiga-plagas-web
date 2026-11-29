import { NavLink, Outlet } from 'react-router-dom'
import './admin.css'

// Menu del portal (docs/12-ux-ui). Las entradas sin pantalla aun se muestran deshabilitadas con su entrega.
const MENU: { to: string; label: string; release?: string }[] = [
  { to: '/dashboard', label: 'Dashboard', release: 'R5' },
  { to: '/clientes', label: 'Clientes' },
  { to: '/ordenes', label: 'Órdenes de servicio' },
  { to: '/agenda', label: 'Agenda' },
  { to: '/tecnicos', label: 'Técnicos' },
  { to: '/productos', label: 'Productos e inventario' },
  { to: '/certificados', label: 'Reportes y certificados' },
  { to: '/alertas', label: 'Alertas', release: 'R4' },
  { to: '/facturacion', label: 'Facturación', release: 'R4' },
  { to: '/usuarios', label: 'Usuarios y accesos' },
  { to: '/configuracion', label: 'Configuración' },
]

export function AdminLayout({ fullName, onLogout }: { fullName: string; onLogout: () => void }) {
  return (
    <div className="shell">
      <aside className="shell__side">
        <div className="shell__brand">
          <span className="shell__mark">FP</span>
          <div><strong>Fumiga Plagas</strong><small>Portal Admin</small></div>
        </div>
        <nav aria-label="Menú principal">
          {MENU.map((m) =>
            m.release ? (
              <span key={m.to} className="shell__link shell__link--off" title={`Llega en ${m.release}`}>
                {m.label} <em>{m.release}</em>
              </span>
            ) : (
              <NavLink key={m.to} to={m.to} className="shell__link">{m.label}</NavLink>
            ),
          )}
        </nav>
        <p className="shell__license">Licencia sanitaria vigente 2026</p>
      </aside>
      <div className="shell__main">
        <header className="shell__top">
          <span>{fullName} · Administrador</span>
          <button className="btn btn--ghost" onClick={onLogout}>Cerrar sesión</button>
        </header>
        <main className="shell__content"><Outlet /></main>
      </div>
    </div>
  )
}
