import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { crearBackend, type Backend } from './backend'
import { estaHecho } from './agenda'
import { hoy } from './fechas'
import { COLECCIONES, type Coleccion, type DB, type Entidad } from './types'

/** Un cambio que no se pudo guardar: se conserva para reintentarlo hasta que se guarde o la persona lo descarte. */
export interface CambioSinGuardar {
  col: Coleccion
  id: string
  /** Lo que se quería guardar; null si se quería eliminar. */
  item: Entidad<Coleccion> | null
  /** El nombre o título, para decir qué fue. */
  nombre: string
  detalle: string
}

interface Store {
  db: DB
  cargando: boolean
  /** Si alguna vez se cargaron los datos. Sin eso, un error deja la base vacía y no se puede mostrar como si no hubiera nada. */
  cargado: boolean
  error: string | null
  /** Vuelve a intentar la carga, mostrando "Cargando…" mientras tanto. */
  reintentar(): void
  backend: Backend
  /** `restaurar`: al deshacer, guarda el registro tal como estaba, sin volver a fechar cuándo se hizo. */
  guardar<C extends Coleccion>(col: C, item: Entidad<C>, restaurar?: boolean): void
  borrar(col: Coleccion, id: string): void
  borrarProyecto(id: string): void
  /** Lo que el servidor rechazó. No se borra al recargar los datos: antes el error desaparecía casi al instante. */
  sinGuardar: CambioSinGuardar[]
  /** Vuelve a intentar todo lo que no se guardó. Responde si quedó todo guardado. */
  reintentarSinGuardar(): Promise<boolean>
  descartarSinGuardar(): void
  /** Línea de negocio elegida en el filtro general (null = todas). */
  lineaFiltro: string | null
  setLineaFiltro(id: string | null): void
}

const CLAVE_FILTRO = 'gestiondeproyectos:linea'
const leerFiltro = () => {
  try {
    return localStorage.getItem(CLAVE_FILTRO)
  } catch {
    return null
  }
}

const Ctx = createContext<Store | null>(null)

/** Los hitos tienen su fecha real, y los pendientes son de una semana: no la necesitan. */
const CON_HECHO_EL: Coleccion[] = ['tareas', 'entregables', 'actividades']

/**
 * Guarda el día en que algo pasa a estar hecho y lo borra si se desmarca, venga de donde venga el cambio (Semana, la
 * ficha, el tablero o el avance de la Gantt). Lo que ya estaba hecho conserva lo que tenía, aunque sea sin fecha.
 */
function fecharHecho<C extends Coleccion>(col: C, antes: Entidad<C> | undefined, item: Entidad<C>): Entidad<C> {
  if (!CON_HECHO_EL.includes(col)) return item
  const { hechoEl } = item as { hechoEl?: string | null }
  if (!estaHecho(item)) return { ...item, hechoEl: null }
  // Sin registro anterior: nuevo (sin el campo) o uno eliminado que se repone (con el campo, que se respeta).
  const recienHecho = antes ? !estaHecho(antes) : hechoEl === undefined
  return { ...item, hechoEl: recienHecho ? hoy() : (hechoEl ?? null) }
}

const nombreDe = (x: object | undefined) => {
  const { nombre, titulo } = (x ?? {}) as { nombre?: string; titulo?: string }
  return titulo || nombre || ''
}

const vacia = Object.fromEntries(COLECCIONES.map((c) => [c, []])) as unknown as DB

export function StoreProvider({ children }: { children: ReactNode }) {
  const backend = useMemo(crearBackend, [])
  const [db, setDb] = useState<DB>(vacia)
  const dbActual = useRef(db)
  dbActual.current = db
  const [cargando, setCargando] = useState(true)
  const [cargado, setCargado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lineaFiltro, setLineaFiltroState] = useState<string | null>(leerFiltro)
  const setLineaFiltro = useCallback((id: string | null) => {
    setLineaFiltroState(id)
    try {
      if (id) localStorage.setItem(CLAVE_FILTRO, id)
      else localStorage.removeItem(CLAVE_FILTRO)
    } catch {
      // sin almacenamiento: el filtro dura solo mientras la página esté abierta
    }
  }, [])

  const recargar = useCallback(() => {
    backend
      .cargar()
      .then((d) => {
        // Datos guardados antes de existir las líneas de negocio o la fecha en que se hizo cada cosa.
        const conFecha = <T extends { hechoEl?: string | null }>(xs: T[]) => xs.map((x) => ({ ...x, hechoEl: x.hechoEl ?? null }))
        setDb({
          ...d,
          lineas: d.lineas ?? [],
          proyectos: d.proyectos.map((p) => ({ ...p, lineaId: p.lineaId ?? null })),
          tareas: conFecha(d.tareas),
          entregables: conFecha(d.entregables),
          actividades: conFecha(d.actividades),
        })
        setError(null)
        setCargado(true)
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false))
  }, [backend])

  const reintentar = useCallback(() => {
    setCargando(true)
    recargar()
  }, [recargar])

  useEffect(() => {
    recargar()
    return backend.escuchar(recargar)
  }, [backend, recargar])

  const [sinGuardar, setSinGuardar] = useState<CambioSinGuardar[]>([])
  // El último envío de cada registro: si uno anterior falla o termina después, ya no cuenta.
  const envios = useRef(new Map<string, number>())
  const enviar = useCallback(
    (col: Coleccion, id: string, item: Entidad<Coleccion> | null, nombre: string): Promise<boolean> => {
      const registro = `${col}/${id}`
      const n = (envios.current.get(registro) ?? 0) + 1
      envios.current.set(registro, n)
      const esUltimo = () => envios.current.get(registro) === n
      const sinEste = (lista: CambioSinGuardar[]) => (lista.some((c) => c.col === col && c.id === id) ? lista.filter((c) => c.col !== col || c.id !== id) : lista)
      return (item ? backend.guardar(col, item) : backend.borrar(col, id)).then(
        () => {
          if (esUltimo()) setSinGuardar(sinEste)
          return true
        },
        (e: Error) => {
          if (esUltimo()) setSinGuardar((lista) => [...sinEste(lista), { col, id, item, nombre, detalle: e.message }])
          // La pantalla vuelve a mostrar lo que sí está guardado.
          recargar()
          return false
        },
      )
    },
    [backend, recargar],
  )

  const guardar = useCallback(
    <C extends Coleccion>(col: C, nuevo: Entidad<C>, restaurar = false) => {
      const antes = (dbActual.current[col] as Entidad<C>[]).find((x) => x.id === nuevo.id)
      const item = restaurar ? nuevo : fecharHecho(col, antes, nuevo)
      setDb((prev) => {
        const lista = prev[col] as Entidad<C>[]
        const existe = lista.some((x) => x.id === item.id)
        return {
          ...prev,
          [col]: existe ? lista.map((x) => (x.id === item.id ? item : x)) : [...lista, item],
        }
      })
      void enviar(col, item.id, item, nombreDe(item))
    },
    [enviar],
  )

  const borrar = useCallback(
    (col: Coleccion, id: string) => {
      setDb((prev) => ({ ...prev, [col]: (prev[col] as { id: string }[]).filter((x) => x.id !== id) }))
      void enviar(col, id, null, nombreDe((db[col] as { id: string }[]).find((x) => x.id === id)))
    },
    [enviar, db],
  )

  const reintentarSinGuardar = useCallback(async () => {
    // Se vuelve a aplicar en pantalla y se envía de nuevo; lo que falle otra vez sigue en la lista.
    setDb((prev) => {
      const nueva = { ...prev } as Record<Coleccion, { id: string }[]>
      for (const { col, id, item } of sinGuardar) {
        const lista = nueva[col]
        if (!item) nueva[col] = lista.filter((x) => x.id !== id)
        else nueva[col] = lista.some((x) => x.id === id) ? lista.map((x) => (x.id === id ? item : x)) : [...lista, item]
      }
      return nueva as unknown as DB
    })
    const resultados = await Promise.all(sinGuardar.map((c) => enviar(c.col, c.id, c.item, c.nombre)))
    return resultados.every(Boolean)
  }, [sinGuardar, enviar])
  const descartarSinGuardar = useCallback(() => setSinGuardar([]), [])

  const borrarProyecto = useCallback(
    (id: string) => {
      // Las notas del cliente se conservan: pertenecen al cliente, no al proyecto.
      const hijas: Coleccion[] = ['hitos', 'entregables', 'actividades', 'tareas', 'itemsSemana', 'notas']
      for (const col of hijas) {
        for (const x of db[col] as { id: string; proyectoId: string | null; ambito?: string }[]) {
          if (x.proyectoId === id && x.ambito !== 'cliente') borrar(col, x.id)
        }
      }
      borrar('proyectos', id)
    },
    [db, borrar],
  )

  const valor = useMemo(
    () => ({ db, cargando, cargado, error, reintentar, backend, guardar, borrar, borrarProyecto, sinGuardar, reintentarSinGuardar, descartarSinGuardar, lineaFiltro, setLineaFiltro }),
    [db, cargando, cargado, error, reintentar, backend, guardar, borrar, borrarProyecto, sinGuardar, reintentarSinGuardar, descartarSinGuardar, lineaFiltro, setLineaFiltro],
  )

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fuera de StoreProvider')
  return s
}

/** Busca personas y proyectos por id de forma cómoda. */
export function useLookups() {
  const { db } = useStore()
  return useMemo(() => {
    const personas = new Map(db.personas.map((p) => [p.id, p]))
    const proyectos = new Map(db.proyectos.map((p) => [p.id, p]))
    return {
      persona: (id: string | null | undefined) => (id ? personas.get(id) : undefined),
      proyecto: (id: string | null | undefined) => (id ? proyectos.get(id) : undefined),
    }
  }, [db.personas, db.proyectos])
}

/**
 * Los datos visibles según el filtro de línea de negocio: solo los proyectos de esa
 * línea y lo que cuelga de ellos. Los pendientes sin proyecto se ven solo con "Todas".
 */
export function useDbFiltrada(): DB {
  const { db, lineaFiltro } = useStore()
  return useMemo(() => {
    const linea = lineaFiltro && db.lineas.some((l) => l.id === lineaFiltro) ? lineaFiltro : null
    if (!linea) return db
    const proyectos = db.proyectos.filter((p) => p.lineaId === linea)
    const ids = new Set(proyectos.map((p) => p.id))
    const dePr = <T extends { proyectoId: string | null }>(xs: T[]) => xs.filter((x) => !!x.proyectoId && ids.has(x.proyectoId))
    return {
      ...db,
      proyectos,
      hitos: dePr(db.hitos),
      entregables: dePr(db.entregables),
      actividades: dePr(db.actividades),
      tareas: dePr(db.tareas),
      itemsSemana: dePr(db.itemsSemana),
      notas: dePr(db.notas),
    }
  }, [db, lineaFiltro])
}
