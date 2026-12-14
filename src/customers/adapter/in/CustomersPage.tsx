import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAsync } from '../../../shared/useAsync'
import type { CustomersGateway } from '../../application/ports'
import type { CustomerStatus } from '../../domain/customers'

/** HU-ADM-004: directorio de clientes con busqueda y filtros (diseno/export-5/clientes). */
export function CustomersPage({ gateway }: { gateway: CustomersGateway }) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<CustomerStatus | ''>('')
  const [city, setCity] = useState('')
  const { data, error, loading } = useAsync(() => gateway.search({ q, status, city }), [gateway, q, status, city])

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Clientes</h1>
          <p>Cartera de clientes corporativos, sus sedes y su plan.</p>
        </div>
        <Link className="btn" to="/clientes/nuevo">+ Nuevo cliente</Link>
      </div>

      <div className="filters">
        <input aria-label="Buscar" placeholder="Buscar por nombre, NIT o cédula…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Estado" value={status} onChange={(e) => setStatus(e.target.value as CustomerStatus | '')}>
          <option value="">Todos los estados</option>
          <option value="ACTIVE">Activos</option>
          <option value="INACTIVE">Inactivos</option>
        </select>
        <input aria-label="Ciudad" placeholder="Ciudad" value={city} onChange={(e) => setCity(e.target.value)} />
      </div>

      {error && <p className="alert alert--error" role="alert">{error}</p>}
      <div className="card">
        <table className="table">
          <thead>
            <tr><th style={{ width: '32%' }}>Cliente</th><th>Documento</th><th>Ciudad</th><th>Plan</th><th>Sedes</th><th>Estado</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="muted">Cargando…</td></tr>}
            {!loading && data?.length === 0 && <tr><td colSpan={6} className="muted">{q || status || city ? 'No se encontraron clientes con esa búsqueda.' : <>Aún no hay clientes. <Link to="/clientes/nuevo">Crea el primero</Link> con sus sedes; luego, en cada sede, agrega sus estaciones.</>}</td></tr>}
            {!loading && data?.map((c) => (
              <tr key={c.id}>
                <td><Link to={`/clientes/${c.id}`}>{c.legalName}</Link></td>
                <td>{c.kind === 'PERSON' ? 'C.C. ' : 'NIT '}{c.nit}</td>
                <td>{c.city}</td>
                <td>{c.planName ?? <span className="muted">Por servicio</span>}</td>
                <td>{c.siteCount}</td>
                <td><span className={`chip ${c.status === 'ACTIVE' ? 'chip--ok' : 'chip--off'}`}>{c.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
