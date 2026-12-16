import { useEffect, useRef, useState } from 'react'
import { Pencil, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { accionCasilla, ETIQUETA_TIPO, type ItemAgenda } from '../lib/agenda'
import { fmt, hoy, relativo } from '../lib/fechas'
import { useLookups, useStore } from '../lib/store'
import { FormActividad, FormCumplirHito, FormEntregable, FormHito, FormItemSemana, FormTarea } from './formularios'
import type { Entidad, Hito, Persona } from '../lib/types'
import { enfocarRespaldo } from '../lib/foco'
import { useAvisar } from './Avisos'
import { Avatar, Badge, BadgePrioridad, Vacio } from './ui'

/** El tipo va en gris; solo el hito de gestión lleva su ámbar (DESIGN.md: índigo = acción, verde = cumplido). */
export const COLOR_TIPO: Record<ItemAgenda['tipo'], 'amber' | 'slate'> = {
  entregable: 'slate',
  hito: 'amber',
  tarea: 'slate',
  actividad: 'slate',
  manual: 'slate',
}

/**
 * Marca o desmarca como hecho cualquier cosa de la agenda, según su tipo, y avisa con la opción de deshacer.
 * Un hito de gestión no se marca directo: se pasa a `onCumplirHito` para pedir la fecha real y el n° de OC o factura.
 * Al desmarcar un hito se conserva su fecha real. Al desmarcar una tarea o una actividad vuelve a como estaba antes
 * de marcarla (estado o avance), si se marcó en este navegador; si no, la actividad queda en 0 % y el aviso lo dice.
 */
// Cómo estaba cada tarea o actividad antes de marcarla como hecha, para devolverla a ese punto al desmarcarla.
// Se guarda en este navegador para no tocar la base de datos.
const CLAVE_ANTES = 'gestiondeproyectos:antes-de-hecho'

function leerAntes(): Record<string, string | number> {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_ANTES) ?? '{}')
  } catch {
    return {}
  }
}

function escribirAntes(m: Record<string, string | number>) {
  try {
    localStorage.setItem(CLAVE_ANTES, JSON.stringify(m))
  } catch {
    // sin almacenamiento: al desmarcar se usa el valor por defecto
  }
}

function recordarAntes(clave: string, valor: string | number) {
  escribirAntes({ ...leerAntes(), [clave]: valor })
}

function recuperarAntes(clave: string) {
  const m = leerAntes()
  const valor = m[clave]
  delete m[clave]
  escribirAntes(m)
  return valor
}

export function useAlternar(onCumplirHito: (h: Hito) => void) {
  const { db, guardar } = useStore()
  const avisar = useAvisar()
  return (i: ItemAgenda) => {
    const id = i.refId
    // Guarda el cambio y avisa; "Deshacer" vuelve a guardar el registro tal como estaba.
    const cambiar = <C extends 'entregables' | 'hitos' | 'tareas' | 'actividades' | 'itemsSemana'>(
      col: C,
      previo: Entidad<C>,
      nuevo: Entidad<C>,
      hecho: boolean,
      nota = '',
      antes?: string | number,
    ) => {
      guardar(col, nuevo)
      avisar(`${hecho ? 'Marcado como hecho' : 'Desmarcado'}: ${i.titulo}${nota}`, () => {
        guardar(col, previo, true)
        // La memoria de "cómo estaba antes de hecho" sigue al deshacer: se borra si se deshace un marcado
        // y se repone si se deshace un desmarcado (así un desmarcado posterior vuelve al estado correcto).
        if (hecho) recuperarAntes(i.clave)
        else if (antes !== undefined) recordarAntes(i.clave, antes)
      }, undefined, { deshecho: `Deshecho (${hecho ? 'marcado como hecho' : 'desmarcado'}: ${i.titulo})` })
    }
    if (i.tipo === 'entregable') {
      const x = db.entregables.find((e) => e.id === id)
      if (x) cambiar('entregables', x, { ...x, estado: x.estado === 'entregado' ? 'pendiente' : 'entregado' }, x.estado !== 'entregado')
    } else if (i.tipo === 'hito') {
      const x = db.hitos.find((e) => e.id === id)
      if (!x) return
      if (x.cumplido) cambiar('hitos', x, { ...x, cumplido: false }, false)
      else onCumplirHito(x)
    } else if (i.tipo === 'tarea') {
      const x = db.tareas.find((e) => e.id === id)
      if (!x) return
      if (x.estado !== 'hecho') {
        recordarAntes(i.clave, x.estado)
        cambiar('tareas', x, { ...x, estado: 'hecho' }, true)
      } else {
        const antes = recuperarAntes(i.clave)
        const estado = antes === 'en_curso' || antes === 'revision' ? antes : 'por_hacer'
        cambiar('tareas', x, { ...x, estado }, false, '', antes)
      }
    } else if (i.tipo === 'actividad') {
      const x = db.actividades.find((e) => e.id === id)
      if (!x) return
      if (x.avance < 100) {
        recordarAntes(i.clave, x.avance)
        cambiar('actividades', x, { ...x, avance: 100 }, true)
      } else {
        const antes = recuperarAntes(i.clave)
        const avance = typeof antes === 'number' && antes >= 0 && antes < 100 ? antes : 0
        // Sin el avance de antes (se marcó en otro computador), se dice en qué quedó para que se ajuste en la Gantt.
        cambiar('actividades', x, { ...x, avance }, false, typeof antes === 'number' ? '' : ' · quedó en 0 % de avance', antes)
      }
    } else {
      const x = db.itemsSemana.find((e) => e.id === id)
      if (x) cambiar('itemsSemana', x, { ...x, hecho: !x.hecho }, !x.hecho)
    }
  }
}

export interface PasarSemana {
  /** El número de la semana de destino. */
  semana: string
  alPasar: (i: ItemAgenda, origen: HTMLElement) => void
}

/**
 * Pasa un solo pendiente a la semana siguiente sin abrirlo. Solo los agregados a mano: la fecha de lo demás es un
 * compromiso del proyecto y se cambia en su ficha.
 */
export function BotonPasar({ item, pasar, className = '' }: { item: ItemAgenda; pasar: PasarSemana; className?: string }) {
  if (item.tipo !== 'manual' || item.hecho) return null
  return (
    <button
      onClick={(e) => pasar.alPasar(item, e.currentTarget)}
      aria-label={`Pasar a la semana ${pasar.semana}: ${item.titulo}`}
      title={`Pasar a la semana ${pasar.semana}`}
      className={`min-h-11 shrink-0 rounded px-1.5 text-xs text-indigo-600 hover:bg-indigo-50 sm:min-h-6 ${className}`}
    >
      Semana {pasar.semana} <span aria-hidden>→</span>
    </button>
  )
}

/** Lista de cosas por hacer: se pueden marcar como hechas y abrir para editar. */
export function ListaAgenda({
  items,
  mostrarProyecto = true,
  mostrarPersona = true,
  mostrarAtraso = true,
  onAlternar,
  pasar,
  vacio = 'Nada por aquí.',
}: {
  items: ItemAgenda[]
  mostrarProyecto?: boolean
  mostrarPersona?: boolean
  /** Falso cuando la lista ya está bajo un título que dice que todo está atrasado. */
  mostrarAtraso?: boolean
  /** Se llama justo antes de marcar o desmarcar un ítem (Inicio lo usa para dejar la fila en su lugar). */
  onAlternar?: (i: ItemAgenda) => void
  /** Si se da, cada pendiente sin hacer se puede pasar a otra semana con un clic. */
  pasar?: PasarSemana
  vacio?: string
}) {
  const { persona, proyecto } = useLookups()
  const [editando, setEditando] = useState<ItemAgenda | null>(null)
  const [cumpliendo, setCumpliendo] = useState<Hito | null>(null)
  const alternar = useAlternar(setCumpliendo)

  if (items.length === 0) return <Vacio>{vacio}</Vacio>

  return (
    <>
      <ul className="divide-y divide-slate-100">
        {items.map((i) => {
          const pr = proyecto(i.proyectoId)
          return (
            <li key={i.clave} data-clave={i.clave} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 py-1.5">
              {/* La etiqueta agranda el área de toque de la casilla (36 px) sin cambiar cómo se ve. */}
              <label className="-m-2.5 flex shrink-0 cursor-pointer p-2.5">
                <input type="checkbox" checked={i.hecho} onChange={() => {
                    onAlternar?.(i)
                    alternar(i)
                  }}
                  aria-label={`${accionCasilla(i)}: ${i.titulo}`}
                  aria-haspopup={i.tipo === 'hito' && !i.hecho ? 'dialog' : undefined}
                  className="h-4 w-4 accent-indigo-600" title={accionCasilla(i)} />
              </label>
              {/* El botón cubre solo el título (el enlace al proyecto no puede ir dentro de un botón); con el mouse,
                  un clic en cualquier parte de la fila también abre el editor, salvo en el enlace. */}
              <div
                className="group @container min-w-0 flex-1 cursor-pointer"
                onClick={(e) => {
                  if (!(e.target as HTMLElement).closest('a, button')) setEditando(i)
                }}
              >
                <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditando(i)}
                  title="Editar"
                  aria-describedby={`datos-${i.clave}`}
                  className={`block max-w-full shrink-0 truncate rounded text-left text-sm underline-offset-2 group-hover:underline focus-visible:underline ${i.hecho ? 'text-slate-500 line-through' : ''}`}
                >
                  <span className="sr-only">Editar: </span>
                  {i.titulo}
                </button>
                {/* El código solo no dice qué proyecto es. En filas angostas, el nombre ocupa lo que deja libre el título,
                    sin sumar una línea; si quedan menos de 5 rem, salta a una segunda línea que no se ve. */}
                {mostrarProyecto && pr?.codigo && (
                  <span aria-hidden className="flex h-4 min-w-0 flex-1 flex-wrap overflow-hidden text-xs text-slate-500 @md:hidden">
                    <span className="h-4 w-px" />
                    <span className="h-4 min-w-20 flex-1 basis-20 truncate text-right">{pr.nombre}</span>
                  </span>
                )}
                </div>
                <div className="flex items-center gap-2">
                <div id={`datos-${i.clave}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-xs text-slate-500">
                  <Badge color={COLOR_TIPO[i.tipo]}>{ETIQUETA_TIPO[i.tipo]}</Badge>
                  {i.prioridad && i.tipo !== 'actividad' && <BadgePrioridad p={i.prioridad} />}
                  {mostrarProyecto && pr && (
                    // En el teléfono, el área de toque crece hacia arriba y abajo sin mover nada.
                    // Fuera del recorrido con Tab: con casilla, editar, proyecto y avance eran 3 a 4 paradas por fila
                    // (más de 70 en la semana). Sigue siendo un enlace para el mouse y el lector de pantalla.
                    <Link to={`/proyectos/${pr.id}`} tabIndex={-1} title={[pr.codigo, pr.nombre, pr.cliente].filter(Boolean).join(' · ')} className="-my-2 truncate py-2 hover:text-indigo-600 sm:my-0 sm:py-0">
                      {pr.codigo || pr.nombre}
                      {pr.codigo && <span className="sr-only @md:not-sr-only"> · {pr.nombre}</span>}
                    </Link>
                  )}
                  {/* En lo hecho, solo la fecha: "hace 3 días" se leía como un atraso. */}
                  {i.fecha && (
                    <span className={i.atrasado ? 'font-semibold text-red-600' : ''}>
                      {i.tipo === 'actividad' ? `${fmt(i.inicio)} → ${fmt(i.fecha)}` : `${fmt(i.fecha, 'EEE d MMM')}${i.hecho ? '' : ` · ${relativo(i.fecha)}`}`}
                    </span>
                  )}
                  {/* "En curso" incluye actividades que empiezan más adelante en la semana: se dice cuándo. */}
                  {i.tipo === 'actividad' && !i.hecho && !!i.inicio && i.inicio > hoy() && <span>empieza {relativo(i.inicio)}</span>}
                  {i.atrasado && mostrarAtraso && <Badge color="red">Atrasado</Badge>}
                </div>
                {/* En la línea de los datos: al lado del título lo cortaba. */}
                {pasar && <BotonPasar item={i} pasar={pasar} className="-my-3 -mr-1.5 sm:-my-1" />}
                </div>
              </div>
              {i.tipo === 'actividad' && !i.hecho && <AvanceEnLinea item={i} onCompletar={() => onAlternar?.(i)} />}
              {mostrarPersona && <PersonaFila persona={persona(i.personaId)} />}
            </li>
          )
        })}
      </ul>
      {editando && <EditorAgenda item={editando} onCerrar={() => setEditando(null)} />}
      {cumpliendo && <FormCumplirHito hito={cumpliendo} onCerrar={() => setCumpliendo(null)} />}
    </>
  )
}

/**
 * El avance de una actividad de la Gantt, que se actualiza en la misma fila: un clic muestra un deslizador,
 * Enter o "Guardar" lo guarda (con aviso y Deshacer) y Escape o la ✕ lo dejan como estaba (en el teléfono no hay Escape).
 */
export function AvanceEnLinea({ item, onCompletar, enTarjeta = false }: { item: ItemAgenda; onCompletar?: () => void; enTarjeta?: boolean }) {
  const { db, guardar } = useStore()
  const avisar = useAvisar()
  const [valor, setValor] = useState<number | null>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const volverFoco = useRef(false)
  const act = db.actividades.find((a) => a.id === item.refId)

  // Al terminar de editar, el foco vuelve al botón del avance (y no se pierde al comienzo de la página).
  useEffect(() => {
    if (valor === null && volverFoco.current) {
      volverFoco.current = false
      boton.current?.focus()
    }
  }, [valor])

  if (!act) return null
  const terminar = (guardarlo: boolean) => {
    if (guardarlo && valor !== null && valor !== act.avance) {
      // Llegar a 100 % es lo mismo que marcar la casilla: la fila queda tachada en su lugar y,
      // si después se desmarca, vuelve al avance que tenía.
      if (valor === 100) {
        onCompletar?.()
        recordarAntes(item.clave, act.avance)
      }
      guardar('actividades', { ...act, avance: valor })
      avisar(valor === 100 ? `Marcado como hecho: ${item.titulo}` : `Avance de ${item.titulo}: ${valor} %`, () => {
        guardar('actividades', act, true)
        if (valor === 100) recuperarAntes(item.clave)
      }, undefined, { deshecho: `Deshecho: el avance de ${item.titulo} vuelve a ${act.avance} %` })
    }
    volverFoco.current = true
    setValor(null)
    // Al 100 % este control desaparece (la actividad quedó hecha): el foco va a la casilla de su fila, no al comienzo
    // de la página.
    if (guardarlo && valor === 100 && act.avance !== 100) window.setTimeout(() => enfocarRespaldo(null, item.clave), 50)
  }

  if (valor === null) {
    return (
      <button
        ref={boton}
        onClick={() => setValor(act.avance)}
        aria-label={`Avance de ${item.titulo}: ${act.avance} %. Actualizar`}
        title="Actualizar avance"
        className={`group flex shrink-0 items-center gap-1 rounded px-1.5 py-2.5 text-xs text-slate-600 tabular-nums hover:bg-indigo-50 hover:text-indigo-700 sm:py-0.5 ${enTarjeta ? 'ml-auto' : ''}`}
      >
        {act.avance} %
        <Pencil size={11} aria-hidden className="text-slate-500 group-hover:text-indigo-600" />
      </button>
    )
  }
  return (
    <div
      // Baja siempre a su propia línea, bajo el título: al lado del título lo dejaba en "An…" en el teléfono y en unos
      // 70 px en las tarjetas de Semana a 3 columnas. En la tarjeta de la Matriz va a todo el ancho; en la lista,
      // alineado con el título y con el deslizador de 20 rem como máximo, para que no cruce toda una fila ancha.
      className={enTarjeta ? 'flex w-full items-center gap-1.5' : 'order-last flex w-full shrink-0 items-center gap-1.5 pl-7'}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          terminar(true)
        } else if (e.key === 'Escape') {
          e.stopPropagation()
          terminar(false)
        }
      }}
    >
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        autoFocus
        value={valor}
        onChange={(e) => setValor(Number(e.target.value))}
        aria-label={`Avance de ${item.titulo}`}
        aria-valuetext={valor === 100 ? '100 %, se marca como hecho' : `${valor} %`}
        className={`min-w-0 flex-1 accent-indigo-600 ${enTarjeta ? '' : 'sm:max-w-xs'}`}
      />
      {/* Llegar a 100 % marca la actividad como hecha: se dice antes de guardar. */}
      <span className="shrink-0 text-right text-xs tabular-nums" aria-hidden>
        {valor} %{valor === 100 && <span className="text-slate-500"> · hecho</span>}
      </span>
      <button onClick={() => terminar(true)} className="rounded px-2 py-2.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 sm:px-1.5 sm:py-1">
        Guardar
      </button>
      <button onClick={() => terminar(false)} aria-label="Cancelar" title="Cancelar" className="rounded p-2.5 text-slate-500 sm:p-1 hover:bg-slate-100 hover:text-slate-700">
        <X size={14} aria-hidden />
      </button>
    </div>
  )
}

export function EditorAgenda({ item, onCerrar }: { item: ItemAgenda; onCerrar: () => void }) {
  const { db } = useStore()
  const pid = item.proyectoId ?? ''
  switch (item.tipo) {
    case 'entregable':
      return <FormEntregable entregable={db.entregables.find((x) => x.id === item.refId)} proyectoId={pid} onCerrar={onCerrar} />
    case 'hito':
      return <FormHito hito={db.hitos.find((x) => x.id === item.refId)} proyectoId={pid} onCerrar={onCerrar} />
    case 'tarea':
      return <FormTarea tarea={db.tareas.find((x) => x.id === item.refId)} proyectoId={pid} onCerrar={onCerrar} />
    case 'actividad':
      return <FormActividad actividad={db.actividades.find((x) => x.id === item.refId)} proyectoId={pid} onCerrar={onCerrar} />
    case 'manual': {
      const m = db.itemsSemana.find((x) => x.id === item.refId)
      return m ? <FormItemSemana item={m} semana={m.semana} onCerrar={onCerrar} /> : null
    }
  }
}

/** En la vista de todo el equipo, el nombre corto junto al avatar: en el teléfono no hay "title" que leer. */
function PersonaFila({ persona }: { persona?: Persona }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <Avatar persona={persona} />
      {persona && <span aria-hidden className="max-w-[6rem] truncate text-xs text-slate-600">{persona.nombre.split(' ')[0]}</span>}
    </span>
  )
}
