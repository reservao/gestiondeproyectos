import { useState, type FormEvent, type ReactNode } from 'react'
import { useLookups, useStore } from '../lib/store'
import { hitosPlantilla, nuevoId } from '../lib/demo'
import { anioSemana, fmt, fmtSemana, hoy, lunesDe, numeroSemana, sumarDias } from '../lib/fechas'
import { plural } from '../lib/texto'
import { estaAtrasado, estaHecho } from '../lib/agenda'
import {
  ESTADOS_PROYECTO,
  ESTADOS_TAREA,
  PRIORIDADES,
  type Actividad,
  type Entregable,
  type EstadoProyecto,
  type EstadoTarea,
  type Hito,
  type LineaNegocio,
  type ItemSemana,
  type Persona,
  type Prioridad,
  type Proyecto,
  type Tarea,
  type Entidad,
} from '../lib/types'
import { Avatar, Campo, Modal, SelectPersona, SelectProyecto, BotonConfirmar } from './ui'
import { useAvisar, verSemana, type Ir } from './Avisos'

/** Estructura común: modal + formulario + botones Guardar / Eliminar. */
function Formulario({
  titulo,
  onCerrar,
  onGuardar,
  onEliminar,
  children,
  ancho,
  textoGuardar = 'Guardar',
  eliminarDirecto = false,
  preguntaEliminar = '¿Eliminar?',
}: {
  titulo: string
  onCerrar: () => void
  onGuardar: () => void
  onEliminar?: () => void
  /** Sin la pregunta "¿Eliminar?": solo para lo liviano (tareas y pendientes), que se deshace desde el aviso. Los
   *  registros del proyecto (hitos, entregables, actividades) preguntan igual, aunque también tengan Deshacer. */
  eliminarDirecto?: boolean
  /** La pregunta al eliminar, para que diga qué se borra (por ejemplo, "¿Eliminar este hito?"). */
  preguntaEliminar?: string
  children: ReactNode
  ancho?: string
  textoGuardar?: string
}) {
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    onGuardar()
    onCerrar()
  }
  return (
    <Modal titulo={titulo} abierto onCerrar={onCerrar} ancho={ancho}>
      <form onSubmit={enviar} className="space-y-3">
        {children}
        <div className="flex items-center justify-between pt-2">
          {onEliminar && eliminarDirecto ? (
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                onEliminar()
                onCerrar()
              }}
            >
              Eliminar
            </button>
          ) : onEliminar ? (
            <BotonConfirmar
              pregunta={preguntaEliminar}
              onConfirmar={() => {
                onEliminar()
                onCerrar()
              }}
            >
              Eliminar
            </BotonConfirmar>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onCerrar}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {textoGuardar}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

/**
 * Guarda una tarea, hito, entregable o actividad y avisa con Deshacer. Al editar, Deshacer vuelve a lo que había;
 * al crear, lo borra. Si cambió el responsable, el aviso dice a qué tarjeta de Semana pasó; si la fecha cambió
 * de semana, en qué semana quedó, para que el ítem no desaparezca de la vista sin explicación.
 */
/** Prefijo de la data-clave de cada tipo en la agenda (ver `agendaSemana`). */
const PREFIJO_CLAVE = { tareas: 't', entregables: 'e', actividades: 'a', hitos: 'h' } as const

/** "la semana 52", con el año si no es el actual. */
const laSemana = (fecha: string) => `la semana ${numeroSemana(fecha)}${anioSemana(fecha) !== anioSemana(hoy()) ? ` de ${anioSemana(fecha)}` : ''}`
/** Adónde vuelve un ítem reasignado, al deshacer. */
const vuelveA = (p: Persona | undefined) => (p ? `vuelve a la tarjeta de ${p.nombre.split(' ')[0]}` : 'queda sin responsable')

function useGuardarConAviso() {
  const { guardar, borrar } = useStore()
  const { persona } = useLookups()
  const avisar = useAvisar()
  return <C extends 'tareas' | 'entregables' | 'actividades' | 'hitos'>(
    col: C,
    textos: { guardado: string; agregado: string },
    antes: Entidad<C> | undefined,
    despues: Entidad<C>,
    nombre: string,
    responsable?: { antes: string | null | undefined; despues: string | null },
    fecha?: { antes: string | null | undefined; despues: string | null; verbo?: string; sinFecha?: string },
  ) => {
    guardar(col, despues)
    if (!antes) return avisar(`${textos.agregado}: ${nombre}`, () => borrar(col, despues.id))
    const partes: string[] = []
    // Lo mismo, al revés, para la confirmación al deshacer: adónde vuelve.
    const vuelta: string[] = []
    let ir: Ir | undefined
    if (fecha && fecha.antes !== fecha.despues) {
      // Lo atrasado no está en la semana de su fecha sino en la actual: decir "está en la semana 49" mandaba a otra parte
      // con el ítem a la vista.
      const eraAtraso = estaAtrasado(fecha.antes, estaHecho(antes))
      const esAtraso = estaAtrasado(fecha.despues, estaHecho(despues))
      const sigueAtrasado = eraAtraso && esAtraso
      if (sigueAtrasado) {
        // Sigue donde estaba: no hay nada que explicar.
      } else if (eraAtraso) vuelta.push('vuelve a contar como atraso')
      else if (!fecha.antes) vuelta.push(col === 'hitos' ? 'vuelve a «Hitos de gestión sin fecha»' : 'vuelve a quedar sin fecha')
      else if (!fecha.despues || lunesDe(fecha.antes) !== lunesDe(fecha.despues)) vuelta.push(`vuelve a ${fecha.verbo ? 'terminar en ' : ''}${laSemana(fecha.antes)}`)
      if (sigueAtrasado) {
        // Nada que decir.
      } else if (esAtraso) {
        partes.push('cuenta como atraso y se ve en la semana actual')
        ir = verSemana(hoy(), PREFIJO_CLAVE[col] + despues.id)
      } else if (!fecha.despues) partes.push(fecha.sinFecha ?? 'ya no tiene fecha, así que no aparece en Semana')
      else if (!fecha.antes || lunesDe(fecha.antes) !== lunesDe(fecha.despues)) {
        ir = verSemana(fecha.despues, PREFIJO_CLAVE[col] + despues.id)
        partes.push(`${fecha.verbo ?? 'está'} en ${laSemana(fecha.despues)}`)
      }
    }
    if (responsable && responsable.antes !== responsable.despues) {
      const p = persona(responsable.despues)
      partes.push(p ? `pasó a la tarjeta de ${p.nombre.split(' ')[0]}` : 'quedó sin responsable')
      vuelta.push(vuelveA(persona(responsable.antes)))
    }
    const donde = partes.map((x) => ` · ${x}`).join('')
    avisar(`${textos.guardado}: ${nombre}${donde}`, () => guardar(col, antes, true), ir, {
      deshecho: vuelta.length ? `Deshecho: ${nombre} ${vuelta.join(' y ')}` : undefined,
    })
  }
}

/** "· PRY-001" para el título de un formulario de edición: desde Semana no siempre se sabe de qué proyecto es. */
function useCodigoProyecto(proyectoId: string) {
  const { proyecto } = useLookups()
  const pr = proyecto(proyectoId)
  return pr ? ` · ${pr.codigo || pr.nombre}` : ''
}

// Una columna en el teléfono: en dos, "General / sin proyecto" se cortaba.
const Fila2 = ({ children }: { children: ReactNode }) => <div className="grid gap-3 sm:grid-cols-2">{children}</div>

// ---------- Proyecto ----------

export function FormProyecto({ proyecto, onCerrar, onCreado }: { proyecto?: Proyecto; onCerrar: () => void; onCreado?: (id: string) => void }) {
  const { db, guardar, lineaFiltro } = useStore()
  const [nuevaLinea, setNuevaLinea] = useState<string | null>(db.lineas.length === 0 ? '' : null)
  const [p, setP] = useState<Proyecto>(
    proyecto ?? {
      id: nuevoId(),
      codigo: '',
      nombre: '',
      cliente: '',
      lineaId: lineaFiltro && db.lineas.some((l) => l.id === lineaFiltro) ? lineaFiltro : null,
      jefeId: null,
      consultoresIds: [],
      fechaInicio: hoy(),
      fechaFin: sumarDias(hoy(), 60),
      estado: 'planificacion',
      descripcion: '',
    },
  )
  const [conPlantilla, setConPlantilla] = useState(true)
  const set = <K extends keyof Proyecto>(k: K, v: Proyecto[K]) => setP((x) => ({ ...x, [k]: v }))
  const toggleConsultor = (id: string) =>
    set('consultoresIds', p.consultoresIds.includes(id) ? p.consultoresIds.filter((c) => c !== id) : [...p.consultoresIds, id])

  return (
    <Formulario
      titulo={proyecto ? 'Editar proyecto' : 'Nuevo proyecto'}
      onCerrar={onCerrar}
      ancho="max-w-2xl"
      onGuardar={() => {
        let lineaId = p.lineaId
        if (nuevaLinea !== null && nuevaLinea.trim()) {
          const l: LineaNegocio = { id: nuevoId(), nombre: nuevaLinea.trim(), color: COLORES[db.lineas.length % COLORES.length] }
          guardar('lineas', l)
          lineaId = l.id
        }
        guardar('proyectos', { ...p, lineaId })
        if (!proyecto && conPlantilla) hitosPlantilla(p.id, p.fechaInicio, p.fechaFin).forEach((h) => guardar('hitos', h))
        if (!proyecto) onCreado?.(p.id)
      }}
    >
      <div className="grid grid-cols-3 gap-3">
        <Campo label="Código">
          <input className="input" value={p.codigo} onChange={(e) => set('codigo', e.target.value)} placeholder="PRY-003" />
        </Campo>
        <Campo label="Nombre del proyecto" className="col-span-2" requerido>
          <input className="input" required autoFocus value={p.nombre} onChange={(e) => set('nombre', e.target.value)} />
        </Campo>
      </div>
      <Campo label="Línea de negocio" requerido>
        {nuevaLinea === null ? (
          <select
            className="input"
            required
            value={p.lineaId ?? ''}
            onChange={(e) => (e.target.value === '__nueva__' ? setNuevaLinea('') : set('lineaId', e.target.value || null))}
          >
            <option value="">Selecciona una línea…</option>
            {db.lineas.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
              </option>
            ))}
            <option value="__nueva__">+ Nueva línea de negocio…</option>
          </select>
        ) : (
          <div className="flex gap-2">
            <input
              className="input"
              required
              autoFocus={db.lineas.length > 0}
              placeholder="Nombre de la nueva línea de negocio"
              value={nuevaLinea}
              onChange={(e) => setNuevaLinea(e.target.value)}
            />
            {db.lineas.length > 0 && (
              <button type="button" className="btn-secondary shrink-0" onClick={() => setNuevaLinea(null)}>
                Elegir existente
              </button>
            )}
          </div>
        )}
      </Campo>
      <Fila2>
        <Campo label="Cliente">
          <input className="input" value={p.cliente} onChange={(e) => set('cliente', e.target.value)} />
        </Campo>
        <Campo label="Estado">
          <select className="input" value={p.estado} onChange={(e) => set('estado', e.target.value as EstadoProyecto)}>
            {Object.entries(ESTADOS_PROYECTO).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Campo>
      </Fila2>
      <Fila2>
        <Campo label="Fecha de inicio" requerido fecha={p.fechaInicio}>
          <input type="date" className="input" required value={p.fechaInicio} onChange={(e) => set('fechaInicio', e.target.value)} />
        </Campo>
        <Campo label="Fecha de término" requerido fecha={p.fechaFin}>
          <input type="date" className="input" required min={p.fechaInicio} value={p.fechaFin} onChange={(e) => set('fechaFin', e.target.value)} />
        </Campo>
      </Fila2>
      <Campo label="Jefe de proyecto">
        <SelectPersona value={p.jefeId} onChange={(v) => set('jefeId', v)} vacio="Sin jefe asignado" />
      </Campo>
      <div>
        <span className="label">Consultores participantes</span>
        {db.personas.length === 0 && <p className="text-sm text-slate-500">Primero agrega personas en la sección Equipo.</p>}
        <div className="flex flex-wrap gap-2">
          {db.personas
            .filter((x) => x.id !== p.jefeId)
            .map((x) => {
              const activo = p.consultoresIds.includes(x.id)
              return (
                <button
                  type="button"
                  key={x.id}
                  onClick={() => toggleConsultor(x.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border py-0.5 pr-3 pl-0.5 text-sm ${activo ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                >
                  <Avatar persona={x} />
                  {x.nombre}
                </button>
              )
            })}
        </div>
      </div>
      <Campo label="Descripción / notas">
        <textarea className="input" rows={3} value={p.descripcion} onChange={(e) => set('descripcion', e.target.value)} />
      </Campo>
      {!proyecto && (
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={conPlantilla} onChange={(e) => setConPlantilla(e.target.checked)} />
          Crear hitos de gestión estándar (kick off, ficha de inicio, PEP, OC, factura, cierre…)
        </label>
      )}
    </Formulario>
  )
}

// ---------- Hito ----------

/**
 * Marcar un hito de gestión como cumplido: pide la fecha real (viene con la de hoy, o la que ya tenía)
 * y, si aplica, el n° de OC o factura, que queda al comienzo de las notas. Con Enter se confirma.
 */
/** Qué se pide junto a la fecha, según el hito: n° de OC, n° de factura o una nota libre. */
function campoRespaldo(nombre: string) {
  if (/\bOC\b|orden de compra/i.test(nombre)) return { label: 'N° de OC (opcional)', ejemplo: 'Ej: OC 4500123' }
  if (/factura/i.test(nombre)) return { label: 'N° de factura (opcional)', ejemplo: 'Ej: Factura 1234' }
  return { label: 'Nota (opcional)', ejemplo: 'Ej: acta firmada por el cliente' }
}

export function FormCumplirHito({ hito, onCerrar }: { hito: Hito; onCerrar: () => void }) {
  const { guardar } = useStore()
  const { proyecto } = useLookups()
  const avisar = useAvisar()
  const [fecha, setFecha] = useState(hito.fechaReal ?? hoy())
  const [numero, setNumero] = useState('')
  const pr = proyecto(hito.proyectoId)
  const respaldo = campoRespaldo(hito.nombre)
  // La fecha planificada se ofrece con un clic si ya pasó: lo típico es registrar tarde algo que se cumplió a tiempo.
  const plan = hito.fechaPlan
  const ofrecerPlan = !!plan && plan <= hoy() && plan !== fecha
  const marcar = () => {
    const n = numero.trim()
    const notas = n && !hito.notas.includes(n) ? (hito.notas ? `${n} · ${hito.notas}` : n) : hito.notas
    guardar('hitos', { ...hito, cumplido: true, fechaReal: fecha || hoy(), notas })
    avisar(`Hito cumplido: ${hito.nombre}`, () => guardar('hitos', hito))
  }
  return (
    <Formulario titulo={`Marcar como cumplido: ${hito.nombre}`} onCerrar={onCerrar} onGuardar={marcar} textoGuardar="Marcar cumplido" ancho="max-w-md">
      <p className="-mt-1 text-sm text-slate-600">
        {pr ? [pr.codigo, pr.nombre].filter(Boolean).join(' · ') : 'Sin proyecto'}
        {plan && <span className="text-slate-500"> · planificado para el {fmt(plan, 'EEE d MMM')}</span>}
      </p>
      <div>
        <Campo label="Fecha en que se cumplió" requerido>
          <input type="date" className="input" required max={hoy()} value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </Campo>
        {/* Fuera de la etiqueta del campo, para que el botón no quede dentro de un <label>. */}
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
          {/* La fecha escrita evita confundir día y mes en el formato del navegador. */}
          {fecha && <span>{fmt(fecha, 'EEEE d MMM yyyy')}</span>}
          {ofrecerPlan && (
            <button type="button" onClick={() => setFecha(plan)} className="text-indigo-600 hover:underline">
              Se cumplió en la fecha planificada
            </button>
          )}
        </p>
      </div>
      <Campo label={respaldo.label}>
        <input className="input" autoFocus value={numero} onChange={(e) => setNumero(e.target.value)} placeholder={respaldo.ejemplo} />
      </Campo>
    </Formulario>
  )
}

export function FormHito({ hito, proyectoId, onCerrar }: { hito?: Hito; proyectoId: string; onCerrar: () => void }) {
  const { db, guardar, borrar } = useStore()
  const avisar = useAvisar()
  const guardarConAviso = useGuardarConAviso()
  const codigo = useCodigoProyecto(proyectoId)
  const [h, setH] = useState<Hito>(
    hito ?? {
      id: nuevoId(),
      proyectoId,
      nombre: '',
      fechaPlan: null,
      cumplido: false,
      fechaReal: null,
      notas: '',
      orden: db.hitos.filter((x) => x.proyectoId === proyectoId).length,
    },
  )
  const set = <K extends keyof Hito>(k: K, v: Hito[K]) => setH((x) => ({ ...x, [k]: v }))
  return (
    <Formulario
      titulo={hito ? `Editar hito${codigo}` : 'Nuevo hito'}
      onCerrar={onCerrar}
      onGuardar={() =>
        guardarConAviso('hitos', { guardado: 'Hito guardado', agregado: 'Hito agregado' }, hito, h, h.nombre, undefined, {
          antes: hito?.fechaPlan,
          despues: h.fechaPlan,
          sinFecha: 'quedó en «Hitos de gestión sin fecha»',
        })
      }
      onEliminar={
        hito
          ? () => {
              borrar('hitos', hito.id)
              avisar(`Hito eliminado: ${hito.nombre}`, () => guardar('hitos', hito))
            }
          : undefined
      }
      preguntaEliminar="¿Eliminar este hito?"
    >
      <Campo label="Hito" requerido>
        <input className="input" required autoFocus value={h.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej: Factura 2 (50%)" />
      </Campo>
      <Fila2>
        <Campo label="Fecha planificada" fecha={h.fechaPlan} atraso={estaAtrasado(h.fechaPlan, h.cumplido)}>
          <input type="date" className="input" value={h.fechaPlan ?? ''} onChange={(e) => set('fechaPlan', e.target.value || null)} />
        </Campo>
        <Campo label="Fecha real (cuando se cumplió)">
          <input
            type="date"
            className="input"
            value={h.fechaReal ?? ''}
            onChange={(e) => setH((x) => ({ ...x, fechaReal: e.target.value || null, cumplido: !!e.target.value }))}
          />
        </Campo>
      </Fila2>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={h.cumplido}
          // Al desmarcar se conserva la fecha real: si fue un error, se recupera al volver a marcar.
          onChange={(e) => setH((x) => ({ ...x, cumplido: e.target.checked, fechaReal: x.fechaReal ?? (e.target.checked ? hoy() : null) }))}
        />
        Cumplido
      </label>
      <Campo label="Notas (n° de OC, n° de factura, comentarios…)">
        <textarea className="input" rows={2} value={h.notas} onChange={(e) => set('notas', e.target.value)} />
      </Campo>
    </Formulario>
  )
}

// ---------- Entregable ----------

export function FormEntregable({ entregable, proyectoId, onCerrar }: { entregable?: Entregable; proyectoId: string; onCerrar: () => void }) {
  const { guardar, borrar } = useStore()
  const avisar = useAvisar()
  const guardarConAviso = useGuardarConAviso()
  const codigo = useCodigoProyecto(proyectoId)
  const [x, setX] = useState<Entregable>(
    entregable ?? { id: nuevoId(), proyectoId, nombre: '', fecha: sumarDias(hoy(), 7), responsableId: null, estado: 'pendiente', notas: '' },
  )
  const set = <K extends keyof Entregable>(k: K, v: Entregable[K]) => setX((o) => ({ ...o, [k]: v }))
  return (
    <Formulario
      titulo={entregable ? `Editar entregable${codigo}` : 'Nuevo entregable'}
      onCerrar={onCerrar}
      onGuardar={() =>
        guardarConAviso('entregables', { guardado: 'Entregable guardado', agregado: 'Entregable agregado' }, entregable, x, x.nombre, {
          antes: entregable?.responsableId,
          despues: x.responsableId,
        }, { antes: entregable?.fecha, despues: x.fecha })
      }
      onEliminar={
        entregable
          ? () => {
              borrar('entregables', entregable.id)
              avisar(`Entregable eliminado: ${entregable.nombre}`, () => guardar('entregables', entregable))
            }
          : undefined
      }
      preguntaEliminar="¿Eliminar este entregable?"
    >
      <Campo label="Entregable" requerido>
        <input className="input" required autoFocus value={x.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej: Informe de diagnóstico" />
      </Campo>
      <Fila2>
        <Campo label="Fecha de entrega" requerido fecha={x.fecha} atraso={estaAtrasado(x.fecha, x.estado === 'entregado')}>
          <input type="date" className="input" required value={x.fecha} onChange={(e) => set('fecha', e.target.value)} />
        </Campo>
        <Campo label="Responsable">
          <SelectPersona value={x.responsableId} onChange={(v) => set('responsableId', v)} />
        </Campo>
      </Fila2>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={x.estado === 'entregado'} onChange={(e) => set('estado', e.target.checked ? 'entregado' : 'pendiente')} />
        Entregado
      </label>
      <Campo label="Notas">
        <textarea className="input" rows={2} value={x.notas} onChange={(e) => set('notas', e.target.value)} />
      </Campo>
    </Formulario>
  )
}

// ---------- Actividad (barra de Gantt) ----------

export function FormActividad({ actividad, proyectoId, onCerrar }: { actividad?: Actividad; proyectoId: string; onCerrar: () => void }) {
  const { db, guardar, borrar } = useStore()
  const avisar = useAvisar()
  const guardarConAviso = useGuardarConAviso()
  const codigo = useCodigoProyecto(proyectoId)
  const proyecto = db.proyectos.find((p) => p.id === proyectoId)
  const [a, setA] = useState<Actividad>(
    actividad ?? {
      id: nuevoId(),
      proyectoId,
      nombre: '',
      inicio: proyecto?.fechaInicio ?? hoy(),
      fin: sumarDias(proyecto?.fechaInicio ?? hoy(), 13),
      responsableId: null,
      avance: 0,
      orden: db.actividades.filter((x) => x.proyectoId === proyectoId).length,
    },
  )
  const set = <K extends keyof Actividad>(k: K, v: Actividad[K]) => setA((o) => ({ ...o, [k]: v }))
  return (
    <Formulario
      titulo={actividad ? `Editar actividad${codigo}` : 'Nueva actividad de la Gantt'}
      onCerrar={onCerrar}
      onGuardar={() =>
        guardarConAviso('actividades', { guardado: 'Actividad guardada', agregado: 'Actividad agregada' }, actividad, a, a.nombre, {
          antes: actividad?.responsableId,
          despues: a.responsableId,
        }, { antes: actividad?.fin, despues: a.fin, verbo: 'termina' })
      }
      onEliminar={
        actividad
          ? () => {
              borrar('actividades', actividad.id)
              avisar(`Actividad eliminada: ${actividad.nombre}`, () => guardar('actividades', actividad))
            }
          : undefined
      }
      preguntaEliminar="¿Eliminar esta actividad?"
    >
      <Campo label="Actividad / fase" requerido>
        <input className="input" required autoFocus value={a.nombre} onChange={(e) => set('nombre', e.target.value)} />
      </Campo>
      <Fila2>
        <Campo label="Inicio" requerido fecha={a.inicio}>
          <input type="date" className="input" required value={a.inicio} onChange={(e) => set('inicio', e.target.value)} />
        </Campo>
        <Campo label="Fin" requerido fecha={a.fin} atraso={estaAtrasado(a.fin, a.avance >= 100)}>
          <input type="date" className="input" required min={a.inicio} value={a.fin} onChange={(e) => set('fin', e.target.value)} />
        </Campo>
      </Fila2>
      <Fila2>
        <Campo label="Responsable">
          <SelectPersona value={a.responsableId} onChange={(v) => set('responsableId', v)} />
        </Campo>
        <Campo label={`Avance: ${a.avance}%`}>
          <input type="range" min={0} max={100} step={5} className="w-full" value={a.avance} onChange={(e) => set('avance', Number(e.target.value))} />
        </Campo>
      </Fila2>
    </Formulario>
  )
}

// ---------- Tarea ----------

export function FormTarea({
  tarea,
  proyectoId,
  estadoInicial = 'por_hacer',
  onCerrar,
}: {
  tarea?: Tarea
  proyectoId: string
  estadoInicial?: EstadoTarea
  onCerrar: () => void
}) {
  const { db, guardar, borrar } = useStore()
  const avisar = useAvisar()
  const guardarConAviso = useGuardarConAviso()
  const codigo = useCodigoProyecto(proyectoId)
  const [t, setT] = useState<Tarea>(
    tarea ?? {
      id: nuevoId(),
      proyectoId,
      titulo: '',
      descripcion: '',
      responsableId: null,
      fechaEntrega: null,
      estado: estadoInicial,
      prioridad: 'media',
      orden: db.tareas.filter((x) => x.proyectoId === proyectoId).length,
    },
  )
  const set = <K extends keyof Tarea>(k: K, v: Tarea[K]) => setT((o) => ({ ...o, [k]: v }))
  return (
    <Formulario
      titulo={tarea ? `Editar tarea${codigo}` : 'Nueva tarea'}
      onCerrar={onCerrar}
      onGuardar={() =>
        guardarConAviso('tareas', { guardado: 'Tarea guardada', agregado: 'Tarea agregada' }, tarea, t, t.titulo, {
          antes: tarea?.responsableId,
          despues: t.responsableId,
        }, { antes: tarea?.fechaEntrega, despues: t.fechaEntrega })
      }
      onEliminar={
        tarea
          ? () => {
              borrar('tareas', tarea.id)
              avisar(`Tarea eliminada: ${tarea.titulo}`, () => guardar('tareas', tarea))
            }
          : undefined
      }
      eliminarDirecto
    >
      <Campo label="Tarea" requerido>
        <input className="input" required autoFocus value={t.titulo} onChange={(e) => set('titulo', e.target.value)} />
      </Campo>
      <Fila2>
        <Campo label="Responsable">
          <SelectPersona value={t.responsableId} onChange={(v) => set('responsableId', v)} />
        </Campo>
        <Campo label="Fecha de entrega" requerido fecha={t.fechaEntrega} atraso={estaAtrasado(t.fechaEntrega, t.estado === 'hecho')}>
          {/* Obligatoria: una tarea sin fecha no aparece en ninguna semana y se pierde de vista. */}
          <input type="date" className="input" required value={t.fechaEntrega ?? ''} onChange={(e) => set('fechaEntrega', e.target.value || null)} />
        </Campo>
      </Fila2>
      <Fila2>
        <Campo label="Estado">
          <select className="input" value={t.estado} onChange={(e) => set('estado', e.target.value as EstadoTarea)}>
            {Object.entries(ESTADOS_TAREA).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Campo>
        <Campo label="Prioridad">
          <select className="input" value={t.prioridad} onChange={(e) => set('prioridad', e.target.value as Prioridad)}>
            {Object.entries(PRIORIDADES).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Campo>
      </Fila2>
      <Campo label="Descripción">
        <textarea className="input" rows={3} value={t.descripcion} onChange={(e) => set('descripcion', e.target.value)} />
      </Campo>
    </Formulario>
  )
}

// ---------- Item semanal ----------

export function FormItemSemana({
  item,
  semana,
  personaId = null,
  proyectoId = null,
  vista,
  onCerrar,
}: {
  item?: ItemSemana
  semana: string
  personaId?: string | null
  proyectoId?: string | null
  /** Lo que muestra la pantalla de origen (persona de "Lo mío", o null para todo el equipo, y la semana): si lo
   *  guardado queda fuera, el aviso lo dice, para que no parezca que no se guardó. */
  vista?: {
    personaId: string | null
    lunes: string
    /** En Semana, mirando a una sola persona: su nombre y cómo volver a ver a todos. */
    filtro?: { nombre: string; quitar: () => void }
  }
  onCerrar: () => void
}) {
  const { db, guardar, borrar, lineaFiltro, setLineaFiltro } = useStore()
  const { persona, proyecto } = useLookups()
  const avisar = useAvisar()
  const [x, setX] = useState<ItemSemana>(item ?? { id: nuevoId(), semana, personaId, proyectoId, titulo: '', prioridad: 'media', hecho: false })
  const set = <K extends keyof ItemSemana>(k: K, v: ItemSemana[K]) => setX((o) => ({ ...o, [k]: v }))
  return (
    <Formulario
      titulo={item ? 'Editar pendiente de la semana' : `Agregar pendiente · semana ${numeroSemana(x.semana)}`}
      onCerrar={onCerrar}
      onGuardar={() => {
        guardar('itemsSemana', x)
        const quien = persona(x.personaId)?.nombre.split(' ')[0]
        let donde = ''
        // Al editar, solo si cambió de semana; al agregar, si no es la que se está mirando.
        const otraSemana = item ? lunesDe(x.semana) !== lunesDe(item.semana) : !!vista && x.semana !== vista.lunes
        let ir = otraSemana ? verSemana(x.semana, 'm' + x.id) : undefined
        // Con una línea de negocio elegida, lo que es de otra línea o no tiene proyecto no se ve: sin decirlo, parecía
        // que no se había guardado.
        const linea = db.lineas.find((l) => l.id === lineaFiltro)
        const ocultoPorLinea = !!linea && proyecto(x.proyectoId)?.lineaId !== linea.id
        if (otraSemana) donde = ` · está en ${laSemana(x.semana)}`
        const cual = `${quien ? `para ${quien}` : 'sin responsable'}: ${x.titulo}`
        const hecho = item ? `Pendiente guardado: ${x.titulo}` : `Pendiente agregado ${cual}`
        if (ocultoPorLinea) {
          const luego = hecho + donde
          donde += `${otraSemana ? ' y' : ' ·'} no se ve con el filtro «${linea.nombre}»`
          ir = { ...ir, texto: 'Ver todas las líneas', clave: 'm' + x.id, accion: () => {
            setLineaFiltro(null)
            if (x.personaId !== vista?.personaId) vista?.filtro?.quitar()
          }, luego }
        } else if (otraSemana) {
          // Ya dice dónde quedó; si además cambió de responsable, también.
          if (item && x.personaId !== item.personaId) donde += quien ? ` y pasó a la tarjeta de ${quien}` : ' y quedó sin responsable'
        } else if (vista?.filtro && x.personaId !== vista.personaId) {
          donde = ` · no se ve porque estás mirando solo a ${vista.filtro.nombre}`
          ir = { texto: 'Ver a todos', clave: 'm' + x.id, accion: vista.filtro.quitar, luego: hecho }
        } else if (vista?.personaId && x.personaId !== vista.personaId) donde = item ? ` · no se ve en Lo mío porque es ${quien ? `de ${quien}` : 'sin responsable'}` : ' · no se ve en Lo mío'
        // Reasignado en Semana: dice a qué tarjeta pasó, para que no parezca que desapareció.
        else if (item && x.personaId !== item.personaId) donde = quien ? ` · pasó a la tarjeta de ${quien}` : ' · quedó sin responsable'
        if (item) {
          const vuelta: string[] = []
          if (lunesDe(x.semana) !== lunesDe(item.semana)) vuelta.push(`vuelve a ${laSemana(item.semana)}`)
          if (x.personaId !== item.personaId) vuelta.push(vuelveA(persona(item.personaId)))
          avisar(hecho + donde, () => guardar('itemsSemana', item), ir, {
            deshecho: vuelta.length ? `Deshecho: ${item.titulo} ${vuelta.join(' y ')}` : undefined,
          })
        } else {
          avisar(hecho + donde, () => borrar('itemsSemana', x.id), ir, { deshecho: `Deshecho (pendiente agregado ${cual})` })
          // Si quedó en pantalla, se lleva a la vista y se resalta un momento, para que se vea dónde quedó.
          window.setTimeout(() => {
            const fila = document.querySelector<HTMLElement>(`[data-clave="m${x.id}"]`)
            if (!fila) return
            fila.scrollIntoView({ block: 'nearest' })
            fila.classList.add('recien-agregado')
            window.setTimeout(() => fila.classList.remove('recien-agregado'), 2000)
          }, 50)
        }
      }}
      onEliminar={
        item
          ? () => {
              borrar('itemsSemana', item.id)
              avisar(`Pendiente eliminado: ${item.titulo}`, () => guardar('itemsSemana', item))
            }
          : undefined
      }
      eliminarDirecto
    >
      <Campo label="¿Qué hay que hacer?" requerido>
        <input
          className="input"
          required
          // Un título de puros espacios no cuenta como escrito.
          pattern=".*\S.*"
          title="Escribe qué hay que hacer"
          autoFocus
          value={x.titulo}
          onChange={(e) => set('titulo', e.target.value)}
        />
      </Campo>
      <Fila2>
        <Campo label="Responsable">
          <SelectPersona value={x.personaId} onChange={(v) => set('personaId', v)} />
        </Campo>
        <Campo label="Proyecto">
          <SelectProyecto value={x.proyectoId} onChange={(v) => set('proyectoId', v)} vacio="General / sin proyecto" />
        </Campo>
      </Fila2>
      <Fila2>
        <Campo label="Prioridad">
          <select className="input" value={x.prioridad} onChange={(e) => set('prioridad', e.target.value as Prioridad)}>
            {Object.entries(PRIORIDADES).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Campo>
        <Campo label="Semana">
          {/* Cualquier día elegido se guarda como el lunes de su semana: un pendiente con otro día no aparecía en ninguna pantalla. */}
          <input type="date" className="input" value={x.semana} onChange={(e) => e.target.value && set('semana', lunesDe(e.target.value))} />
          <span className="mt-1 block text-xs text-slate-500">
            Semana {numeroSemana(x.semana)} · {fmtSemana(x.semana)}
          </span>
        </Campo>
      </Fila2>
      {/* Al crear no tiene sentido marcarlo como hecho: solo al editar. */}
      {item && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={x.hecho} onChange={(e) => set('hecho', e.target.checked)} />
          Hecho
        </label>
      )}
    </Formulario>
  )
}

// ---------- Persona ----------

// El primero es índigo 600 y no 500: con letra blanca, el 500 quedaba bajo el contraste mínimo en los avatares.
const COLORES = ['#4f46e5', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b']

export function FormPersona({ persona, onCerrar }: { persona?: Persona; onCerrar: () => void }) {
  const { db, guardar, borrar } = useStore()
  const [p, setP] = useState<Persona>(persona ?? { id: nuevoId(), nombre: '', rol: '', color: COLORES[db.personas.length % COLORES.length] })
  return (
    <Formulario
      titulo={persona ? 'Editar persona' : 'Agregar persona'}
      onCerrar={onCerrar}
      onGuardar={() => guardar('personas', p)}
      onEliminar={persona ? () => borrar('personas', p.id) : undefined}
    >
      <Campo label="Nombre" requerido>
        <input className="input" required autoFocus value={p.nombre} onChange={(e) => setP({ ...p, nombre: e.target.value })} />
      </Campo>
      <Campo label="Rol / cargo">
        <input className="input" value={p.rol} onChange={(e) => setP({ ...p, rol: e.target.value })} placeholder="Consultor, Jefe de proyecto…" />
      </Campo>
      <div>
        <span className="label">Color</span>
        <div className="flex gap-2">
          {COLORES.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setP({ ...p, color: c })}
              className={`h-6 w-6 rounded-full ${p.color === c ? 'ring-2 ring-slate-800 ring-offset-2' : ''}`}
              style={{ background: c }}
            />
          ))}
        </div>
      </div>
    </Formulario>
  )
}

// ---------- Líneas de negocio ----------

export function FormLineas({ onCerrar }: { onCerrar: () => void }) {
  const { db, guardar, borrar, lineaFiltro, setLineaFiltro } = useStore()
  const [nombre, setNombre] = useState('')

  const agregar = (e: FormEvent) => {
    e.preventDefault()
    if (!nombre.trim()) return
    guardar('lineas', { id: nuevoId(), nombre: nombre.trim(), color: COLORES[db.lineas.length % COLORES.length] })
    setNombre('')
  }

  const eliminar = (l: LineaNegocio) => {
    // Los proyectos de esa línea quedan sin línea asignada.
    db.proyectos.filter((p) => p.lineaId === l.id).forEach((p) => guardar('proyectos', { ...p, lineaId: null }))
    if (lineaFiltro === l.id) setLineaFiltro(null)
    borrar('lineas', l.id)
  }

  return (
    <Modal titulo="Líneas de negocio" abierto onCerrar={onCerrar}>
      <ul className="mb-4 divide-y divide-slate-100">
        {db.lineas.map((l) => {
          const n = db.proyectos.filter((p) => p.lineaId === l.id).length
          return (
            <li key={l.id} className="flex flex-wrap items-center gap-2 py-2">
              <div className="flex gap-1">
                {COLORES.slice(0, 6).map((c) => (
                  <button
                    key={c}
                    type="button"
                    title="Cambiar color"
                    onClick={() => guardar('lineas', { ...l, color: c })}
                    className={`h-4 w-4 rounded-full ${l.color === c ? 'ring-2 ring-slate-700 ring-offset-1' : ''}`}
                    style={{ background: c }}
                  />
                ))}
              </div>
              <input
                className="input min-w-0 flex-1"
                value={l.nombre}
                onChange={(e) => guardar('lineas', { ...l, nombre: e.target.value })}
                aria-label="Nombre de la línea"
              />
              <span className="w-20 text-xs text-slate-500">{plural(n, 'proyecto')}</span>
              <BotonConfirmar pregunta={n ? `¿Eliminar? ${n === 1 ? 'Un proyecto quedará' : `${n} proyectos quedarán`} sin línea` : '¿Eliminar?'} onConfirmar={() => eliminar(l)}>
                Eliminar
              </BotonConfirmar>
            </li>
          )
        })}
        {db.lineas.length === 0 && <li className="py-4 text-center text-sm text-slate-500">Aún no hay líneas de negocio.</li>}
      </ul>
      <form onSubmit={agregar} className="flex gap-2">
        <input className="input" placeholder="Nueva línea de negocio" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <button className="btn-primary shrink-0">Agregar</button>
      </form>
      <p className="mt-3 text-xs text-slate-500">Los cambios se guardan al momento.</p>
    </Modal>
  )
}
