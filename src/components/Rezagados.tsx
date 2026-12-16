import { useState } from 'react'
import { hoy, lunesDe, numeroSemana } from '../lib/fechas'
import { claveVecinaDe, enfocarRespaldo } from '../lib/foco'
import { useStore } from '../lib/store'
import type { ItemSemana } from '../lib/types'
import { useAvisar } from './Avisos'
import { FormItemSemana } from './formularios'

/** Cuántos se ven sin abrir la lista en pantallas anchas, para no empujar las tarjetas hacia abajo. */
const REZAGADOS_A_LA_VISTA = 3

/**
 * Pendientes que quedaron sin hacer en semanas anteriores. Antes no aparecían en ninguna parte si nadie los pasaba a
 * la semana siguiente. No se traen solos: cada persona decide cuáles siguen vigentes (decisión del 14-12-2026).
 * En Semana es una tarjeta propia; en Inicio (`enInicio`), un grupo más de la lista.
 */
export function Rezagados({ pendientes, yoId, enInicio }: { pendientes: ItemSemana[]; yoId: string | null; enInicio?: { vista: 'mio' | 'equipo' } }) {
  const { db, guardar } = useStore()
  const lunes = lunesDe(hoy())
  const soloMios = enInicio?.vista === 'mio'
  const avisar = useAvisar()
  const [abierto, setAbierto] = useState(false)
  const [editando, setEditando] = useState<ItemSemana | null>(null)
  // Los tuyos primero; el resto, del más antiguo al más nuevo.
  const lista = [...pendientes].sort((a, b) => Number(b.personaId === yoId) - Number(a.personaId === yoId))
  const n = lista.length
  const nombreDe = (id: string | null) => db.personas.find((p) => p.id === id)?.nombre.split(' ')[0]
  const traer = (cuales: ItemSemana[], origen: HTMLElement) => {
    // El siguiente de la lista (o el anterior), antes de que esta fila desaparezca.
    const vecina = claveVecinaDe(origen)
    cuales.forEach((m) => guardar('itemsSemana', { ...m, semana: lunes }))
    const [m] = cuales
    const uno = cuales.length === 1
    const quien = nombreDe(m.personaId)
    // En Inicio no hay tarjetas por persona: basta con decir de quién es, si se mira a todo el equipo.
    const donde = soloMios ? '' : enInicio ? (quien ? ` · es de ${quien}` : ' · está sin responsable') : quien ? ` · está en la tarjeta de ${quien}` : ' · está sin responsable'
    avisar(
      uno ? `${m.titulo} pasó a esta semana${donde}` : `${cuales.length} pendientes pasaron a esta semana`,
      () => cuales.forEach((x) => guardar('itemsSemana', x)),
      undefined,
      {
        deshecho: uno ? `Deshecho: ${m.titulo} vuelve a la semana ${numeroSemana(m.semana)}` : `Deshecho: ${cuales.length} pendientes vuelven a sus semanas`,
        clave: `rezagado-${m.id}`,
      },
    )
    window.setTimeout(() => {
      for (const x of cuales) {
        const fila = document.querySelector<HTMLElement>(`[data-clave="m${x.id}"]`)
        fila?.classList.add('recien-agregado')
        window.setTimeout(() => fila?.classList.remove('recien-agregado'), 2000)
      }
      enfocarRespaldo(null, uno && vecina ? vecina : `m${m.id}`)
    }, 50)
  }
  if (n === 0) return null
  const Titulo = enInicio ? 'h3' : 'h2'
  return (
    <section className={enInicio ? 'pt-3 pb-1' : 'card p-4'} aria-labelledby="rezagados">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <Titulo id="rezagados" className={enInicio ? 'text-xs font-semibold text-slate-600' : 'text-sm font-semibold'}>
          {n === 1 ? '1 pendiente quedó' : `${n} pendientes quedaron`} en semanas anteriores
        </Titulo>
        <div className="-mb-3 -ml-2 flex items-center sm:-mr-2 sm:mb-0 sm:ml-0">
          {/* En el teléfono la lista parte cerrada, como la de hitos sin fecha. */}
          <button
            className={`min-h-11 shrink-0 rounded px-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 sm:min-h-7 ${n > REZAGADOS_A_LA_VISTA ? '' : 'sm:hidden'}`}
            aria-expanded={abierto}
            aria-controls="lista-rezagados"
            onClick={() => setAbierto((x) => !x)}
          >
            {abierto ? 'Ver menos' : n === 1 ? 'Verlo' : `Ver los ${n}`}
          </button>
          {n > 1 && (
            <button className="min-h-11 shrink-0 rounded px-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 sm:min-h-7" onClick={(e) => traer(lista, e.currentTarget)}>
              Traer todos
            </button>
          )}
        </div>
      </div>
      <ul id="lista-rezagados" className={`mt-2 divide-y divide-slate-100 ${abierto ? '' : 'hidden sm:block'}`}>
        {lista.slice(0, abierto ? n : REZAGADOS_A_LA_VISTA).map((m) => {
          const proyecto = db.proyectos.find((p) => p.id === m.proyectoId)
          return (
            <li key={m.id} data-clave={`rezagado-${m.id}`} className="flex items-center gap-3 py-1.5 text-sm sm:py-1">
              {/* En pantallas anchas, todo en una línea, para no empujar las tarjetas. */}
              <span className="min-w-0 flex-1 sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-2">
                {/* Abre el mismo cuadro de siempre: ahí se marca como hecho, se cambia de semana o se elimina. */}
                <button onClick={() => setEditando(m)} aria-haspopup="dialog" className="max-w-full py-1 text-left break-words hover:text-indigo-600 hover:underline">
                  {m.titulo}
                </button>
                <span className="block text-xs text-slate-500">
                  {!soloMios && `${nombreDe(m.personaId) ?? 'Sin responsable'} · `}de la semana {numeroSemana(m.semana)}
                  {proyecto && ` · ${proyecto.codigo || proyecto.nombre}`}
                  {proyecto?.codigo && <span className="hidden sm:inline"> · {proyecto.nombre}</span>}
                </span>
              </span>
              <button data-foco className="btn-secondary min-h-11 shrink-0 sm:min-h-0 sm:py-1" aria-label={`Traer a esta semana: ${m.titulo}`} onClick={(e) => traer([m], e.currentTarget)}>
                Traer
              </button>
            </li>
          )
        })}
      </ul>
      {editando && <FormItemSemana item={editando} semana={editando.semana} vista={{ personaId: soloMios ? yoId : null, lunes }} onCerrar={() => setEditando(null)} />}
    </section>
  )
}
