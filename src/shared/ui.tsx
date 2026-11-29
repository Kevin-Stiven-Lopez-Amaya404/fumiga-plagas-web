import type { ComponentProps, ReactNode } from 'react'

/** Campo con etiqueta (mismo estilo .field del portal). */
export function Input({ id, label, ...props }: { id: string; label: string } & ComponentProps<'input'>) {
  return <div className="field"><label htmlFor={id}>{label}</label><input id={id} {...props} /></div>
}

export function Select({ id, label, children, ...props }: { id: string; label: string; children: ReactNode } & ComponentProps<'select'>) {
  return <div className="field"><label htmlFor={id}>{label}</label><select id={id} {...props}>{children}</select></div>
}

/** Mensaje de resultado de una accion (ok/error). */
export function Notice({ msg }: { msg: { ok: boolean; text: string } | null | undefined }) {
  if (!msg) return null
  return <p className={`alert ${msg.ok ? 'alert--ok' : 'alert--error'}`} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>
}

/** Ejecuta una accion y devuelve el mensaje para <Notice>. */
export async function attempt(action: () => Promise<unknown>, ok: string): Promise<{ ok: boolean; text: string }> {
  try {
    await action()
    return { ok: true, text: ok }
  } catch (e) {
    return { ok: false, text: e instanceof Error ? e.message : 'Error inesperado' }
  }
}
