import { useEffect, useState } from 'react'

/**
 * "1 tarea atrasada", "3 tareas atrasadas".
 * Si no se pasa el plural, se forma agregando "s" (o "es" tras consonante) a cada palabra.
 */
export function plural(n: number, singular: string, plural?: string) {
  const formarPlural = (s: string) => s.split(' ').map((p) => (/[aeiouáéó]$/i.test(p) ? p + 's' : p + 'es')).join(' ')
  return `${n} ${n === 1 ? singular : (plural ?? formarPlural(singular))}`
}

const APP = 'Gestión de Proyectos'

/** Pone el título de la pestaña del navegador mientras la pantalla está abierta. */
export function useTitulo(titulo?: string) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · ${APP}` : APP
  }, [titulo])
}

/** true en pantallas angostas (menos de 640 px). */
export function useEsMovil() {
  const consulta = '(max-width: 639px)'
  const [movil, setMovil] = useState(() => typeof window !== 'undefined' && window.matchMedia(consulta).matches)
  useEffect(() => {
    const mq = window.matchMedia(consulta)
    const fn = () => setMovil(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return movil
}
