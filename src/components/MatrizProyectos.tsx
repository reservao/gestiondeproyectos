import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AvanceEnLinea, BotonPasar, COLOR_TIPO, EditorAgenda, useAlternar, type PasarSemana } from './Agenda'
import { FormCumplirHito } from './formularios'
import { Avatar, Badge, BadgeLinea, BadgePrioridad } from './ui'
import { accionCasilla, ETIQUETA_TIPO, type ItemAgenda } from '../lib/agenda'
import { fmt, relativo } from '../lib/fechas'
import { useLookups } from '../lib/store'
import { plural } from '../lib/texto'
import type { Hito, Proyecto } from '../lib/types'

/**
 * Matriz de la semana: una fila por proyecto (columna 1) y, hacia la derecha,
 * una tarjeta por cada actividad propuesta para esa semana.
 */
export function MatrizProyectos({
  proyectos,
  items,
  onAgregar,
  onAlternar,
  pasar,
  columna = 'Qué toca esta semana',
}: {
  /** Encabezado de la columna de tarjetas: Semana dice qué semana es y si incluye lo atrasado. */
  columna?: string
  proyectos: Proyecto[]
  items: ItemAgenda[]
  onAgregar: (proyectoId: string | null) => void
  /** Se llama justo antes de marcar o desmarcar (Semana lo usa para dejar la tarjeta en su lugar). */
  onAlternar?: (i: ItemAgenda) => void
  pasar?: PasarSemana
}) {
  const { persona } = useLookups()
  const [editando, setEditando] = useState<ItemAgenda | null>(null)

  const filas: { proyecto: Proyecto | null; items: ItemAgenda[] }[] = [
    ...proyectos.map((p) => ({ proyecto: p, items: items.filter((i) => i.proyectoId === p.id) })),
    { proyecto: null, items: items.filter((i) => !i.proyectoId) },
  ].filter((f) => f.proyecto || f.items.length > 0)

  return (
    // En el teléfono la tabla se apila: el proyecto arriba a todo el ancho y sus tarjetas debajo (la columna fija
    // de 256 px dejaba unos 80 px para las tarjetas). Desde "sm" es la matriz de siempre.
    <div className="card overflow-x-auto">
      <table className="block w-full border-collapse text-sm sm:table">
        <thead className="hidden sm:table-header-group">
          <tr className="text-left text-xs text-slate-500">
            <th className="sticky left-0 z-10 w-64 min-w-64 border-r border-b border-slate-200 bg-white px-3 py-2 font-medium">Proyecto</th>
            <th className="border-b border-slate-200 px-3 py-2 font-medium">{columna}</th>
          </tr>
        </thead>
        <tbody className="block sm:table-row-group">
          {filas.map(({ proyecto: p, items: lista }) => {
            const pendientes = lista.filter((i) => !i.hecho).length
            const atrasados = lista.filter((i) => i.atrasado).length
            const consultores = (p?.consultoresIds ?? []).map((c) => persona(c)).filter((c) => !!c)
            return (
              <tr key={p?.id ?? 'general'} className="block border-b border-slate-200 align-top sm:table-row sm:border-b-0">
                <td className="block bg-white px-3 pt-3 sm:sticky sm:left-0 sm:z-10 sm:table-cell sm:w-64 sm:min-w-64 sm:border-r sm:border-b sm:border-slate-200 sm:py-3">
                  {p ? (
                    <Link to={`/proyectos/${p.id}`} className="block hover:text-indigo-600">
                      <div className="text-xs text-slate-500">{p.codigo}</div>
                      <div className="font-semibold">{p.nombre}</div>
                      <div className="text-xs text-slate-500">{p.cliente}</div>
                      <div className="mt-1">
                        <BadgeLinea lineaId={p.lineaId} />
                      </div>
                    </Link>
                  ) : (
                    <div className="font-semibold text-slate-500">General / sin proyecto</div>
                  )}
                  {p && (
                    // Con los nombres escritos: los de los consultores salían solo al pasar el mouse (en el teléfono, nunca).
                    <div className="mt-2 space-y-1 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Avatar persona={persona(p.jefeId)} decorativo />
                        <span>Jefe: {persona(p.jefeId)?.nombre.split(' ')[0] ?? 'sin asignar'}</span>
                      </div>
                      {consultores.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <span className="flex shrink-0 -space-x-1.5">
                            {consultores.map((c) => (
                              <Avatar key={c.id} persona={c} decorativo />
                            ))}
                          </span>
                          <span className="min-w-0">
                            {consultores.length === 1 ? 'Consultor' : 'Consultores'}: {consultores.map((c) => c.nombre.split(' ')[0]).join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="mt-2 text-xs text-slate-500">
                    {pendientes} por hacer
                    {atrasados > 0 && <span className="ml-1 font-medium text-red-600">· {plural(atrasados, 'atrasado')}</span>}
                  </div>
                </td>
                <td className="block p-2 sm:table-cell sm:border-b sm:border-slate-200">
                  {/* Grilla flexible: con tarjetas de 192 px fijos el responsable quedaba en "Bru…", la fecha en dos
                      líneas y sobraba espacio a la derecha de la celda. */}
                  <div className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
                    {lista.map((i) => (
                      <Tarjeta key={i.clave} item={i} onAbrir={() => setEditando(i)} onAlternar={onAlternar} pasar={pasar} />
                    ))}
                    <button
                      data-agregar
                      onClick={() => onAgregar(p?.id ?? null)}
                      aria-label={`Agregar pendiente a ${p ? p.codigo || p.nombre : 'General / sin proyecto'}`}
                      className="flex min-h-11 w-full items-center justify-center rounded-md border border-dashed sm:min-h-20 border-slate-300 text-xs text-slate-500 hover:border-indigo-400 hover:text-indigo-600"
                    >
                      + Agregar pendiente
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {editando && <EditorAgenda item={editando} onCerrar={() => setEditando(null)} />}
    </div>
  )
}

function Tarjeta({ item: i, onAbrir, onAlternar, pasar }: { item: ItemAgenda; onAbrir: () => void; onAlternar?: (i: ItemAgenda) => void; pasar?: PasarSemana }) {
  const { persona } = useLookups()
  const [cumpliendo, setCumpliendo] = useState<Hito | null>(null)
  const alternar = useAlternar(setCumpliendo)
  const responsable = persona(i.personaId)
  return (
    <div
      // Tarjeta plana dentro de la celda: el atraso ya lo dicen la fecha en rojo y la cifra de la fila.
      data-clave={i.clave}
      // Lo hecho se tacha (sin bajar la opacidad de toda la tarjeta, que dejaba el texto ilegible), como en la lista.
      className="flex w-full flex-col gap-1.5 rounded-md border border-slate-200 bg-slate-50/60 p-2"
    >
      <div className="flex items-start gap-1.5">
        {/* La etiqueta agranda el área de toque de la casilla sin cambiar cómo se ve. */}
        <label className="-m-2.5 flex shrink-0 cursor-pointer p-2.5">
        <input type="checkbox" checked={i.hecho} onChange={() => {
            onAlternar?.(i)
            alternar(i)
          }} aria-label={`${accionCasilla(i)}: ${i.titulo}`} aria-haspopup={i.tipo === 'hito' && !i.hecho ? 'dialog' : undefined} className="h-4 w-4 accent-indigo-600" title={accionCasilla(i)} />
        </label>
        <button onClick={onAbrir} className={`text-left text-sm leading-snug hover:text-indigo-600 ${i.hecho ? 'text-slate-500 line-through' : ''}`}>
          {i.titulo}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <Badge color={COLOR_TIPO[i.tipo]}>{ETIQUETA_TIPO[i.tipo]}</Badge>
        {i.prioridad && i.tipo !== 'actividad' && <BadgePrioridad p={i.prioridad} />}
        {/* Sin insignia "Atrasado", igual que la vista por persona: lo dicen la fecha en rojo y la cifra de la fila. */}
        {/* El avance de la Gantt se actualiza aquí igual que en la lista. */}
        {i.tipo === 'actividad' && !i.hecho && <AvanceEnLinea item={i} onCompletar={() => onAlternar?.(i)} enTarjeta />}
        {pasar && <BotonPasar item={i} pasar={pasar} className="-my-2.5 ml-auto sm:my-0" />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-slate-500">
        {/* Un pendiente sin día no dice nada, como en la lista por persona. */}
        <span className={i.atrasado ? 'font-semibold text-red-600' : ''}>
          {i.tipo === 'actividad' ? `${fmt(i.inicio)} → ${fmt(i.fecha)}` : i.fecha ? `${fmt(i.fecha, 'EEE d MMM')}${i.hecho ? '' : ` · ${relativo(i.fecha)}`}` : ''}
        </span>
        <span className="ml-auto flex min-w-0 items-center gap-1">
          <span className="truncate">{responsable?.nombre.split(' ')[0] ?? 'Sin responsable'}</span>
          {/* Decorativo: el nombre ya está al lado (el lector decía "Bruno Bruno Soto"). */}
          <Avatar persona={responsable} decorativo />
        </span>
      </div>
      {cumpliendo && <FormCumplirHito hito={cumpliendo} onCerrar={() => setCumpliendo(null)} />}
    </div>
  )
}
