import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  startOfISOWeek,
} from 'date-fns'
import { es } from 'date-fns/locale'

/** ¿Es una fecha AAAA-MM-DD que existe? (2026-02-30 o 2026-13-45 no). */
export const esFecha = (texto: string) => /^\d{4}-\d{2}-\d{2}$/.test(texto) && isValid(parseISO(texto)) && aISO(parseISO(texto)) === texto

export const hoy = () => format(new Date(), 'yyyy-MM-dd')

export const aISO = (d: Date) => format(d, 'yyyy-MM-dd')

export const sumarDias = (iso: string, dias: number) => aISO(addDays(parseISO(iso), dias))

export const diasEntre = (desde: string, hasta: string) =>
  differenceInCalendarDays(parseISO(hasta), parseISO(desde))

/** Lunes de la semana que contiene la fecha. */
export const lunesDe = (iso: string) => aISO(startOfISOWeek(parseISO(iso)))

export const finDeSemana = (lunes: string) => sumarDias(lunes, 6)

export const enRango = (iso: string | null | undefined, desde: string, hasta: string) =>
  !!iso && iso >= desde && iso <= hasta

/** ¿El intervalo [inicio, fin] se cruza con [desde, hasta]? */
export const seCruza = (inicio: string, fin: string, desde: string, hasta: string) =>
  inicio <= hasta && fin >= desde

export const fmt = (iso: string | null | undefined, patron = 'd MMM') =>
  iso ? format(parseISO(iso), patron, { locale: es }) : '—'

export const fmtSemana = (lunes: string) =>
  `${fmt(lunes, 'd MMM')} – ${fmt(finDeSemana(lunes), 'd MMM yyyy')}`

export const numeroSemana = (iso: string) => format(parseISO(iso), 'I')
/** Año al que pertenece la semana ISO (el 29-12-2025 es de la semana 1 de 2026). */
export const anioSemana = (iso: string) => format(parseISO(iso), 'RRRR')

/** Texto relativo: "hoy", "mañana", "en 3 días", "hace 2 días". */
export const relativo = (iso: string | null | undefined) => {
  if (!iso) return ''
  const d = diasEntre(hoy(), iso)
  if (d === 0) return 'hoy'
  if (d === 1) return 'mañana'
  if (d === -1) return 'ayer'
  return d > 0 ? `en ${d} días` : `hace ${-d} días`
}
