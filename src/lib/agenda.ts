import { enRango, finDeSemana, hoy, lunesDe, seCruza } from './fechas'
import { plural } from './texto'
import type { DB, ItemSemana, Prioridad } from './types'

/** Algo que aparece en la agenda de una semana: viene de un proyecto o se agregó a mano. */
export interface ItemAgenda {
  clave: string
  tipo: 'entregable' | 'hito' | 'tarea' | 'actividad' | 'manual'
  titulo: string
  fecha: string | null // para actividades, la fecha de fin
  inicio?: string
  avance?: number // solo actividades de la Gantt, de 0 a 100
  proyectoId: string | null
  personaId: string | null
  hecho: boolean
  atrasado: boolean
  prioridad?: Prioridad
  refId: string
}

export const ETIQUETA_TIPO: Record<ItemAgenda['tipo'], string> = {
  entregable: 'Entregable',
  hito: 'Hito',
  tarea: 'Tarea',
  actividad: 'Actividad',
  manual: 'Pendiente',
}

/**
 * Regla única de "atrasado", igual en todas las pantallas: no está hecho y su fecha límite ya pasó
 * (entregable: fecha; hito: fecha plan; tarea: fecha de entrega; actividad de la Gantt: fin, hecha al 100 %).
 */
export const estaAtrasado = (fecha: string | null | undefined, hecho: boolean) => !hecho && !!fecha && fecha < hoy()

/** ¿Está hecho? Cada tipo lo guarda de otra forma. */
export const estaHecho = (x: object) => {
  const { estado, cumplido, avance } = x as { estado?: string; cumplido?: boolean; avance?: number }
  return cumplido === true || estado === 'hecho' || estado === 'entregado' || (avance ?? 0) >= 100
}

/**
 * Todo lo que toca hacer en la semana que empieza en `lunes`.
 * Si es la semana actual, también incluye lo atrasado de semanas anteriores.
 */
export function agendaSemana(db: DB, lunes: string): ItemAgenda[] {
  const domingo = finDeSemana(lunes)
  const h = hoy()
  const esActual = lunesDe(h) === lunes
  const jefeDe = new Map(db.proyectos.map((p) => [p.id, p.jefeId]))
  const activo = new Set(db.proyectos.filter((p) => p.estado !== 'cerrado').map((p) => p.id))
  const toca = (fecha: string | null, hecho: boolean) => enRango(fecha, lunes, domingo) || (esActual && !hecho && !!fecha && fecha < lunes)

  // Lo atrasado que se resuelve en una semana sigue en ella (tachado), por el día en que se hizo: antes desaparecía al
  // recargar y la semana perdía el registro de, por ejemplo, la OC recibida.
  const resueltoEnSemana = (fecha: string | null, hecho: boolean, cuando: string | null | undefined) => hecho && !!fecha && fecha < lunes && enRango(cuando, lunes, domingo)

  const items: ItemAgenda[] = []

  for (const e of db.entregables) {
    const hecho = e.estado === 'entregado'
    if (!activo.has(e.proyectoId) || !(toca(e.fecha, hecho) || resueltoEnSemana(e.fecha, hecho, e.hechoEl))) continue
    items.push({ clave: 'e' + e.id, tipo: 'entregable', titulo: e.nombre, fecha: e.fecha, proyectoId: e.proyectoId, personaId: e.responsableId, hecho, atrasado: estaAtrasado(e.fecha, hecho), refId: e.id })
  }
  for (const x of db.hitos) {
    if (!activo.has(x.proyectoId) || !(toca(x.fechaPlan, x.cumplido) || resueltoEnSemana(x.fechaPlan, x.cumplido, x.fechaReal))) continue
    items.push({ clave: 'h' + x.id, tipo: 'hito', titulo: x.nombre, fecha: x.fechaPlan, proyectoId: x.proyectoId, personaId: jefeDe.get(x.proyectoId) ?? null, hecho: x.cumplido, atrasado: estaAtrasado(x.fechaPlan, x.cumplido), refId: x.id })
  }
  for (const t of db.tareas) {
    const hecho = t.estado === 'hecho'
    if (!activo.has(t.proyectoId) || !(toca(t.fechaEntrega, hecho) || resueltoEnSemana(t.fechaEntrega, hecho, t.hechoEl))) continue
    items.push({ clave: 't' + t.id, tipo: 'tarea', titulo: t.titulo, fecha: t.fechaEntrega, proyectoId: t.proyectoId, personaId: t.responsableId, hecho, atrasado: estaAtrasado(t.fechaEntrega, hecho), prioridad: t.prioridad, refId: t.id })
  }
  for (const a of db.actividades) {
    const hecho = a.avance >= 100
    // Como lo demás: en la semana actual también aparece la actividad que terminó antes y no llegó al 100 %.
    if (!activo.has(a.proyectoId) || !(seCruza(a.inicio, a.fin, lunes, domingo) || (esActual && !hecho && a.fin < lunes) || resueltoEnSemana(a.fin, hecho, a.hechoEl))) continue
    items.push({ clave: 'a' + a.id, tipo: 'actividad', titulo: a.nombre, fecha: a.fin, inicio: a.inicio, proyectoId: a.proyectoId, personaId: a.responsableId, hecho, atrasado: estaAtrasado(a.fin, hecho), avance: a.avance, refId: a.id })
  }
  for (const m of db.itemsSemana) {
    // Por el lunes de su semana: los pendientes guardados antes con otro día de la semana también aparecen.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.semana) || lunesDe(m.semana) !== lunes) continue
    items.push({ clave: 'm' + m.id, tipo: 'manual', titulo: m.titulo, fecha: null, proyectoId: m.proyectoId, personaId: m.personaId, hecho: m.hecho, atrasado: false, prioridad: m.prioridad, refId: m.id })
  }

  const peso = (i: ItemAgenda) => (i.hecho ? 2 : i.atrasado ? 0 : 1)
  const pesoPrioridad = { alta: 0, media: 1, baja: 2 }
  return items.sort(
    (a, b) =>
      // Lo atrasado primero, luego por fecha (lo de hoy arriba) y la prioridad solo desempata.
      peso(a) - peso(b) ||
      (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999') ||
      pesoPrioridad[a.prioridad ?? 'media'] - pesoPrioridad[b.prioridad ?? 'media'],
  )
}

/**
 * Pendientes agregados a mano que quedaron sin hacer en una semana anterior a la actual, del más antiguo al más nuevo.
 * No entran solos en la semana actual (no tienen fecha, así que no cuentan como atraso): Semana ofrece traerlos.
 */
export function pendientesRezagados(db: DB): ItemSemana[] {
  const lunes = lunesDe(hoy())
  const cerrados = new Set(db.proyectos.filter((p) => p.estado === 'cerrado').map((p) => p.id))
  return db.itemsSemana
    .filter((m) => !m.hecho && /^\d{4}-\d{2}-\d{2}$/.test(m.semana) && lunesDe(m.semana) < lunes && !(m.proyectoId && cerrados.has(m.proyectoId)))
    .sort((a, b) => a.semana.localeCompare(b.semana))
}

/** Indicadores de un proyecto para listados y dashboard. */
export function resumenProyecto(db: DB, proyectoId: string) {
  const hitos = db.hitos.filter((x) => x.proyectoId === proyectoId)
  const tareas = db.tareas.filter((x) => x.proyectoId === proyectoId)
  const entregables = db.entregables.filter((x) => x.proyectoId === proyectoId)
  const actividades = db.actividades.filter((x) => x.proyectoId === proyectoId)

  const hitosVencidos = hitos.filter((x) => estaAtrasado(x.fechaPlan, x.cumplido))
  const tareasAtrasadas = tareas.filter((t) => estaAtrasado(t.fechaEntrega, t.estado === 'hecho'))
  const entregablesAtrasados = entregables.filter((e) => estaAtrasado(e.fecha, e.estado === 'entregado'))
  const actividadesAtrasadas = actividades.filter((a) => estaAtrasado(a.fin, a.avance >= 100))
  const proximoHito = hitos
    .filter((x) => !x.cumplido && x.fechaPlan)
    .sort((a, b) => a.fechaPlan!.localeCompare(b.fechaPlan!))[0]
  const proximoEntregable = entregables.filter((e) => e.estado !== 'entregado').sort((a, b) => a.fecha.localeCompare(b.fecha))[0]

  // Avance de la Gantt ponderado por duración de cada actividad.
  let total = 0
  let hecho = 0
  for (const a of actividades) {
    const dur = Math.max(1, (Date.parse(a.fin) - Date.parse(a.inicio)) / 864e5 + 1)
    total += dur
    hecho += (dur * a.avance) / 100
  }

  const alertas = hitosVencidos.length + tareasAtrasadas.length + entregablesAtrasados.length + actividadesAtrasadas.length
  // Qué cuenta cada atraso, para que el estado del proyecto diga en palabras de dónde sale.
  const detalleAtrasos = [
    hitosVencidos.length && plural(hitosVencidos.length, 'hito de gestión atrasado', 'hitos de gestión atrasados'),
    entregablesAtrasados.length && plural(entregablesAtrasados.length, 'entregable atrasado', 'entregables atrasados'),
    tareasAtrasadas.length && plural(tareasAtrasadas.length, 'tarea atrasada', 'tareas atrasadas'),
    actividadesAtrasadas.length && plural(actividadesAtrasadas.length, 'actividad atrasada en la Gantt', 'actividades atrasadas en la Gantt'),
  ].filter(Boolean) as string[]
  return {
    hitos,
    hitosCumplidos: hitos.filter((x) => x.cumplido).length,
    hitosVencidos,
    tareas,
    tareasHechas: tareas.filter((t) => t.estado === 'hecho').length,
    tareasAtrasadas,
    entregables,
    entregablesAtrasados,
    actividadesAtrasadas,
    detalleAtrasos,
    proximoHito,
    proximoEntregable,
    avanceGantt: total ? Math.round((hecho / total) * 100) : null,
    alertas,
    salud: (alertas === 0 ? 'verde' : alertas <= 2 ? 'amarillo' : 'rojo') as 'verde' | 'amarillo' | 'rojo',
  }
}

/** Lo que hace la casilla de un ítem, para su nombre y su texto al pasar el cursor. La del hito abre un cuadro que pide la fecha real. */
export function accionCasilla(i: ItemAgenda) {
  if (i.hecho) return 'Desmarcar'
  return i.tipo === 'hito' ? 'Marcar cumplido (pide la fecha real)' : 'Marcar como hecho'
}
