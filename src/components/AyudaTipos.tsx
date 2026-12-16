import { useState } from 'react'
import { CircleHelp } from 'lucide-react'
import { ETIQUETA_TIPO, type ItemAgenda } from '../lib/agenda'
import { COLOR_TIPO } from './Agenda'
import { Badge, Modal } from './ui'

/** Qué es cada tipo de ítem, en el orden en que aparecen en un proyecto. */
const TIPOS: { tipo: ItemAgenda['tipo']; que: string }[] = [
  { tipo: 'hito', que: 'Un paso de gestión del proyecto, como el kick off, la orden de compra o la factura. Aparece en la tarjeta del jefe de proyecto.' },
  { tipo: 'entregable', que: 'Lo que se le entrega al cliente en una fecha, como un informe.' },
  { tipo: 'actividad', que: 'Una barra de la Gantt, con inicio, fin y avance. Queda hecha al llegar a 100 %.' },
  { tipo: 'tarea', que: 'Un trabajo concreto del tablero de tareas del proyecto, con responsable y fecha de entrega.' },
  { tipo: 'manual', que: 'Algo que se agrega a mano para una semana, con o sin proyecto. No tiene día fijo.' },
]

/** El "?" junto al título de Semana: explica los tipos y las dos reglas que no se ven en la pantalla. */
export function AyudaTipos() {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <button
        onClick={() => setAbierto(true)}
        aria-haspopup="dialog"
        aria-label="Qué significa cada tipo"
        title="Qué significa cada tipo"
        className="-my-3 flex min-h-11 min-w-11 items-center justify-center self-center rounded text-slate-500 hover:text-indigo-600 sm:-my-1 sm:min-h-7 sm:min-w-7"
      >
        <CircleHelp size={16} aria-hidden />
      </button>
      <Modal titulo="Qué significa cada tipo" abierto={abierto} onCerrar={() => setAbierto(false)}>
        <dl className="space-y-3 text-sm">
          {TIPOS.map(({ tipo, que }) => (
            <div key={tipo} className="sm:grid sm:grid-cols-[6rem_1fr] sm:gap-x-3">
              <dt>
                <Badge color={COLOR_TIPO[tipo]}>{ETIQUETA_TIPO[tipo]}</Badge>
              </dt>
              <dd className="mt-1 text-slate-700 sm:mt-0">{que}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
          <p>
            <b className="font-medium">Atrasado:</b> su fecha ya pasó y no está hecho. Se ve siempre en la semana actual.
          </p>
          <p>
            <b className="font-medium">Pasar a la semana siguiente:</b> solo los pendientes. La fecha de lo demás es un compromiso del proyecto: para cambiarla, abre el ítem.
          </p>
        </div>
      </Modal>
    </>
  )
}
