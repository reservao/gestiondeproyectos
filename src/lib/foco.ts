/**
 * Devolver el foco cuando el elemento de origen ya no existe (la fila se movió a otra tarjeta, se eliminó o se
 * deshizo): se busca el mismo ítem por su clave en su nuevo lugar y, si no está, el título de la página.
 * Así quien usa teclado no vuelve al comienzo de la página.
 */
// Desde un cuadro de edición, la clave es la de la fila que lo abrió (el cuadro la guarda en data-clave-origen).
export const claveDe = (el: Element | null) =>
  (el?.closest('[data-clave]') as HTMLElement | null)?.dataset.clave ??
  (el?.closest('[data-clave-origen]') as HTMLElement | null)?.dataset.claveOrigen ??
  null

/** La clave de la fila vecina (la siguiente o, si era la última, la anterior): adónde ir si la fila se elimina. */
export function claveVecinaDe(el: Element | null) {
  const fila = el?.closest('[data-clave]')
  const vecina = (fila?.nextElementSibling ?? fila?.previousElementSibling) as HTMLElement | null | undefined
  return vecina?.dataset.clave ?? null
}

const filaDe = (clave: string | null | undefined) => (clave ? document.querySelector<HTMLElement>(`[data-clave="${CSS.escape(clave)}"]`) : null)

/** `vecina`: si el ítem ya no existe (se eliminó), el foco va a la fila que estaba al lado, en vez del título. */
export function enfocarRespaldo(origen: HTMLElement | null, clave: string | null, vecina?: string | null) {
  if (origen?.isConnected && origen !== document.body) return origen.focus()
  const fila = filaDe(clave) ?? filaDe(vecina)
  // Una fila puede marcar con data-foco su control principal (por ejemplo, el campo de fecha antes que el enlace).
  const destino = fila?.querySelector<HTMLElement>('[data-foco]') ?? fila?.querySelector<HTMLElement>('input[type=checkbox], button:not(:disabled), a[href], input:not(:disabled)') ?? document.querySelector<HTMLElement>('main h1')
  if (!destino) return
  if (destino.tagName === 'H1' && !destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1')
  destino.focus()
}
