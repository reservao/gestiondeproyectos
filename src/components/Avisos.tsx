import { claveDe, enfocarRespaldo } from '../lib/foco'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { esFecha, hoy, lunesDe, numeroSemana } from '../lib/fechas'
import { useStore } from '../lib/store'

/** Un aviso breve al pie de la pantalla, con la opción de deshacer lo que se acaba de hacer. */
interface Aviso {
  id: number
  texto: string
  deshacer?: () => void
  /** Texto del botón, si no es "Deshacer". */
  etiqueta?: string
  /** Un enlace para ir a ver lo que se movió (por ejemplo, "Ver semana 52"). */
  ir?: Ir
  /** Una segunda línea, más chica (por ejemplo, qué deshace "Deshacer lo anterior"). */
  detalle?: string
  /** Dónde estaba el foco cuando se hizo la acción: ahí vuelve después de deshacer. */
  origen: HTMLElement | null
  /** El ítem de la agenda de ese origen, para encontrarlo si su fila se movió o desapareció. */
  clave: string | null
  /** Qué decir al deshacerlo, si el texto del aviso ya no sería cierto (por ejemplo, "está en la semana 52"). */
  deshecho?: string
  /** La semana (dirección completa, con su vista) donde se hizo, para ofrecer volver a verla si se deshace desde otra. */
  desde?: Ir
}

/** Un enlace del aviso: el texto del botón y la dirección dentro de la app. */
export interface Ir {
  texto: string
  /** Sin dirección, el enlace se queda en la misma página (por ejemplo, "Ver todas" solo quita el filtro). */
  a?: string
  /** Algo que hacer antes de ir (por ejemplo, quitar el filtro de línea que oculta el ítem). */
  accion?: () => void
  /** El texto del aviso después de ir, si el de antes deja de ser cierto ("no se ve con el filtro…"). */
  luego?: string
  /** El ítem que se movió (su data-clave): al llegar se resalta y recibe el foco. */
  clave?: string
}
/** `deshecho`: la confirmación al deshacer. `clave`: el ítem que vuelve, si el foco no estaba en su fila. */
interface OpcionesAviso {
  deshecho?: string
  clave?: string
}
type Avisar = (texto: string, deshacer?: () => void, ir?: Ir, opciones?: OpcionesAviso) => void

/** "Ver semana 52": lleva a Semana en la semana de esa fecha (sin parámetro si es la actual). */
export const verSemana = (fecha: string, clave?: string): Ir => ({
  texto: `Ver semana ${numeroSemana(fecha)}`,
  a: lunesDe(fecha) === lunesDe(hoy()) ? '/semana' : `/semana?semana=${lunesDe(fecha)}`,
  clave,
})

/** Al llegar con "Ver semana N", el ítem movido se trae a la vista, se resalta y recibe el foco (si no, el foco
 *  caía al comienzo de la página y había que buscarlo). Si no está, el foco va al título. */
function llegarA(clave: string | undefined) {
  const fila = clave ? document.querySelector<HTMLElement>(`[data-clave="${clave}"]`) : null
  if (fila) {
    fila.scrollIntoView({ block: 'center' })
    fila.classList.add('recien-agregado')
    window.setTimeout(() => fila.classList.remove('recien-agregado'), 2000)
  }
  enfocarRespaldo(null, clave ?? null)
}

/** Desde Semana, "Ver semana N" conserva la vista (Matriz), la persona y "Solo lo que falta": solo cambia la semana. Si ya se
 *  está mirando esa semana, no se ofrece ir a verla. */
function conservarVista(ir: Ir | undefined, lugar: { pathname: string; search: string }) {
  if (!ir || lugar.pathname !== '/semana' || !ir.a?.startsWith('/semana')) return ir
  const destino = new URLSearchParams(ir.a.split('?')[1])
  const actual = new URLSearchParams(lugar.search)
  for (const clave of ['vista', 'pendientes', 'de']) if (actual.has(clave)) destino.set(clave, actual.get(clave)!)
  if (destino.get('semana') === semanaDe(actual)) return ir.accion ? { ...ir, a: undefined } : undefined
  return { ...ir, a: destino.size ? `/semana?${destino}` : '/semana' }
}

/** El lunes de la semana de esa dirección; null si es la actual (que no lleva parámetro). */
function semanaDe(p: URLSearchParams) {
  const pedida = p.get('semana')
  if (!pedida || !esFecha(pedida)) return null
  return lunesDe(pedida) === lunesDe(hoy()) ? null : lunesDe(pedida)
}

const Ctx = createContext<Avisar>(() => {})

// 10 s: con 6 s el aviso se cerraba antes de alcanzar "Deshacer", sobre todo con teclado. Con 15 s el responsable
// lo encontró demasiado largo (11-12-2026); lo que faltaba era que el texto no se cortara, no más tiempo.
const DURACION = 10000
/** Cuántas acciones recuerda Ctrl+Z. */
const MAX_PILA = 5
const ATAJO = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘Z' : 'Ctrl+Z'

/** Ctrl+Z (⌘Z en Mac) deshace, salvo que se esté escribiendo en un campo, donde deshace el texto como siempre. */
const escribiendo = (el: Element | null) =>
  !!el && (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !['checkbox', 'radio', 'range', 'button', 'submit'].includes(el.type)) || (el as HTMLElement).isContentEditable)

export function AvisosProvider({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const temporizador = useRef<number | undefined>(undefined)
  const siguienteId = useRef(0)
  // Lo que dura el aviso actual: 10 s con Deshacer, 3 s la confirmación "Deshecho". Al sacar el cursor o el foco
  // se vuelve a contar con esta misma duración (antes la confirmación se alargaba a 10 s).
  const duracion = useRef(DURACION)

  const programar = useCallback(() => {
    window.clearTimeout(temporizador.current)
    temporizador.current = window.setTimeout(() => setAviso(null), duracion.current)
  }, [])

  // Las últimas acciones que se pueden deshacer (la más nueva al final). El aviso muestra solo la última, pero
  // Ctrl+Z sigue deshaciendo las anteriores: antes, una segunda acción borraba el Deshacer de la primera.
  const pila = useRef<Aviso[]>([])
  const [hayPila, setHayPila] = useState(false)
  const actualizarPila = (lista: Aviso[]) => {
    pila.current = lista
    setHayPila(lista.length > 0)
  }

  // Lo que se hizo en otra pantalla no se deshace desde esta, donde no se ve; salvo la acción del aviso que sigue a la
  // vista (por ejemplo, crear un proyecto lleva a su ficha, y su Deshacer tiene que seguir funcionando).
  const { pathname, search } = useLocation()
  const lugar = useRef({ pathname, search })
  lugar.current = { pathname, search }
  const navegar = useNavigate()
  const visible = useRef<number | null>(null)
  visible.current = aviso?.deshacer ? aviso.id : null
  useEffect(() => actualizarPila(pila.current.filter((a) => a.id === visible.current)), [pathname])

  const avisar = useCallback<Avisar>(
    (texto, deshacer, ir, opciones) => {
      siguienteId.current += 1
      const origen = document.activeElement instanceof HTMLElement ? document.activeElement : null
      const clave = opciones?.clave ?? claveDe(origen)
      const { pathname, search } = lugar.current
      let desde: Ir | undefined
      if (pathname === '/semana' && clave) {
        const pedida = new URLSearchParams(search).get('semana')
        desde = { texto: `Ver semana ${numeroSemana(pedida && esFecha(pedida) ? pedida : hoy())}`, a: pathname + search, clave }
      }
      const nuevo = { id: siguienteId.current, texto, deshacer, ir: conservarVista(ir, lugar.current), origen, clave, deshecho: opciones?.deshecho, desde }
      setAviso(nuevo)
      if (deshacer) actualizarPila([...pila.current, nuevo].slice(-MAX_PILA))
      duracion.current = DURACION
      programar()
    },
    [programar],
  )

  useEffect(() => () => window.clearTimeout(temporizador.current), [])

  const deshacer = useCallback(() => {
    const ultimo = pila.current[pila.current.length - 1]
    if (!ultimo?.deshacer) return
    ultimo.deshacer()
    const quedan = pila.current.slice(0, -1)
    actualizarPila(quedan)
    // Se confirma lo que se deshizo (también lo anuncia el lector de pantalla), por poco rato. Si queda algo más,
    // la confirmación ofrece "Deshacer lo anterior" (en el teléfono no hay Ctrl+Z) y dura lo de un aviso normal.
    siguienteId.current += 1
    const id = siguienteId.current
    const texto = ultimo.deshecho ?? `Deshecho (${ultimo.texto.charAt(0).toLowerCase()}${ultimo.texto.slice(1)})`
    const anterior = quedan[quedan.length - 1]
    setAviso({
      id,
      texto,
      deshacer: anterior?.deshacer,
      etiqueta: anterior ? 'Deshacer lo anterior' : undefined,
      // Dice qué es "lo anterior": sin esto, el botón deshacía algo a ciegas.
      detalle: anterior ? `Lo anterior: ${anterior.texto}` : undefined,
      origen: null,
      clave: null,
    })
    duracion.current = anterior ? DURACION : 3000
    programar()
    // El botón del aviso desaparece: el foco vuelve a lo que se usó (por ejemplo, la casilla), si sigue en pantalla.
    window.setTimeout(() => {
      enfocarRespaldo(ultimo.origen, ultimo.clave)
      // Si se deshizo mirando otra semana, el ítem no está a la vista: se ofrece volver a la semana donde se hizo.
      const { desde } = ultimo
      const { pathname, search } = lugar.current
      if (!desde || pathname !== '/semana' || desde.a === pathname + search) return
      if (document.querySelector(`[data-clave="${CSS.escape(desde.clave!)}"]`)) return
      setAviso((a) => (a?.id === id ? { ...a, ir: desde } : a))
      duracion.current = DURACION
      programar()
    })
  }, [programar])

  // Si el servidor rechaza un cambio, el aviso que decía que se hizo ya no es cierto: se cierra y queda el de abajo.
  const { sinGuardar } = useStore()
  useEffect(() => {
    if (sinGuardar.length > 0) setAviso(null)
  }, [sinGuardar])

  useEffect(() => {
    if (!hayPila) return
    const fn = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !escribiendo(document.activeElement)) {
        e.preventDefault()
        deshacer()
      }
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [hayPila, deshacer])

  return (
    <Ctx.Provider value={avisar}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
      <SinGuardar />
      {/* La región existe siempre para que los lectores de pantalla anuncien cada aviso nuevo. */}
      <div role="status" aria-live="polite" className="flex w-full justify-center">
        {aviso && (
          <div
            key={aviso.id}
            // Mientras el cursor o el foco están en el aviso, no se cierra solo.
            onMouseEnter={() => window.clearTimeout(temporizador.current)}
            onMouseLeave={programar}
            onFocus={() => window.clearTimeout(temporizador.current)}
            onBlur={programar}
            // Oscuro: blanco sobre las hojas blancas y el papel gris claro se confundía con el fondo.
            // En el teléfono, el texto a todo el ancho y los botones en su propia fila, de 44 px: antes medían 28 px y
            // el texto se partía en 5 líneas en una columna angosta.
            className="pointer-events-auto flex w-full max-w-xl min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-slate-800 py-2 pr-2 pl-3 text-sm shadow-lg sm:w-auto sm:flex-nowrap"
          >
            {/* Sin cortar: la parte final suele decir adónde fue lo que se cambió. */}
            <span className="w-full min-w-0 break-words text-white sm:w-auto">
              {aviso.texto}
              {aviso.detalle && <span className="block text-xs text-slate-300">{aviso.detalle}</span>}
            </span>
            {aviso.ir && (
              <button
                onClick={() => {
                  const { a, clave, accion, luego } = aviso.ir!
                  accion?.()
                  if (a) navegar(a)
                  // Si se puede deshacer, el aviso sigue (sin este botón) y vuelve a contar: en el teléfono no hay Ctrl+Z,
                  // y al cerrarlo se perdía Deshacer justo al ver dónde quedó el ítem.
                  setAviso(aviso.deshacer ? { ...aviso, texto: luego ?? aviso.texto, ir: undefined } : null)
                  programar()
                  window.setTimeout(() => {
                    // Algo ya hecho no se ve con "Solo lo que falta", ni lo de otra persona si se mira a una: ahí se
                    // quitan los filtros para mostrarlo.
                    const oculto = clave && a && /[?&](pendientes|de)=/.test(a) && !document.querySelector(`[data-clave="${CSS.escape(clave)}"]`)
                    if (!oculto || !a) return llegarA(clave)
                    const [ruta, filtros] = a.split('?')
                    const sinFiltros = new URLSearchParams(filtros)
                    for (const f of ['pendientes', 'de']) sinFiltros.delete(f)
                    navegar(sinFiltros.size ? `${ruta}?${sinFiltros}` : ruta, { replace: true })
                    window.setTimeout(() => llegarA(clave), 100)
                  }, 100)
                }}
                className="ml-auto min-h-11 shrink-0 rounded px-2 py-1 font-medium whitespace-nowrap text-white underline-offset-2 hover:bg-slate-700 hover:underline focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:outline-none sm:min-h-0"
              >
                {aviso.ir.texto}
              </button>
            )}
            {aviso.deshacer && (
              <button onClick={deshacer} aria-keyshortcuts="Control+Z" className={`${aviso.ir ? '' : 'ml-auto'} min-h-11 shrink-0 rounded px-2 py-1 sm:min-h-0 font-medium text-indigo-300 hover:bg-slate-700 focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:outline-none`}>
                {aviso.etiqueta ?? 'Deshacer'}
                {/* El atajo se muestra solo donde hay teclado físico probable (pantallas medianas en adelante). */}
                <span aria-hidden className="ml-1.5 hidden text-xs font-normal text-slate-400 sm:inline">{ATAJO}</span>
              </button>
            )}
          </div>
        )}
      </div>
      </div>
    </Ctx.Provider>
  )
}

/**
 * Lo que no se pudo guardar. No se cierra solo: se va al guardarse (con Reintentar o repitiendo el cambio) o al
 * descartarlo. Va al pie, donde estaba el aviso que decía que se hizo, y no arriba, fuera de la vista.
 */
function SinGuardar() {
  const { sinGuardar, reintentarSinGuardar, descartarSinGuardar } = useStore()
  const avisar = useAvisar()
  const [intentando, setIntentando] = useState(false)
  const n = sinGuardar.length
  const [unico] = sinGuardar
  const que = n === 1 ? (unico.nombre ? `«${unico.nombre}»` : '1 cambio') : `${n} cambios`
  const reintentar = async () => {
    if (intentando) return
    setIntentando(true)
    const listo = await reintentarSinGuardar()
    setIntentando(false)
    if (!listo) return
    avisar(n === 1 ? `Ahora sí se guardó ${que}` : `Ahora sí se guardaron ${que}`)
    // El botón desaparece: el foco va al título, no al comienzo de la página.
    window.setTimeout(() => enfocarRespaldo(null, null), 50)
  }
  return (
    <div role="alert" className="flex w-full justify-center">
      {n > 0 && (
        <div className="pointer-events-auto flex w-full max-w-xl min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-red-200 bg-red-50 py-2 pr-2 pl-3 text-sm text-red-800 shadow-lg sm:flex-nowrap">
          <span className="w-full min-w-0 break-words sm:w-auto sm:flex-1">
            <b className="font-medium">{n === 1 ? 'No se guardó' : 'No se guardaron'} {que}.</b> Revisa tu conexión e inténtalo de nuevo.
            <span className="block text-xs text-red-700">Detalle: {sinGuardar[n - 1].detalle}</span>
          </span>
          {/* No se deshabilita mientras intenta: el foco se perdía. */}
          <button onClick={reintentar} aria-disabled={intentando} className="ml-auto min-h-11 shrink-0 rounded px-2 py-1 font-medium text-red-800 underline underline-offset-2 hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:outline-none sm:min-h-0">
            {intentando ? 'Reintentando…' : 'Reintentar'}
          </button>
          <button
            onClick={() => {
              descartarSinGuardar()
              window.setTimeout(() => enfocarRespaldo(null, null), 50)
            }}
            aria-label={n === 1 ? 'Descartar el cambio que no se guardó' : 'Descartar los cambios que no se guardaron'}
            title="Descartar"
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:outline-none sm:min-h-7 sm:min-w-7"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      )}
    </div>
  )
}

/** Muestra un aviso breve. Si se pasa `deshacer`, el aviso ofrece el botón "Deshacer". */
export const useAvisar = () => useContext(Ctx)
