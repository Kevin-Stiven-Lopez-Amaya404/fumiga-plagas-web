import { Fragment, useState, type ComponentProps, type FormEvent } from 'react'
import { formatDate } from '../../../shared/format'
import { useAsync } from '../../../shared/useAsync'
import type { OperationsGateway } from '../../application/ports'
import { daysUntil } from '../../domain/operations'

/** HU-ADM-007: productos quimicos, lotes, stock utilizable y proximos vencimientos (diseno/export-4/productos_e_inventario). */
export function ProductsPage({ gateway }: { gateway: OperationsGateway }) {
  const { data, error, loading, reload } = useAsync(() => gateway.products(), [gateway])
  const [showForm, setShowForm] = useState(false)
  const [lotFor, setLotFor] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function run(action: () => Promise<unknown>, ok: string) {
    setMsg(null)
    try { await action(); setMsg({ ok: true, text: ok }); setShowForm(false); setLotFor(null); await reload() }
    catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : 'Error' }) }
  }

  const low = data?.filter((p) => p.lowStock).length ?? 0

  return (
    <>
      <div className="page-head">
        <div><h1>Productos e inventario</h1><p>{data?.length ?? 0} productos · {low} por agotarse · los lotes vencidos no cuentan como disponibles</p></div>
        <button className="btn" onClick={() => setShowForm(!showForm)}>{showForm ? 'Cerrar' : '+ Nuevo producto'}</button>
      </div>
      {(error || msg) && <p className={`alert ${msg?.ok ? 'alert--ok' : 'alert--error'}`} role="alert">{error ?? msg?.text}</p>}

      {showForm && <ProductForm onSubmit={(p) => run(() => gateway.registerProduct(p), 'Producto registrado')} />}

      <div className="card">
        <table className="table">
          <thead><tr><th style={{ width: '28%' }}>Producto</th><th>Registro</th><th>Disponible</th><th>Mínimo</th><th>Próx. vencimiento</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="muted">Cargando…</td></tr>}
            {!loading && data?.length === 0 && <tr><td colSpan={7} className="muted">Aún no hay productos. Agrega el primero con «+ Nuevo producto» y luego su lote con «+ Lote»: el técnico solo puede registrar los productos que estén aquí.</td></tr>}
            {data?.map(({ product: p, lots, usableStock, lowStock, nextExpiry }) => {
              const soon = nextExpiry !== null && daysUntil(nextExpiry) <= 60
              return (
                <Fragment key={p.id}>
                  <tr>
                    <td><strong>{p.commercialName}</strong><br /><span className="muted">{p.activeIngredient ?? ''}</span></td>
                    <td>{p.registryNumber}</td>
                    <td>{usableStock} {p.unit}<br /><span className="muted">{lots.length} lote(s)</span></td>
                    <td>{p.minStock} {p.unit}</td>
                    <td>{formatDate(nextExpiry)}{soon && <><br /><span className="chip chip--warn">Por vencer</span></>}</td>
                    <td><span className={`chip ${lowStock ? 'chip--bad' : 'chip--ok'}`}>{lowStock ? 'Por agotarse' : 'Suficiente'}</span></td>
                    <td><button className="btn btn--ghost btn--sm" onClick={() => setLotFor(lotFor === p.id ? null : p.id)}>+ Lote</button></td>
                  </tr>
                  {lotFor === p.id && (
                    <tr><td colSpan={7}><LotForm onSubmit={(l) => run(() => gateway.addLot(p.id, l), 'Lote ingresado')} /></td></tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

function ProductForm({ onSubmit }: { onSubmit: (p: Parameters<OperationsGateway['registerProduct']>[0]) => void }) {
  const [f, setF] = useState({ commercialName: '', activeIngredient: '', registryNumber: '', category: '', unit: 'L', minStock: '0' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  function submit(e: FormEvent) { e.preventDefault(); onSubmit({ ...f, minStock: Number(f.minStock) }) }
  return (
    <form className="card" onSubmit={submit}>
      <h2>Nuevo producto</h2>
      <div className="grid3">
        <Input id="p-name" label="Nombre comercial *" required value={f.commercialName} onChange={set('commercialName')} />
        <Input id="p-ing" label="Ingrediente activo" value={f.activeIngredient} onChange={set('activeIngredient')} />
        <Input id="p-reg" label="Registro ICA / INVIMA *" required value={f.registryNumber} onChange={set('registryNumber')} />
        <Input id="p-cat" label="Categoría" value={f.category} onChange={set('category')} placeholder="Rodenticida, insecticida…" />
        <div className="field"><label htmlFor="p-unit">Unidad *</label>
          <select id="p-unit" value={f.unit} onChange={set('unit')}><option>L</option><option>kg</option><option>und</option></select></div>
        <Input id="p-min" label="Cantidad mínima (avisa al bajar de aquí) *" type="number" min="0" step="0.1" required value={f.minStock} onChange={set('minStock')} />
      </div>
      <button className="btn" style={{ marginTop: 16 }}>Registrar producto</button>
    </form>
  )
}

function LotForm({ onSubmit }: { onSubmit: (l: { lotNumber: string; expiresOn: string; stock: number }) => void }) {
  const [f, setF] = useState({ lotNumber: '', expiresOn: '', stock: '' })
  return (
    <form className="row" style={{ alignItems: 'flex-end' }} onSubmit={(e) => { e.preventDefault(); onSubmit({ ...f, stock: Number(f.stock) }) }}>
      <Input id="lot-n" label="Número de lote *" required value={f.lotNumber} onChange={(e) => setF({ ...f, lotNumber: e.target.value })} />
      <Input id="lot-e" label="Vencimiento *" type="date" required value={f.expiresOn} onChange={(e) => setF({ ...f, expiresOn: e.target.value })} />
      <Input id="lot-s" label="Cantidad *" type="number" min="0" step="0.1" required value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} />
      <button className="btn">Ingresar lote</button>
    </form>
  )
}

function Input({ id, label, ...props }: { id: string; label: string } & ComponentProps<'input'>) {
  return <div className="field"><label htmlFor={id}>{label}</label><input id={id} {...props} /></div>
}
