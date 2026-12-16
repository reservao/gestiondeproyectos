import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { claveDe, claveVecinaDe, enfocarRespaldo } from '../lib/foco'
import { esFecha, fmt } from '../lib/fechas'
import { useStore } from '../lib/store'
import type { Persona, Prioridad } from '../lib/types'
import { PRIORIDADES } from '../lib/types'

export function Modal({
  titulo,
  abierto,
  onCerrar,
  children,
  ancho = 'max-w-lg',
}: {
  titulo: string
  abierto: boolean
  onCerrar: () => void
  children: ReactNode
  ancho?: string
}) {
  const caja = useRef<HTMLDivElement>(null)
  const idTitulo = useId()
  // Si ya se escribió o cambió algo, Escape, la ✕ y el clic fuera no cierran de una vez: preguntan antes
  // de descartarlo. "Cancelar" y "Guardar" del formulario cierran directo, porque son una decisión explícita.
  const [sucio, setSucio] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const pedirCierre = useRef(() => {})
  pedirCierre.current = () => {
    if (!sucio || confirmando) return onCerrar()
    setConfirmando(true)
  }
  useEffect(() => {
    if (!abierto) {
      setSucio(false)
      setConfirmando(false)
    }
  }, [abierto])
  // En una ref para que el efecto no se reinicie (y mueva el foco) en cada render del formulario.
  // Dónde estaba el foco antes de abrir. Se anota durante el render, antes de que el autoFocus
  // de un campo del formulario lo mueva; si se anotara en el efecto, ya estaría dentro del diálogo.
  const origen = useRef<HTMLElement | null>(null)
  const claveOrigen = useRef<string | null>(null)
  const claveVecina = useRef<string | null>(null)
  if (!abierto) origen.current = null
  else if (!origen.current) {
    origen.current = document.activeElement as HTMLElement | null
    claveOrigen.current = claveDe(origen.current)
    claveVecina.current = claveVecinaDe(origen.current)
  }

  useEffect(() => {
    if (!abierto) return
    // Al abrir: foco dentro del diálogo (respeta el autoFocus de los formularios). Al cerrar: vuelve a donde estaba.
    const previo = origen.current
    const clave = claveOrigen.current
    const vecina = claveVecina.current
    if (!caja.current?.contains(document.activeElement)) caja.current?.focus()
    const fn = (e: KeyboardEvent) => {
      // Escape una vez pregunta (si hay algo escrito); una segunda vez descarta.
      if (e.key === 'Escape') return pedirCierre.current()
      if (e.key !== 'Tab' || !caja.current) return
      // Mantener el Tab dentro del diálogo.
      const enfocables = caja.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')
      if (!enfocables.length) return
      const primero = enfocables[0]
      const ultimo = enfocables[enfocables.length - 1]
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primero.focus()
      }
    }
    window.addEventListener('keydown', fn)
    return () => {
      window.removeEventListener('keydown', fn)
      // Se devuelve el foco solo si el diálogo de verdad se cerró (en desarrollo, React desmonta
      // y vuelve a montar los efectos una vez; ahí el diálogo sigue en pantalla y no se toca el foco).
      setTimeout(() => {
        // Si el origen desapareció, el foco va al ítem en su nuevo lugar (cambió de tarjeta) o a la fila vecina (se eliminó).
        if (!caja.current) enfocarRespaldo(previo, clave, vecina)
      })
    }
  }, [abierto])

  if (!abierto) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 pt-16" onMouseDown={() => !sucio && onCerrar()}>
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        data-clave-origen={claveOrigen.current ?? undefined}
        tabIndex={-1}
        className={`card w-full ${ancho} p-5 outline-none`}
        onMouseDown={(e) => e.stopPropagation()}
        onInput={() => setSucio(true)}
        onChange={() => setSucio(true)}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id={idTitulo} className="text-lg font-semibold">
            {titulo}
          </h2>
          <button className="text-slate-500 hover:text-slate-700" onClick={() => pedirCierre.current()} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        {confirmando && (
          <div role="alert" className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <span className="mr-auto text-slate-700">¿Cerrar sin guardar lo que escribiste?</span>
            <button type="button" className="btn-secondary" onClick={() => {
                setConfirmando(false)
                // De vuelta al primer campo del formulario, para seguir escribiendo.
                setTimeout(() => caja.current?.querySelector<HTMLElement>('input, select, textarea')?.focus())
              }} autoFocus>
              Seguir editando
            </button>
            <button type="button" className="rounded-md px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50" onClick={onCerrar}>
              Descartar
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

/** `fecha`: para un campo de fecha, la muestra escrita debajo ("viernes 11 dic 2026"), porque el formato del navegador
 *  puede ser mm/dd/aaaa y confundir día y mes. `atraso`: avisa que esa fecha ya pasó (un error de tipeo se nota antes
 *  de guardar), sin impedir guardarla. */
export function Campo({ label, children, className = '', requerido, fecha, atraso = false }: { label: string; children: ReactNode; className?: string; requerido?: boolean; fecha?: string | null; atraso?: boolean }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">
        {label}
        {requerido && (
          <span className="ml-0.5 text-red-500" aria-hidden title="Obligatorio">
            *
          </span>
        )}
      </span>
      {children}
      {fecha && esFecha(fecha) && (
        <span className="mt-1 block text-xs text-slate-500">
          {fmt(fecha, 'EEEE d MMM yyyy')}
          {atraso && <FechaPasada />}
        </span>
      )}
    </label>
  )
}

/** En rojo, como todo lo atrasado. */
export const FechaPasada = () => <span className="font-medium text-red-700"> · ya pasó: contará como atraso</span>

/** Texto blanco u oscuro sobre el color de una persona: el que más contraste dé (los colores claros llevan texto oscuro). */
function tintaSobre(color: string) {
  const hex = color.replace('#', '')
  if (!/^[0-9a-f]{6}$/i.test(hex)) return '#ffffff'
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const l = 0.2126 * canal(0) + 0.7152 * canal(2) + 0.0722 * canal(4)
  // Contraste con blanco (1) frente a contraste con slate-900 (luminancia ≈ 0,0198).
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.0698 ? '#ffffff' : '#0f172a'
}

/** `decorativo`: el nombre ya se lee al lado, así que el lector de pantalla no lo repite. */
export function Avatar({ persona, size = 'sm', decorativo = false }: { persona?: Persona; size?: 'sm' | 'md'; decorativo?: boolean }) {
  const s = size === 'sm' ? 'h-6 w-6 text-[11px]' : 'h-8 w-8 text-xs'
  const nombre = persona?.nombre ?? 'Sin responsable'
  const a11y = decorativo ? { 'aria-hidden': true } : { role: 'img', 'aria-label': nombre }
  if (!persona)
    return (
      <span {...a11y} title="Sin responsable" className={`${s} inline-flex shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600`}>
        ?
      </span>
    )
  const iniciales = persona.nombre
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <span
      {...a11y}
      title={persona.nombre}
      className={`${s} inline-flex shrink-0 items-center justify-center rounded-full font-semibold`}
      style={{ background: persona.color, color: tintaSobre(persona.color) }}
    >
      {iniciales}
    </span>
  )
}

export function PersonaChip({ persona }: { persona?: Persona }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <Avatar persona={persona} decorativo />
      <span className={persona ? '' : 'text-slate-500'}>{persona?.nombre ?? 'Sin responsable'}</span>
    </span>
  )
}

export function SelectPersona({
  value,
  onChange,
  vacio = 'Sin responsable',
}: {
  value: string | null
  onChange: (id: string | null) => void
  vacio?: string
}) {
  const { db } = useStore()
  return (
    <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">{vacio}</option>
      {db.personas.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nombre}
        </option>
      ))}
    </select>
  )
}

export function SelectProyecto({
  value,
  onChange,
  vacio = 'Sin proyecto',
}: {
  value: string | null
  onChange: (id: string | null) => void
  vacio?: string
}) {
  const { db } = useStore()
  // Solo proyectos abiertos (y el elegido, si ya se cerró): lo asignado a un proyecto cerrado no se ve en la Matriz.
  const opciones = db.proyectos.filter((p) => p.estado !== 'cerrado' || p.id === value)
  return (
    <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">{vacio}</option>
      {opciones.map((p) => (
        <option key={p.id} value={p.id}>
          {p.codigo ? `${p.codigo} · ` : ''}
          {p.nombre}
        </option>
      ))}
    </select>
  )
}

// Sin rojo ni ámbar: el rojo es solo para lo atrasado y el ámbar es de los hitos (DESIGN.md).
const COLOR_PRIORIDAD: Record<Prioridad, string> = {
  alta: 'bg-white text-slate-900 font-semibold ring-1 ring-slate-400 ring-inset',
  media: 'bg-slate-100 text-slate-600',
  baja: 'bg-slate-50 text-slate-500',
}

export function BadgePrioridad({ p }: { p: Prioridad }) {
  return <span className={`rounded px-1.5 py-0.5 text-[11px] ${p === 'alta' ? '' : 'font-medium'} ${COLOR_PRIORIDAD[p]}`}>{PRIORIDADES[p]}</span>
}

export function Badge({ children, color = 'slate' }: { children: ReactNode; color?: 'slate' | 'red' | 'green' | 'amber' | 'indigo' | 'sky' }) {
  const c = {
    slate: 'bg-slate-100 text-slate-700',
    red: 'bg-red-100 text-red-700',
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-800',
    indigo: 'bg-indigo-100 text-indigo-700',
    sky: 'bg-sky-100 text-sky-700',
  }[color]
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium ${c}`}>{children}</span>
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>
}

export function BarraProgreso({ valor, color = 'bg-indigo-500' }: { valor: number; color?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
      <div className={`h-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, valor))}%` }} />
    </div>
  )
}

/**
 * Botón que pide confirmación en dos pasos dentro de la propia página
 * (sin window.confirm, que algunos entornos bloquean).
 */
export function BotonConfirmar({
  children,
  pregunta,
  onConfirmar,
  className = 'btn-danger',
}: {
  children: ReactNode
  pregunta: string
  onConfirmar: () => void
  className?: string
}) {
  const [preguntando, setPreguntando] = useState(false)
  // Al preguntar, el foco va a "No" (lo seguro: Enter no borra); al responder "No", vuelve al botón.
  const boton = useRef<HTMLButtonElement>(null)
  const no = useRef<HTMLButtonElement>(null)
  const volver = useRef(false)
  useEffect(() => {
    if (preguntando) no.current?.focus()
    else if (volver.current) {
      volver.current = false
      boton.current?.focus()
    }
  }, [preguntando])
  if (!preguntando)
    return (
      <button ref={boton} type="button" className={className} onClick={() => setPreguntando(true)}>
        {children}
      </button>
    )
  return (
    <span
      role="group"
      aria-label={pregunta}
      className="inline-flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-2 py-1 text-sm text-red-700"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.stopPropagation()
        volver.current = true
        setPreguntando(false)
      }}
    >
      {pregunta}
      <button type="button" className="min-h-11 rounded bg-red-600 px-3 py-0.5 font-medium text-white hover:bg-red-700 sm:min-h-0 sm:px-2" onClick={onConfirmar}>
        Sí
      </button>
      <button
        ref={no}
        type="button"
        className="min-h-11 rounded px-3 py-0.5 text-slate-600 hover:bg-white sm:min-h-0 sm:px-2"
        onClick={() => {
          volver.current = true
          setPreguntando(false)
        }}
      >
        No
      </button>
    </span>
  )
}

/** Etiqueta con el color y nombre de la línea de negocio del proyecto. */
export function BadgeLinea({ lineaId }: { lineaId: string | null | undefined }) {
  const { db } = useStore()
  const l = lineaId ? db.lineas.find((x) => x.id === lineaId) : undefined
  if (!l) return <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] text-slate-500 ring-1 ring-slate-200">Sin línea</span>
  return (
    <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
      <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />
      {l.nombre}
    </span>
  )
}
