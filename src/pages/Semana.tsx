import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import { ListaAgenda, type PasarSemana } from '../components/Agenda'
import { AyudaTipos } from '../components/AyudaTipos'
import { FormItemSemana } from '../components/formularios'
import { MatrizProyectos } from '../components/MatrizProyectos'
import { Rezagados } from '../components/Rezagados'
import { Avatar, FechaPasada } from '../components/ui'
import { agendaSemana, estaAtrasado, pendientesRezagados, type ItemAgenda } from '../lib/agenda'
import { esFecha, fmt, fmtSemana, hoy, lunesDe, numeroSemana, sumarDias } from '../lib/fechas'
import { useDbFiltrada, useStore } from '../lib/store'
import { useAvisar, verSemana } from '../components/Avisos'
import { claveVecinaDe, enfocarRespaldo } from '../lib/foco'
import type { Hito, Proyecto } from '../lib/types'
import { plural, useEsMovil, useTitulo } from '../lib/texto'

/** Cuántos hitos sin fecha se ven sin abrir la lista: crece con cada proyecto y empujaba hacia abajo lo urgente. */
const HITOS_A_LA_VISTA = 3

/**
 * Planificación semanal: junta lo que viene de los proyectos (Gantt, entregables,
 * hitos, tareas) y lo que se agrega a mano para la semana, por persona o por proyecto.
 */
export default function Semana() {
  const db = useDbFiltrada()
  const { guardar, lineaFiltro } = useStore()
  // La semana y la vista viven en la dirección de la página: recargar o compartir el enlace no las pierde.
  // Desde Inicio llegan también la persona ("Lo mío"), cuya tarjeta se resalta.
  const [params, setParams] = useSearchParams()
  const pedida = params.get('semana')
  const personaPedida = params.get('persona')
  // Una fecha que no existe (por ejemplo, 2026-13-45 en un enlace mal copiado) deja la semana actual.
  const semanaValida = !!pedida && esFecha(pedida)
  const lunes = semanaValida ? lunesDe(pedida) : lunesDe(hoy())
  const vista: 'persona' | 'proyecto' = params.get('vista') === 'matriz' ? 'proyecto' : 'persona'
  const cambiarParam = (clave: string, valor: string | null) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (valor === null) n.delete(clave)
        else n.set(clave, valor)
        return n
      },
      { replace: true },
    )
  const setLunes = (l: string) => cambiarParam('semana', l === lunesDe(hoy()) ? null : l)
  const setVista = (v: 'persona' | 'proyecto') => cambiarParam('vista', v === 'proyecto' ? 'matriz' : null)
  // Si la semana de la dirección no existe, se quita de la dirección y se avisa por qué se ve la semana actual.
  const avisar = useAvisar()
  useEffect(() => {
    if (!pedida || semanaValida) return
    cambiarParam('semana', null)
    avisar(`La fecha «${pedida}» de la dirección no existe: se muestra la semana actual.`)
  }, [pedida, semanaValida])
  // Quién eres (lo elegido en Inicio): tu tarjeta lleva la marca "Tú" y sale primera.
  const yoId = (() => {
    try {
      return localStorage.getItem('gestiondeproyectos:yo')
    } catch {
      return null
    }
  })()
  // Al llegar desde Inicio con una persona, su tarjeta se resalta unos segundos y la persona sale de la dirección
  // (si no, cada recarga volvía a desplazar y resaltar).
  const [resaltada, setResaltada] = useState(personaPedida)
  useEffect(() => {
    if (!personaPedida) return
    const el = document.getElementById(`persona-${personaPedida}`)
    el?.scrollIntoView({ block: 'nearest' })
    el?.focus({ preventScroll: true })
    setResaltada(personaPedida)
    const t = window.setTimeout(() => {
      setResaltada(null)
      cambiarParam('persona', null)
    }, 4000)
    return () => window.clearTimeout(t)
  }, [personaPedida])
  useTitulo(`Semana ${fmt(lunes, 'I')}`)
  // Al cambiar de semana o de vista, el lector de pantalla lo anuncia (la página no cambia de dirección ni de título
  // visible de forma que lo note). No se anuncia al entrar: ahí ya se lee el título.
  const [anuncio, setAnuncio] = useState('')
  // Cerrada: en el teléfono no se ve ninguno; en pantallas anchas, los primeros HITOS_A_LA_VISTA.
  const [hitosAbiertos, setHitosAbiertos] = useState(false)
  const selectorSemana = useRef<HTMLInputElement>(null)
  const anterior = useRef(`${lunes}|${vista}`)
  useEffect(() => {
    if (anterior.current === `${lunes}|${vista}`) return
    anterior.current = `${lunes}|${vista}`
    setAnuncio(`Semana ${fmt(lunes, 'I')}, ${fmtSemana(lunes)}, ${vista === 'proyecto' ? 'matriz por proyecto' : 'vista por persona'}`)
  }, [lunes, vista])
  // "Solo pendientes" también va en la dirección, junto con la semana y la vista.
  const soloPendientes = params.get('pendientes') === '1'
  const setSoloPendientes = (v: boolean) => cambiarParam('pendientes', v ? '1' : null)
  // Mirar a una sola persona (por ejemplo, tú). Va en la dirección, como lo demás; quien ya no existe no filtra nada.
  const de = db.personas.find((p) => p.id === params.get('de')) ?? null
  const deId = de?.id ?? null
  const esMovil = useEsMovil()
  const [nuevo, setNuevo] = useState<{ personaId?: string | null; proyectoId?: string | null } | null>(null)

  // Lo que se marca o desmarca en esta visita queda en su lugar (tachado si se hizo), también con "Solo pendientes",
  // hasta cambiar de semana o de filtro: si no, la fila de abajo subía justo bajo el cursor, o la marcada desaparecía.
  const [fijados, setFijados] = useState<Map<string, ItemAgenda>>(() => new Map())
  const fijar = (i: ItemAgenda) => setFijados((m) => (m.has(i.clave) ? m : new Map(m).set(i.clave, i)))
  useEffect(() => setFijados(new Map()), [lunes, soloPendientes, deId])

  const agenda = useMemo(() => {
    const todo = agendaSemana(db, lunes)
    const vivos = new Set(todo.map((i) => i.clave))
    const lista = todo.filter((i) => (!deId || i.personaId === deId) && (!soloPendientes || !i.hecho || fijados.has(i.clave)))
    // Lo atrasado de semanas anteriores sale de la agenda al marcarlo: se mantiene tachado en su lugar.
    for (const [clave, i] of fijados) if (!vivos.has(clave)) lista.push({ ...i, hecho: true, atrasado: false })
    // Orden de la agenda, pero con lo fijado en la posición que tenía antes de marcarlo.
    const ref = (i: ItemAgenda) => fijados.get(i.clave) ?? i
    const peso = (i: ItemAgenda) => (i.hecho ? 2 : i.atrasado ? 0 : 1)
    const prioridad = { alta: 0, media: 1, baja: 2 }
    return lista.sort((x, y) => {
      const a = ref(x)
      const b = ref(y)
      return peso(a) - peso(b) || (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999') || prioridad[a.prioridad ?? 'media'] - prioridad[b.prioridad ?? 'media']
    })
  }, [db, lunes, soloPendientes, fijados, deId])
  const esActual = lunes === lunesDe(hoy())
  const hechosSemana = useMemo(() => agendaSemana(db, lunes).filter((i) => i.hecho && (!deId || i.personaId === deId)).length, [db, lunes, deId])
  // Resumen del equipo con las mismas cifras que Inicio: lo atrasado y lo que queda por hacer.
  const atrasadosEquipo = agenda.filter((i) => i.atrasado && !i.hecho).length
  const porHacerEquipo = agenda.filter((i) => !i.hecho).length
  // Hitos de gestión sin fecha planificada: no caen en ninguna semana, así que se listan aparte en la semana actual
  // y en las que vienen, donde se planifica (una factura sin fecha no puede quedar invisible). En las pasadas no.
  // Mirando a una persona, los de los proyectos que lidera.
  const activos = new Set(db.proyectos.filter((p) => p.estado !== 'cerrado' && (!deId || p.jefeId === deId)).map((p) => p.id))
  const hitosSinFecha = lunes >= lunesDe(hoy()) ? db.hitos.filter((h) => !h.cumplido && !h.fechaPlan && activos.has(h.proyectoId)) : []

  // Orden de las tarjetas: tú primero y luego quien tiene más atrasado (antes, orden fijo: nada guiaba la mirada).
  // El orden se decide al llegar a la semana y no cambia mientras se está en ella: ni al marcar, ni al poner, quitar o
  // deshacer una fecha (las tarjetas saltaban bajo el cursor). Se vuelve a calcular al cambiar de semana o de línea.
  const orden = useRef<{ visita: string; puesto: Map<string, number> } | null>(null)
  const visita = `${lunes}|${lineaFiltro ?? ''}`
  if (orden.current?.visita !== visita) {
    const atrasos = new Map<string | null, number>()
    for (const i of agendaSemana(db, lunes)) if (i.atrasado) atrasos.set(i.personaId, (atrasos.get(i.personaId) ?? 0) + 1)
    const ids = db.personas.map((p) => p.id).sort((a, b) => Number(b === yoId) - Number(a === yoId) || (atrasos.get(b) ?? 0) - (atrasos.get(a) ?? 0))
    orden.current = { visita, puesto: new Map(ids.map((id, n) => [id, n])) }
  }
  // Una persona creada por otro usuario durante la visita va al final.
  const puestoDe = (id: string) => orden.current?.puesto.get(id) ?? db.personas.length
  const grupos: { id: string | null; titulo: React.ReactNode; items: ItemAgenda[] }[] = [
    ...[...db.personas].sort((a, b) => puestoDe(a.id) - puestoDe(b.id)).map((p) => ({
      id: p.id,
      titulo: (
        <span className="flex items-center gap-2">
          {/* Decorativo: el nombre ya está al lado (si no, el lector de pantalla lo decía dos veces). */}
          <Avatar persona={p} size="md" decorativo />
          <span>
            {p.nombre}
            {p.id === yoId && <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 align-middle text-[11px] font-medium text-slate-700">Tú</span>}
            <span className="block text-xs font-normal text-slate-500">{p.rol}</span>
          </span>
        </span>
      ),
      items: agenda.filter((i) => i.personaId === p.id),
    })),
    { id: null, titulo: <span className="text-slate-500">Sin responsable</span>, items: agenda.filter((i) => !i.personaId) },
  ]
  // Lo que no se alcanzó pasa a la semana siguiente con un clic. Solo los pendientes agregados a mano: la fecha de una
  // tarea, entregable, hito o actividad es un compromiso del proyecto y se cambia en su ficha (decisión del 11-12-2026).
  const pendientesManuales = (items: ItemAgenda[]) => items.filter((i) => i.tipo === 'manual' && !i.hecho)
  const pasarPendientes = (personaId: string | null, items: ItemAgenda[]) => {
    const destino = sumarDias(lunes, 7)
    const antes = pendientesManuales(items)
      .map((i) => db.itemsSemana.find((m) => m.id === i.refId))
      .filter((m): m is NonNullable<typeof m> => !!m)
    if (antes.length === 0) return
    antes.forEach((m) => guardar('itemsSemana', { ...m, semana: destino }))
    const quien = db.personas.find((p) => p.id === personaId)?.nombre.split(' ')[0]
    avisar(
      `${plural(antes.length, 'pendiente')}${quien ? ` de ${quien}` : ' sin responsable'} ${antes.length === 1 ? 'pasó' : 'pasaron'} a la semana ${fmt(destino, 'I')}`,
      () => antes.forEach((m) => guardar('itemsSemana', m)),
      verSemana(destino, 'm' + antes[0].id),
      {
        deshecho: `Deshecho: ${plural(antes.length, 'pendiente')}${quien ? ` de ${quien}` : ' sin responsable'} ${antes.length === 1 ? 'vuelve' : 'vuelven'} a la semana ${fmt(lunes, 'I')}`,
        clave: 'm' + antes[0].id,
      },
    )
    // El botón desaparece: el foco pasa a "+ Agregar pendiente" de la misma tarjeta.
    window.setTimeout(() => document.querySelector<HTMLElement>(`#persona-${personaId} [data-agregar]`)?.focus(), 50)
  }
  const pasarUno: PasarSemana = {
    semana: fmt(sumarDias(lunes, 7), 'I'),
    alPasar: (i, origen) => {
      const m = db.itemsSemana.find((x) => x.id === i.refId)
      if (!m) return
      const destino = sumarDias(lunes, 7)
      // El foco pasa a la fila de al lado o, si era la única, a "+ Agregar pendiente" de su tarjeta o fila.
      const fila = origen.closest('[data-clave]')
      const hermana = (fila?.nextElementSibling ?? fila?.previousElementSibling)?.closest('[data-clave]')
      const vecina = hermana ? claveVecinaDe(origen) : null
      const agregar = origen.closest('section, tr')?.querySelector<HTMLElement>('[data-agregar]') ?? null
      guardar('itemsSemana', { ...m, semana: destino })
      avisar(`${m.titulo} pasó a la semana ${fmt(destino, 'I')}`, () => guardar('itemsSemana', m), verSemana(destino, i.clave), {
        deshecho: `Deshecho: ${m.titulo} vuelve a la semana ${fmt(lunes, 'I')}`,
        clave: i.clave,
      })
      window.setTimeout(() => enfocarRespaldo(vecina ? null : agregar, vecina), 50)
    },
  }
  // Con una línea de negocio elegida, "sin nada asignado" sería falso para quien tiene trabajo en otra: se nombra la línea.
  const linea = db.lineas.find((l) => l.id === lineaFiltro)
  const enLinea = linea ? ` en «${linea.nombre}»` : ''
  const conTarjeta = (g: (typeof grupos)[number]) => deId ? g.id === deId : g.items.length > 0 || (g.id !== null && (g.id === yoId || g.id === personaPedida))
  const sinNada = deId ? [] : grupos.filter((g) => g.id !== null && !conTarjeta(g)).map((g) => db.personas.find((p) => p.id === g.id)!)

  return (
    <div className="space-y-4">
      <p className="sr-only" aria-live="polite">
        {anuncio}
      </p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* Las fechas van junto al título y no con las cifras: al marcar algo aparecía "· 1 hecho oculto", la línea ya no
            cabía al lado de los controles y toda la lista bajaba 46 px, justo bajo el cursor. */}
        <div className="sm:min-w-80">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h1 className="text-2xl font-bold">Semana {fmt(lunes, 'I')}</h1>
            <div className="flex items-baseline gap-x-1">
              <span className="text-sm text-slate-500">{fmtSemana(lunes)}</span>
              <AyudaTipos />
            </div>
          </div>
          <p className="text-sm text-slate-500">
            {porHacerEquipo} por hacer
            {atrasadosEquipo > 0 && <span className="font-medium text-red-700"> · {plural(atrasadosEquipo, 'atrasado')}</span>}
            {/* Lo hecho también se cuenta, y si "Solo lo que falta" lo oculta, se dice: así la cifra no cambia sin explicación. */}
            {hechosSemana > 0 && ` · ${plural(hechosSemana, 'hecho')}${soloPendientes ? (hechosSemana === 1 ? ' oculto' : ' ocultos') : ''}`}
          </p>
          <p className="text-xs text-slate-500">
            {esActual ? (
              'Semana actual: incluye lo atrasado de semanas anteriores.'
            ) : (
              <>
                Lo atrasado se ve en la{' '}
                <button onClick={() => setLunes(lunesDe(hoy()))} className="text-indigo-600 hover:underline">
                  semana actual
                </button>
                .
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* La navegación de semanas va junta, como una sola unidad. "Esta semana" no se deshabilita (el foco se perdía):
              solo se marca como no disponible. */}
          <div role="group" aria-label="Cambiar de semana" className="relative inline-flex overflow-hidden rounded-md border border-slate-300 bg-white text-sm">
            <button className="px-3 py-2.5 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:outline-none focus-visible:ring-inset sm:py-1.5" onClick={() => setLunes(sumarDias(lunes, -7))} aria-label="Semana anterior" title="Semana anterior">
              ←
            </button>
            <button
              className={`border-x border-slate-300 px-3 py-2.5 focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:outline-none focus-visible:ring-inset sm:py-1.5 ${esActual ? 'cursor-default bg-slate-100 font-medium text-slate-700' : 'hover:bg-slate-100'}`}
              onClick={() => !esActual && setLunes(lunesDe(hoy()))}
              aria-disabled={esActual}
              // Se ve como lo elegido (antes en gris claro, parecía roto).
              title={esActual ? 'Estás mirando la semana actual' : 'Volver a la semana actual'}
            >
              {/* En el teléfono, "Actual" deja semanas y vista en una sola fila (con el botón del calendario no cabían). */}
              <span className="sm:hidden">Actual</span>
              <span className="hidden sm:inline">Esta semana</span>
            </button>
            <button className="px-3 py-2.5 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:outline-none focus-visible:ring-inset sm:py-1.5" onClick={() => setLunes(sumarDias(lunes, 7))} aria-label="Semana siguiente" title="Semana siguiente">
              →
            </button>
            {/* Ir a cualquier semana eligiendo un día: con ← y → llegar al mes siguiente costaba 4 a 6 clics. */}
            <button
              className="relative border-l border-slate-300 px-2.5 py-2.5 text-slate-600 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:outline-none focus-visible:ring-inset sm:py-1.5"
              onClick={() => {
                const el = selectorSemana.current
                if (!el) return
                try {
                  el.showPicker()
                } catch {
                  el.focus()
                }
              }}
              aria-label="Elegir semana"
              title="Elegir semana"
            >
              <Calendar size={16} aria-hidden />
            </button>
            <input
              ref={selectorSemana}
              type="date"
              tabIndex={-1}
              aria-hidden
              // Invisible, abajo a la derecha del grupo: el calendario del navegador se abre junto al botón.
              className="sr-only right-0 bottom-0"
              value={lunes}
              onChange={(e) => esFecha(e.target.value) && setLunes(lunesDe(e.target.value))}
            />
          </div>
          <div role="group" aria-label="Vista" className="inline-flex overflow-hidden rounded-md border border-slate-300 bg-white text-sm">
            {(['persona', 'proyecto'] as const).map((v) => (
              <button key={v} onClick={() => setVista(v)} aria-pressed={vista === v} className={`px-3 py-2.5 focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:outline-none focus-visible:ring-inset sm:py-1.5 ${vista === v ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100'}`}>
                {/* En el teléfono, el nombre corto deja semanas y vista en una sola fila. */}
                <span className="sm:hidden">{v === 'persona' ? 'Persona' : 'Matriz'}</span>
                <span className="hidden sm:inline">{v === 'persona' ? 'Por persona' : 'Por proyecto'}</span>
              </button>
            ))}
          </div>
          {/* Con 10 a 15 personas, llegar a lo propio era desplazarse. Primero tú, si ya dijiste quién eres en Inicio. */}
          <select
            className="input w-28 py-2.5 sm:w-36 sm:py-1.5"
            aria-label="De quién"
            value={deId ?? ''}
            onChange={(e) => {
              cambiarParam('de', e.target.value || null)
              const p = db.personas.find((x) => x.id === e.target.value)
              setAnuncio(p ? `Solo lo de ${p.nombre}` : 'Todo el equipo')
            }}
          >
            <option value="">{esMovil ? 'Todos' : 'Todo el equipo'}</option>
            {[...db.personas]
              .sort((a, b) => Number(b.id === yoId) - Number(a.id === yoId) || a.nombre.localeCompare(b.nombre))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id === yoId ? `Lo mío (${p.nombre})` : p.nombre}
                </option>
              ))}
          </select>
          <label className="flex cursor-pointer items-center gap-1.5 py-2.5 text-sm text-slate-600 sm:py-0">
            <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={soloPendientes} onChange={(e) => setSoloPendientes(e.target.checked)} />
            Solo lo que falta
          </label>
          {/* Propone a quien eres como responsable (si no, el camino más visible creaba trabajo sin dueño). */}
          {/* 44 px de alto en el teléfono. */}
          <button className="btn-primary py-2.5 sm:py-1.5" aria-label="Agregar pendiente" title="Agregar pendiente" onClick={() => setNuevo({ personaId: deId ? deId : yoId && db.personas.some((p) => p.id === yoId) ? yoId : null })}>
            {/* Corto, para que la cabecera quepa en una fila a 1440 px, y los filtros en otra en el teléfono. */}
            + Agregar
          </button>
        </div>
      </div>

      {esActual && <Rezagados pendientes={pendientesRezagados(db).filter((m) => !deId || m.personaId === deId)} yoId={yoId} />}

      {hitosSinFecha.length > 0 && (
        <section className="card p-4" aria-labelledby="hitos-sin-fecha">
          <div className="flex items-center justify-between gap-2">
            <h2 id="hitos-sin-fecha" className="text-sm font-semibold">
              Hitos de gestión sin fecha<span className="hidden sm:inline"> planificada</span>{' '}
              <span className="font-normal text-slate-500">{hitosSinFecha.length}</span>
            </h2>
            {/* En el teléfono el bloque queda en una línea, para que las tarjetas de cada persona no queden abajo. */}
            <button
              className={`-my-3 min-h-11 shrink-0 rounded px-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 sm:my-0 sm:min-h-7 ${hitosSinFecha.length > HITOS_A_LA_VISTA ? '' : 'sm:hidden'}`}
              aria-expanded={hitosAbiertos}
              aria-controls="lista-hitos-sin-fecha"
              onClick={() => setHitosAbiertos((x) => !x)}
            >
              <span className="sm:hidden">{hitosAbiertos ? 'Ocultar' : hitosSinFecha.length === 1 ? 'Ponerle fecha' : 'Ponerles fecha'}</span>
              <span className="hidden sm:inline">{hitosAbiertos ? 'Ver menos' : `Ver los ${hitosSinFecha.length}`}</span>
            </button>
          </div>
          <div id="lista-hitos-sin-fecha" className={hitosAbiertos ? '' : 'hidden sm:block'}>
          <p className="text-xs text-slate-500">No aparecen en ninguna semana hasta que tengan fecha. Pónsela aquí mismo.</p>
          <ul className="mt-2 divide-y divide-slate-100">
            {hitosSinFecha.slice(0, hitosAbiertos ? undefined : HITOS_A_LA_VISTA).map((h) => (
              <FechaHito key={h.id} hito={h} proyecto={db.proyectos.find((x) => x.id === h.proyectoId)} vista={vista} lunes={lunes} />
            ))}
          </ul>
          </div>
        </section>
      )}

      {vista === 'proyecto' && (
        <MatrizProyectos
          // Mirando a una persona, solo los proyectos donde participa o tiene algo esta semana.
          proyectos={db.proyectos.filter((p) => p.estado !== 'cerrado' && (!deId || p.jefeId === deId || p.consultoresIds.includes(deId) || agenda.some((i) => i.proyectoId === p.id)))}
          pasar={pasarUno}
          items={agenda}
          columna={esActual ? 'Qué toca esta semana y lo atrasado' : `Qué toca en la semana ${fmt(lunes, 'I')}`}
          // Desde la fila de un proyecto se propone a su jefe como responsable (si no, quedaba sin responsable).
          onAgregar={(proyectoId) => setNuevo({ proyectoId, personaId: db.proyectos.find((p) => p.id === proyectoId)?.jefeId ?? null })}
          onAlternar={fijar}
        />
      )}

      {vista === 'persona' && (
      <>
      {/* Cada tarjeta mide lo que tiene (antes se estiraba a la más alta de su fila y quedaba blanco abajo). */}
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {grupos
          .filter(conTarjeta)
          .map((g) => {
            const pendientes = g.items.filter((i) => !i.hecho).length
            const atrasados = g.items.filter((i) => i.atrasado).length
            return (
              <section
                key={g.id ?? 'ninguno'}
                id={g.id ? `persona-${g.id}` : undefined}
                tabIndex={g.id === personaPedida ? -1 : undefined}
                className={`card flex flex-col p-4 outline-none transition-shadow duration-700 ${g.id && g.id === resaltada ? 'ring-2 ring-indigo-500' : ''}`}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h2 className="font-semibold">{g.titulo}</h2>
                  <div className="text-right text-xs text-slate-500">
                    {/* "por hacer" y no "pendientes": cuenta todo lo no hecho, no solo los pendientes agregados a mano. */}
                    {g.items.length > 0 && `${pendientes} por hacer`}
                    {atrasados > 0 && <div className="font-medium text-red-600">{plural(atrasados, 'atrasado')}</div>}
                  </div>
                </div>
                <div className="flex-1">
                  {/* Sin la insignia "Atrasado": ya lo dicen la fecha en rojo ("hace 2 días") y la cifra de la tarjeta. */}
                  <ListaAgenda items={g.items} mostrarPersona={false} mostrarAtraso={false} vacio={`Nada asignado${enLinea}${esActual ? ' esta semana' : `${linea ? ',' : ''} en la semana ${fmt(lunes, 'I')}`}.`} onAlternar={fijar} pasar={pasarUno} />
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
                  <button
                    data-agregar
                    className="rounded px-1.5 py-2.5 text-xs text-indigo-600 hover:bg-indigo-50 sm:py-1"
                    onClick={() => setNuevo({ personaId: g.id })}
                  >
                    + Agregar pendiente{g.id ? ` para ${String(db.personas.find((p) => p.id === g.id)?.nombre.split(' ')[0] ?? '')}` : ''}
                  </button>
                  {/* Con uno solo basta el botón de su fila. */}
                  {pendientesManuales(g.items).length > 1 && (
                    <button
                      // Con borde: como texto gris no parecía un botón.
                      className="btn-secondary min-h-11 px-2 text-xs sm:min-h-0 sm:py-1"
                      onClick={() => pasarPendientes(g.id, g.items)}
                    >
                      Pasar {plural(pendientesManuales(g.items).length, 'pendiente')} a la semana {fmt(sumarDias(lunes, 7), 'I')} →
                    </button>
                  )}
                </div>
              </section>
            )
          })}
      </div>
      {sinNada.length > 0 && (
        // Quien no tiene nada esta semana va en una línea al final: una tarjeta vacía ocupaba unos 330 px.
        // Tu tarjeta y la de la persona que llega desde Inicio se muestran siempre.
        <section aria-labelledby="sin-nada" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
          <h2 id="sin-nada" className="text-sm font-medium text-slate-700">
            {/* Con "Solo lo que falta", quien ya terminó todo también cae aquí: no es que no tenga nada asignado. */}
            {soloPendientes ? 'Sin nada por hacer' : 'Sin nada asignado'}
            {enLinea}
            {esActual ? ' esta semana:' : `${linea ? ',' : ''} en la semana ${fmt(lunes, 'I')}:`}
          </h2>
          {sinNada.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1.5">
              <Avatar persona={p} decorativo />
              {p.nombre}
              <button
                className="rounded px-1.5 py-2.5 text-xs text-indigo-600 hover:bg-indigo-50 sm:py-0.5"
                aria-label={`Agregar pendiente para ${p.nombre}`}
                onClick={() => setNuevo({ personaId: p.id })}
              >
                + Agregar
              </button>
            </span>
          ))}
        </section>
      )}
      </>
      )}

      {/* Con la semana que se mira: si se guarda en otra, el aviso lo dice. */}
      {nuevo && (
        <FormItemSemana
          semana={lunes}
          personaId={nuevo.personaId ?? null}
          proyectoId={nuevo.proyectoId ?? null}
          vista={{ personaId: deId, lunes, filtro: de ? { nombre: de.nombre.split(' ')[0], quitar: () => cambiarParam('de', null) } : undefined }}
          onCerrar={() => setNuevo(null)}
        />
      )}
    </div>
  )
}

/**
 * Un hito de gestión sin fecha planificada, con su fecha para ponerla sin salir de Semana (con aviso y Deshacer).
 * Al ponerla, la fila desaparece de esta lista: el aviso dice adónde fue el hito (la tarjeta del jefe, "Sin
 * responsable" u otra semana) y el foco pasa al siguiente hito sin fecha, o al hito en su nuevo lugar si era el último.
 */
function FechaHito({ hito, proyecto, vista, lunes }: { hito: Hito; proyecto?: Proyecto; vista: 'persona' | 'proyecto'; lunes: string }) {
  const { db, guardar } = useStore()
  const avisar = useAvisar()
  const [fecha, setFecha] = useState('')
  const fila = useRef<HTMLLIElement>(null)
  const codigo = proyecto?.codigo || proyecto?.nombre || 'sin proyecto'
  const nombre = `${hito.nombre} (${codigo})`
  const fijar = () => {
    if (!fecha) return
    // Una fecha fuera de la semana que se está mirando saca el hito de la pantalla.
    let donde: string
    // Con una fecha que ya pasó no queda en la semana de esa fecha: se ve como atraso en la actual.
    const atraso = estaAtrasado(fecha, false)
    const destino = lunesDe(atraso ? hoy() : fecha)
    if (destino !== lunes) donde = atraso ? 'cuenta como atraso y se ve en la semana actual' : `está en la semana ${numeroSemana(fecha)}`
    else if (vista === 'proyecto') donde = `pasó a la fila de ${codigo}`
    else {
      const jefe = db.personas.find((p) => p.id === proyecto?.jefeId)
      donde = jefe ? `pasó a la tarjeta de ${jefe.nombre.split(' ')[0]}` : 'pasó a Sin responsable (el proyecto no tiene jefe)'
    }
    if (atraso && destino === lunes) donde += ', como atraso'
    // El siguiente hito sin fecha (o el anterior, si era el último de la lista), antes de que esta fila desaparezca.
    const vecina = (fila.current?.nextElementSibling ?? fila.current?.previousElementSibling) as HTMLElement | null
    const claveVecina = vecina?.dataset.clave
    guardar('hitos', { ...hito, fechaPlan: fecha })
    avisar(`Fecha puesta a ${nombre}: ${fmt(fecha, 'EEE d MMM')} · ${donde}`, () => guardar('hitos', hito), destino !== lunes ? verSemana(destino, 'h' + hito.id) : undefined, {
      deshecho: `Deshecho: ${nombre} vuelve a «Hitos de gestión sin fecha»`,
    })
    window.setTimeout(() => {
      const movido = document.querySelector<HTMLElement>(`[data-clave="h${hito.id}"]`)
      if (movido) {
        movido.classList.add('recien-agregado')
        window.setTimeout(() => movido.classList.remove('recien-agregado'), 2000)
      }
      const siguiente = claveVecina ? document.querySelector<HTMLElement>(`[data-clave="${claveVecina}"] input[type=date]`) : null
      if (siguiente) return siguiente.focus()
      if (movido) {
        movido.scrollIntoView({ block: 'nearest' })
        return enfocarRespaldo(null, `h${hito.id}`)
      }
      enfocarRespaldo(null, null)
    }, 50)
  }
  return (
    <li ref={fila} data-clave={`hito-sin-fecha-${hito.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 text-sm">
      <span className="w-full min-w-0 sm:w-auto sm:flex-1">
        {hito.nombre}{' '}
        <Link to={`/proyectos/${hito.proyectoId}?tab=hitos`} className="py-2 text-xs text-slate-500 hover:text-indigo-600 hover:underline sm:py-0">
          · {proyecto?.codigo || proyecto?.nombre}
          {proyecto?.codigo && <span className="hidden sm:inline"> · {proyecto.nombre}</span>}
        </Link>
      </span>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          fijar()
        }}
      >
        {/* 44 px de alto en el teléfono, para tocarlos sin errar. */}
        <input type="date" data-foco className="input w-auto py-2.5 sm:py-1" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-label={`Fecha planificada de ${nombre}`} aria-describedby={`fecha-${hito.id}`} />
        {/* La fecha escrita antes de confirmar: el formato del navegador puede confundir día y mes. */}
        {fecha && esFecha(fecha) && (
          <span id={`fecha-${hito.id}`} className="order-last w-full text-xs text-slate-500 sm:order-none sm:w-auto">
            {fmt(fecha, 'EEE d MMM yyyy')}
            {estaAtrasado(fecha, false) && <FechaPasada />}
          </span>
        )}
        <button type="submit" className="btn-secondary py-2.5 sm:py-1" disabled={!fecha}>
          Poner fecha
        </button>
      </form>
    </li>
  )
}
