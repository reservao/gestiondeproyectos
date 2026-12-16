import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ListaAgenda } from '../components/Agenda'
import { FormItemSemana } from '../components/formularios'
import { Rezagados } from '../components/Rezagados'
import { Avatar, BarraProgreso, Badge, BadgeLinea, Vacio } from '../components/ui'
import { agendaSemana, pendientesRezagados, resumenProyecto, type ItemAgenda } from '../lib/agenda'
import { enRango, finDeSemana, fmt, fmtSemana, hoy, lunesDe, relativo, sumarDias } from '../lib/fechas'
import { plural, useTitulo } from '../lib/texto'
import { useDbFiltrada, useLookups, useStore } from '../lib/store'
import { ESTADOS_PROYECTO } from '../lib/types'

const SALUD = { verde: 'bg-emerald-500', amarillo: 'bg-amber-400', rojo: 'bg-red-500' }
const TEXTO_SALUD = { verde: 'Al día', amarillo: '1 o 2 atrasos', rojo: '3 o más atrasos' }

export default function Inicio() {
  useTitulo('Inicio')
  const db = useDbFiltrada()
  const { persona } = useLookups()
  const [semana, setSemana] = useState<'actual' | 'proxima'>('actual')
  const lunes = semana === 'actual' ? lunesDe(hoy()) : sumarDias(lunesDe(hoy()), 7)
  const domingo = finDeSemana(lunes)
  const enSemana = semana === 'actual' ? 'esta semana' : 'la próxima semana'

  // "Lo mío": quién usa este navegador se pregunta una vez y se recuerda aquí.
  const [yoId, setYoId] = useRecordado(CLAVE_YO)
  const [vistaGuardada, setVista] = useRecordado(CLAVE_VISTA)
  const yo = persona(yoId)
  const vista: 'mio' | 'equipo' = vistaGuardada === 'equipo' ? 'equipo' : 'mio'
  const preguntar = vista === 'mio' && !yo
  const [cambiando, setCambiando] = useState(false)
  // Al cerrar "¿Quién eres?" el foco vuelve a "No soy yo" (o a la frase de estado la primera vez), en vez de perderse.
  const noSoyYo = useRef<HTMLButtonElement>(null)
  const frase = useRef<HTMLParagraphElement>(null)
  const preguntando = preguntar || cambiando
  const estabaPreguntando = useRef(preguntando)
  useEffect(() => {
    if (estabaPreguntando.current && !preguntando) (noSoyYo.current ?? frase.current)?.focus()
    estabaPreguntando.current = preguntando
  }, [preguntando])
  const [agregando, setAgregando] = useState(false)
  // Lo que se marca o desmarca en esta visita queda en su lugar (tachado si se hizo) hasta salir de la pantalla
  // o cambiar de vista, en vez de saltar a otro grupo o desaparecer.
  const [fijados, setFijados] = useState<Map<string, { grupo: string; item: ItemAgenda }>>(() => new Map())
  const fijar = (grupo: string, i: ItemAgenda) => setFijados((m) => (m.has(i.clave) ? m : new Map(m).set(i.clave, { grupo, item: i })))
  const soltarFijados = () => setFijados(new Map())
  const esMio = (i: ItemAgenda) => vista === 'equipo' || (!!yo && i.personaId === yo.id)

  // Lo atrasado se calcula siempre a hoy (con la agenda de la semana actual, igual que en Semana).
  const atrasados = useMemo(() => agendaSemana(db, lunesDe(hoy())).filter((i) => i.atrasado), [db])
  // De la semana elegida: lo que vence en ella (una actividad de la Gantt, cuando termina), lo atrasado que se resolvió
  // en ella y lo agregado a mano.
  const deLaSemana = useMemo(
    () => agendaSemana(db, lunes).filter((i) => !i.atrasado && (i.tipo !== 'actividad' || enRango(i.fecha, lunes, domingo) || (i.hecho && !!i.fecha && i.fecha < lunes))),
    [db, lunes, domingo],
  )

  // Actividades de la Gantt que siguen abiertas en la semana y terminan después: el trabajo en curso.
  const enCurso = useMemo(
    () => agendaSemana(db, lunes).filter((i) => i.tipo === 'actividad' && !i.hecho && !i.atrasado && !!i.fecha && i.fecha > domingo),
    [db, lunes, domingo],
  )
  // Pendientes sin hacer de semanas anteriores: solo mirando esta semana, que es adonde se traen.
  const rezagados = useMemo(() => pendientesRezagados(db), [db]).filter((m) => semana === 'actual' && (vista === 'equipo' || (!!yo && m.personaId === yo.id)))
  const mios = { atrasados: atrasados.filter(esMio), semana: deLaSemana.filter(esMio), enCurso: enCurso.filter(esMio) }
  const h = hoy()
  const grupos: { id: string; titulo: string; items: ItemAgenda[]; alerta?: boolean }[] = [
    { id: 'grupo-atrasado', titulo: 'Atrasado', items: mios.atrasados, alerta: true },
    ...(semana === 'actual'
      ? [
          { id: 'grupo-hoy', titulo: `Hoy · ${fmt(h, 'EEEE d MMM')}`, items: mios.semana.filter((i) => !i.hecho && i.fecha === h) },
          { id: 'grupo-semana', titulo: 'Resto de la semana', items: mios.semana.filter((i) => !i.hecho && !!i.fecha && i.fecha > h) },
        ]
      : [{ id: 'grupo-semana', titulo: 'Vence la próxima semana', items: mios.semana.filter((i) => !i.hecho && !!i.fecha) }]),
    { id: 'grupo-en-curso', titulo: semana === 'actual' ? 'En curso esta semana' : 'En curso la próxima semana', items: mios.enCurso },
    { id: 'grupo-sin-fecha', titulo: 'Pendientes sin día fijo', items: mios.semana.filter((i) => !i.hecho && !i.fecha) },
    // Todo lo ya hecho de la semana elegida va junto al final (lo que se marca en esta visita queda en su lugar).
    { id: 'grupo-hecho', titulo: semana === 'actual' ? 'Hecho esta semana' : 'Hecho por adelantado', items: mios.semana.filter((i) => i.hecho) },
  ]
  if (fijados.size) {
    const vivos = new Map([...mios.atrasados, ...mios.semana, ...mios.enCurso].map((i) => [i.clave, i]))
    for (const g of grupos) g.items = g.items.filter((i) => !fijados.has(i.clave) || !grupos.some((x) => x.id === fijados.get(i.clave)!.grupo))
    for (const [clave, { grupo, item }] of fijados) {
      const destino = grupos.find((g) => g.id === grupo)
      // Si ya no está en la agenda es porque se marcó como hecho (lo atrasado de semanas anteriores sale de la lista).
      if (destino) destino.items.push(vivos.get(clave) ?? { ...item, hecho: true, atrasado: false })
    }
  }
  for (const g of grupos) g.items = ordenar(g.items, fijados)

  const activos = db.proyectos.filter((p) => p.estado !== 'cerrado')
  const resumenes = activos.map((p) => ({ p, r: resumenProyecto(db, p.id) }))
  const irA = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const conItems = grupos.filter((g) => g.items.length > 0)
  const pintarGrupo = (g: (typeof grupos)[number]) => (
    <div key={g.id} id={g.id} className="scroll-mt-4 pt-3 pb-1">
      {/* Rojo solo mientras quede algo atrasado: si ya se marcó todo, el título pasa a gris. */}
      <h3 className={`text-xs font-semibold first-letter:uppercase ${g.alerta && g.items.some((i) => !i.hecho) ? 'text-red-700' : 'text-slate-600'}`}>
        {g.titulo}
        {/* Cuando se marca lo último atrasado, el grupo lo dice en vez de quedar en un seco "0". */}
        {g.alerta && semana === 'actual' && g.items.every((i) => i.hecho) ? <span className="font-normal text-emerald-700"> · resuelto, {vista === 'mio' ? 'estás al día' : 'el equipo está al día'}</span> : ' '}
        {/* El conteo es de lo pendiente, igual que la frase de estado (lo recién marcado no cuenta). */}
        {!(g.alerta && semana === 'actual' && g.items.every((i) => i.hecho)) && (
          <span className="font-normal text-slate-500">{g.id === 'grupo-hecho' ? g.items.length : g.items.filter((i) => !i.hecho).length}</span>
        )}
      </h3>
      {g.alerta && semana === 'proxima' ? (
        // Mirando la próxima semana, lo atrasado se resume: el detalle está en "Esta semana".
        <p className="py-1.5 text-sm text-slate-600">
          <button onClick={() => setSemana('actual')} className="text-indigo-600 hover:underline">
            Ver lo atrasado en esta semana
          </button>
        </p>
      ) : (
        <ListaAgenda items={g.items} mostrarPersona={vista === 'equipo'} mostrarAtraso={!g.alerta} onAlternar={(i) => fijar(g.id, i)} />
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Inicio</h1>
          <p className="text-sm text-slate-500">
            Semana {fmt(lunes, 'I')} · {fmtSemana(lunes)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmentado
            etiqueta="De quién"
            valor={vista}
            opciones={[
              ['mio', 'Lo mío'],
              ['equipo', 'Todo el equipo'],
            ]}
            onCambio={(v) => {
              setVista(v)
              soltarFijados()
              // Con "¿Quién eres?" abierto, "Todo el equipo" lo cierra (antes estaba desactivado y había un enlace aparte).
              if (v === 'equipo') setCambiando(false)
            }}
          />
          <Segmentado
            etiqueta="Semana"
            valor={semana}
            opciones={[
              ['actual', 'Esta semana'],
              ['proxima', 'Próxima semana'],
            ]}
            onCambio={(v) => {
              setSemana(v)
              soltarFijados()
            }}
          />
        </div>
      </div>

      {preguntar || cambiando ? (
        <QuienEres
          actual={yo?.id}
          onElegir={(id) => {
            setYoId(id)
            setVista('mio')
            soltarFijados()
            setCambiando(false)
          }}
          onCancelar={cambiando && yo ? () => setCambiando(false) : undefined}
        />
      ) : (
        <section className="card p-4" aria-labelledby="titulo-semana">
          {/* Título para lectores de pantalla: los grupos (h3) quedan bajo él y no al nivel de "Proyectos en curso". */}
          <h2 id="titulo-semana" className="sr-only">
            {vista === 'mio' ? 'Tu semana' : 'La semana del equipo'}
          </h2>
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 border-b border-slate-100 pb-3">
            {/* Quién eres va bajo la frase: es lo que explica por qué ves lo que ves. */}
            <div className="min-w-0">
              <p id="estado-semana" ref={frase} tabIndex={-1} className="max-w-[62ch] text-base leading-snug text-slate-700 outline-none sm:text-lg">
                <Estado
                  sujeto={vista === 'mio' ? 'tu' : 'equipo'}
                  atrasados={mios.atrasados.filter((i) => !i.hecho)}
                  semana={mios.semana.filter((i) => !i.hecho && !!i.fecha && i.fecha >= h)}
                  enCurso={mios.enCurso.length}
                  sinFecha={mios.semana.filter((i) => !i.hecho && !i.fecha).length}
                  enSemana={enSemana}
                  onAtrasados={() => irA('grupo-atrasado')}
                />
              </p>
              {vista === 'mio' && yo && (
                <p className="mt-1 text-xs text-slate-500">
                  Lo de {yo.nombre} ·{' '}
                  {/* En el teléfono, el área de toque crece a 40 px de alto sin mover nada. */}
                  <button ref={noSoyYo} onClick={() => setCambiando(true)} className="-my-3 py-3 text-indigo-600 hover:underline sm:my-0 sm:py-0">
                    No soy yo
                  </button>
                </p>
              )}
            </div>
            {/* Lleva a la semana que se está mirando y, en "Lo mío", a la tarjeta de la persona. */}
            <Link
              to={`/semana?${new URLSearchParams({ ...(semana === 'proxima' ? { semana: lunes } : {}), ...(vista === 'mio' && yo ? { persona: yo.id } : {}) })}`}
              className="-my-2 inline-block py-3 text-xs text-indigo-600 hover:underline sm:my-0 sm:py-0"
            >
              Planificar la semana →
            </Link>
          </div>

          {conItems.length === 0 && rezagados.length === 0 ? (
            <Vacio>
              {vista === 'mio' ? `No tienes nada atrasado ni nada que venza ${enSemana}.` : `Nada atrasado y nada vence ${enSemana}.`}{' '}
              {semana === 'actual' && (
                <button onClick={() => setSemana('proxima')} className="text-indigo-600 hover:underline">
                  Mirar la próxima semana
                </button>
              )}
            </Vacio>
          ) : (
            // Ancho acotado: así el avatar queda cerca del título en pantallas anchas.
            <div className="max-w-3xl divide-y divide-slate-100">
              {conItems.filter((g) => g.alerta).map(pintarGrupo)}
              {/* Después de lo atrasado, que tiene fecha y es más urgente. */}
              <Rezagados pendientes={rezagados} yoId={yo?.id ?? null} enInicio={{ vista }} />
              {conItems.filter((g) => !g.alerta).map(pintarGrupo)}
            </div>
          )}
          {/* Agregar sin salir de Inicio: el mismo formulario de Semana, con la semana elegida y (en "Lo mío") la persona ya puestas. */}
          <div className="mt-1 max-w-3xl border-t border-slate-100 pt-2">
            <button onClick={() => setAgregando(true)} className="rounded px-1.5 py-1 text-sm text-indigo-600 hover:bg-indigo-50">
              + Agregar pendiente para {enSemana}
            </button>
          </div>
          {/* El responsable propuesto es quien eres, también en "Todo el equipo" (si no, nacía sin responsable y no se veía en el "Lo mío" de nadie). */}
          {agregando && (
            <FormItemSemana
              semana={lunes}
              personaId={yo?.id ?? null}
              vista={{ personaId: vista === 'mio' ? (yo?.id ?? null) : null, lunes }}
              onCerrar={() => setAgregando(false)}
            />
          )}
        </section>
      )}

      <Panel
        id="panel-proyectos"
        titulo="Proyectos en curso"
        link={{ to: '/proyectos', texto: 'Ver todos →' }}
        acciones={
          <ul className="order-last flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal text-slate-500 sm:order-none sm:mr-auto sm:ml-2 sm:w-auto" aria-label="Estado del proyecto">
            {(['verde', 'amarillo', 'rojo'] as const).map((k) => (
              <li key={k} className="flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${SALUD[k]}`} aria-hidden /> {TEXTO_SALUD[k]}
              </li>
            ))}
          </ul>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-medium">Proyecto</th>
                <th className="px-3 font-medium">Jefe</th>
                <th className="px-3 font-medium">Avance Gantt</th>
                <th className="px-3 font-medium">Hitos</th>
                <th className="px-3 font-medium">Tareas</th>
                <th className="px-3 font-medium">Próximo hito</th>
                <th className="px-3 font-medium">Próximo entregable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {resumenes.map(({ p, r }) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="py-2 pr-3">
                    <Link to={`/proyectos/${p.id}`} className="flex items-center gap-2 font-medium hover:text-indigo-600">
                      <span
                        role="img"
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${SALUD[r.salud]}`}
                        title={r.alertas ? r.detalleAtrasos.join(', ') : TEXTO_SALUD.verde}
                        aria-label={r.alertas ? `Atrasos: ${r.detalleAtrasos.join(', ')}` : TEXTO_SALUD.verde}
                      />
                      <span>
                        {p.codigo && <span className="text-slate-500">{p.codigo} · </span>}
                        {p.nombre}
                      </span>
                    </Link>
                    <div className="pl-4.5 text-xs text-slate-500">
                      {p.cliente} · {ESTADOS_PROYECTO[p.estado]} <BadgeLinea lineaId={p.lineaId} />
                    </div>
                  </td>
                  <td className="px-3">
                    <Avatar persona={persona(p.jefeId)} />
                  </td>
                  <td className="px-3 whitespace-nowrap">
                    {r.avanceGantt === null ? (
                      <span className="text-xs text-slate-500">Sin Gantt</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="w-20">
                          <BarraProgreso valor={r.avanceGantt} />
                        </div>
                        <span className="text-xs">{r.avanceGantt}%</span>
                        {r.actividadesAtrasadas.length > 0 && <Badge color="red">{plural(r.actividadesAtrasadas.length, 'atrasada')}</Badge>}
                      </div>
                    )}
                  </td>
                  <td className="px-3 whitespace-nowrap">
                    {r.hitosCumplidos}/{r.hitos.length}
                    {r.hitosVencidos.length > 0 && <span className="ml-1.5"><Badge color="red">{plural(r.hitosVencidos.length, 'atrasado')}</Badge></span>}
                  </td>
                  <td className="px-3 whitespace-nowrap">
                    {r.tareasHechas}/{r.tareas.length}
                    {r.tareasAtrasadas.length > 0 && <span className="ml-1.5"><Badge color="red">{plural(r.tareasAtrasadas.length, 'atrasada')}</Badge></span>}
                  </td>
                  <td className="px-3 text-xs">
                    {r.proximoHito ? (
                      <>
                        <div>{r.proximoHito.nombre}</div>
                        <div className={r.proximoHito.fechaPlan! < hoy() ? 'text-red-600' : 'text-slate-500'}>
                          {fmt(r.proximoHito.fechaPlan)} · {relativo(r.proximoHito.fechaPlan)}
                        </div>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-3 text-xs">
                    {r.proximoEntregable ? (
                      <>
                        <div>
                          {r.proximoEntregable.nombre}
                          {r.entregablesAtrasados.length > 0 && <span className="ml-1.5"><Badge color="red">{plural(r.entregablesAtrasados.length, 'atrasado')}</Badge></span>}
                        </div>
                        <div className={r.proximoEntregable.fecha < hoy() ? 'text-red-600' : 'text-slate-500'}>
                          {fmt(r.proximoEntregable.fecha)} · {relativo(r.proximoEntregable.fecha)}
                        </div>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {resumenes.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No hay proyectos activos.</p>}
        </div>
      </Panel>
    </div>
  )
}

const CLAVE_YO = 'gestiondeproyectos:yo'
const CLAVE_VISTA = 'gestiondeproyectos:inicio-vista'

/** Un valor guardado en este navegador (si no se puede guardar, dura mientras la página esté abierta). */
function useRecordado(clave: string) {
  const [valor, setValor] = useState<string | null>(() => {
    try {
      return localStorage.getItem(clave)
    } catch {
      return null
    }
  })
  const guardar = (v: string) => {
    setValor(v)
    try {
      localStorage.setItem(clave, v)
    } catch {
      // sin almacenamiento
    }
  }
  return [valor, guardar] as const
}

const ORDEN_TIPO: Record<ItemAgenda['tipo'], number> = { hito: 0, entregable: 1, tarea: 2, actividad: 3, manual: 4 }
const ORDEN_PRIORIDAD = { alta: 0, media: 1, baja: 2 }

/** Dentro de cada grupo: lo pendiente primero (salvo lo recién marcado, que queda en su lugar), los hitos de gestión arriba, luego por fecha y prioridad. */
function ordenar(items: ItemAgenda[], fijados: Map<string, unknown>) {
  // Lo que se acaba de marcar no baja al final: mantiene su posición, solo tachado.
  const alFinal = (i: ItemAgenda) => Number(i.hecho && !fijados.has(i.clave))
  return [...items].sort(
    (a, b) =>
      alFinal(a) - alFinal(b) ||
      ORDEN_TIPO[a.tipo] - ORDEN_TIPO[b.tipo] ||
      (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999') ||
      ORDEN_PRIORIDAD[a.prioridad ?? 'media'] - ORDEN_PRIORIDAD[b.prioridad ?? 'media'],
  )
}

const NOMBRE_TIPO: Record<ItemAgenda['tipo'], [string, string]> = {
  hito: ['hito de gestión', 'hitos de gestión'],
  entregable: ['entregable', 'entregables'],
  tarea: ['tarea', 'tareas'],
  actividad: ['actividad de la Gantt', 'actividades de la Gantt'],
  manual: ['pendiente', 'pendientes'],
}

const enumerar = (partes: string[]) => (partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`)

/** La línea de estado: lo atrasado y lo que vence en la semana, dicho en una frase. */
function Estado({
  sujeto,
  atrasados,
  semana,
  enCurso,
  sinFecha,
  enSemana,
  onAtrasados,
}: {
  sujeto: 'tu' | 'equipo'
  atrasados: ItemAgenda[]
  semana: ItemAgenda[]
  enCurso: number
  sinFecha: number
  enSemana: string
  onAtrasados: () => void
}) {
  const contar = (items: ItemAgenda[]) =>
    (['hito', 'entregable', 'tarea', 'actividad'] as const)
      .map((t) => [t, items.filter((i) => i.tipo === t).length] as const)
      .filter(([, n]) => n > 0)
  const partes = (items: ItemAgenda[]) => contar(items).map(([t, n]) => `${n} ${NOMBRE_TIPO[t][n === 1 ? 0 : 1]}`)
  // "atrasado" concuerda con lo que nombra: "1 tarea atrasada", "2 hitos de gestión y 1 tarea atrasados".
  const tipos = contar(atrasados)
  const femenino = tipos.every(([t]) => t === 'tarea' || t === 'actividad')
  const adjetivo = `atrasad${femenino ? 'a' : 'o'}${atrasados.length === 1 ? '' : 's'}`
  const total = semana.filter((i) => i.tipo !== 'manual').length
  const EnSemana = enSemana[0].toUpperCase() + enSemana.slice(1)
  const ademas = [
    enCurso > 0 && `${plural(enCurso, 'actividad de la Gantt', 'actividades de la Gantt')} en curso`,
    sinFecha > 0 && plural(sinFecha, 'pendiente sin día fijo', 'pendientes sin día fijo'),
  ].filter(Boolean) as string[]
  return (
    <>
      {atrasados.length > 0 ? (
        <>
          {sujeto === 'tu' ? 'Tienes ' : 'El equipo tiene '}
          <button onClick={onAtrasados} className="font-semibold text-red-700 underline decoration-red-300 underline-offset-2 hover:decoration-red-700">
            {enumerar(partes(atrasados))} {adjetivo}
          </button>
          .{' '}
        </>
      ) : sujeto === 'tu' ? (
        'No tienes nada atrasado. '
      ) : (
        'El equipo no tiene nada atrasado. '
      )}
      {total > 0 ? (
        <>
          {EnSemana} {total === 1 ? 'vence' : 'vencen'} <span className="font-semibold text-slate-900">{enumerar(partes(semana))}</span>.
        </>
      ) : (
        // "más" solo si algo de lo atrasado venció en esta misma semana (lo de semanas anteriores no cuenta).
        `${EnSemana} no vence nada${enSemana === 'esta semana' && atrasados.some((i) => !!i.fecha && i.fecha >= lunesDe(hoy())) ? ' más' : ''}.`
      )}
      {ademas.length > 0 && ` Además, ${sujeto === 'tu' ? 'tienes' : 'hay'} ${enumerar(ademas)}.`}
    </>
  )
}

/** Primera vez en este navegador: elegir quién eres para ver primero lo tuyo. */
function QuienEres({
  actual,
  onElegir,
  onCancelar,
}: {
  actual?: string
  onElegir: (id: string) => void
  /** Solo al cambiar de persona con "No soy yo": vuelve a la vista de antes sin cambiar nada. */
  onCancelar?: () => void
}) {
  const { db } = useStore()
  const titulo = useRef<HTMLHeadingElement>(null)
  // Al aparecer, el foco va a la pregunta (si no, quedaba en la nada al desaparecer "No soy yo").
  useEffect(() => titulo.current?.focus(), [])
  useEffect(() => {
    if (!onCancelar) return
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onCancelar()
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [onCancelar])
  return (
    <section className="card p-4" aria-labelledby="quien-eres">
      <h2 id="quien-eres" ref={titulo} tabIndex={-1} className="font-semibold outline-none">
        ¿Quién eres?
      </h2>
      <p className="mt-0.5 text-sm text-slate-500">Elige tu nombre para ver primero lo tuyo. Se recuerda en este navegador y puedes cambiarlo cuando quieras.</p>
      {db.personas.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          Todavía no hay personas en el equipo. Agrégalas en <Link to="/equipo" className="text-indigo-600 hover:underline">Equipo</Link>.
        </p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {db.personas.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => onElegir(p.id)}
                aria-pressed={actual === p.id}
                className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm [@media(hover:hover)]:hover:border-indigo-300 [@media(hover:hover)]:hover:bg-indigo-50 ${actual === p.id ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-slate-200 bg-white'}`}
              >
                <Avatar persona={p} />
                <span className="text-left">
                  {p.nombre}
                  {p.rol && <span className="block text-[11px] text-slate-500">{p.rol}</span>}
                  {actual === p.id && <span className="block text-[11px] font-medium text-indigo-700">Eres tú ahora</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        {onCancelar && (
          <button onClick={onCancelar} className="py-1 text-slate-600 hover:underline">
            Cancelar
          </button>
        )}
      </div>
    </section>
  )
}

function Segmentado<T extends string>({
  etiqueta,
  valor,
  opciones,
  onCambio,
}: {
  etiqueta: string
  valor: T
  opciones: [T, string][]
  onCambio: (v: T) => void
}) {
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex overflow-hidden rounded-md border border-slate-300 bg-white text-sm">
      {opciones.map(([v, texto]) => (
        // En el teléfono, 40 px de alto para tocar sin errar; en el computador, la altura compacta de siempre.
        <button key={v} onClick={() => onCambio(v)} aria-pressed={valor === v} className={`px-3 py-2.5 focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:outline-none focus-visible:ring-inset sm:py-1.5 ${valor === v ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100'}`}>
          {texto}
        </button>
      ))}
    </div>
  )
}

export function Panel({
  id,
  titulo,
  children,
  link,
  acciones,
}: {
  id?: string
  titulo: ReactNode
  children: ReactNode
  link?: { to: string; texto: string }
  acciones?: ReactNode
}) {
  return (
    <section id={id} className="card scroll-mt-4 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{titulo}</h2>
        {acciones}
        {link && (
          <Link to={link.to} className="text-xs text-indigo-600 hover:underline">
            {link.texto}
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}
