import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { reiniciarDemo } from './lib/backend'
import { HERRAMIENTAS } from './lib/herramientas'
import Herramienta from './pages/Herramienta'
import { useStore } from './lib/store'
import { BotonConfirmar } from './components/ui'
import { MiCuenta } from './components/Login'
import { FormLineas } from './components/formularios'
import { ErrorPantalla } from './components/ErrorPantalla'
import { useEffect, useState } from 'react'
import { CalendarDays, ChartGantt, ExternalLink, FolderOpen, House, Menu, Settings, Users, X, type LucideIcon } from 'lucide-react'
import Equipo from './pages/Equipo'
import GanttGeneral from './pages/GanttGeneral'
import Inicio from './pages/Inicio'
import ProyectoDetalle from './pages/ProyectoDetalle'
import Proyectos from './pages/Proyectos'
import Semana from './pages/Semana'

const MENU: [string, string, LucideIcon][] = [
  ['/', 'Inicio', House],
  ['/semana', 'Semana', CalendarDays],
  ['/gantt', 'Gantt general', ChartGantt],
  ['/proyectos', 'Proyectos', FolderOpen],
  ['/equipo', 'Equipo', Users],
]

const claseEnlace = (activo: boolean) =>
  `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm whitespace-nowrap ${activo ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`

export default function App() {
  const { db, cargando, cargado, error, reintentar, backend, lineaFiltro, setLineaFiltro } = useStore()
  const [gestionLineas, setGestionLineas] = useState(false)
  // En el teléfono el menú se abre con un botón y se cierra al elegir una sección.
  const [menuAbierto, setMenuAbierto] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setMenuAbierto(false), [pathname])
  // Las herramientas no usan los datos de Gestión: no esperan la carga ni muestran el filtro de línea.
  const enHerramienta = pathname.startsWith('/herramientas/')
  const lineaActiva = enHerramienta ? undefined : db.lineas.find((l) => l.id === lineaFiltro)

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="sticky top-0 z-40 flex shrink-0 flex-col border-b border-slate-200 bg-white md:h-screen md:w-56 md:border-r md:border-b-0">
        <div className="flex items-center justify-between px-4 py-3 md:py-4">
          <span className="text-lg font-bold text-indigo-700">Gestión de Proyectos</span>
          <button
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setMenuAbierto((v) => !v)}
            aria-expanded={menuAbierto}
            aria-controls="menu-principal"
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          >
            {menuAbierto ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        <div
          id="menu-principal"
          className={`${menuAbierto ? 'flex' : 'hidden'} max-h-[calc(100dvh-3.5rem)] flex-1 flex-col overflow-y-auto md:flex md:max-h-none`}
        >
        <div className="px-3 pb-3">
          <label htmlFor="filtro-linea" className="label">
            Línea de negocio
          </label>
          <div className="flex gap-1">
            <select
              id="filtro-linea"
              className="input"
              value={lineaActiva?.id ?? ''}
              onChange={(e) => setLineaFiltro(e.target.value || null)}
              style={lineaActiva ? { borderColor: lineaActiva.color, boxShadow: `inset 4px 0 0 ${lineaActiva.color}` } : undefined}
            >
              <option value="">Todas las líneas</option>
              {db.lineas.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nombre}
                </option>
              ))}
            </select>
            <button
              className="btn-secondary shrink-0 px-2"
              title="Administrar líneas de negocio"
              aria-label="Administrar líneas de negocio"
              onClick={() => setGestionLineas(true)}
            >
              <Settings size={16} />
            </button>
          </div>
        </div>
        <nav className="flex flex-col gap-1 px-2 pb-2 md:pb-0" aria-label="Menú principal">
          {MENU.map(([to, label, Icono]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => claseEnlace(isActive)}>
              <Icono size={17} aria-hidden />
              {label}
            </NavLink>
          ))}
          <p className="label px-3 pt-4">Herramientas</p>
          {HERRAMIENTAS.map((h) =>
            h.tipo === 'embebida' ? (
              <NavLink key={h.slug} to={`/herramientas/${h.slug}`} title={h.descripcion} className={({ isActive }) => claseEnlace(isActive)}>
                <h.icono size={17} aria-hidden />
                {h.nombre}
              </NavLink>
            ) : (
              <a key={h.slug} href={h.url} target="_blank" rel="noopener" title={h.descripcion} className={claseEnlace(false)}>
                <h.icono size={17} aria-hidden />
                {h.nombre}
                <ExternalLink size={13} className="text-slate-500" aria-label="(se abre en otra pestaña)" />
              </a>
            ),
          )}
        </nav>
        <div className="mt-auto px-4 pt-2 pb-3 text-xs text-slate-500 md:p-4">
          {backend.tipo === 'local' ? (
            <>
              <p>Modo demo: los datos se guardan solo en este navegador.</p>
              <div className="mt-1">
                <BotonConfirmar
                  className="underline hover:text-slate-600"
                  pregunta="¿Borrar tus cambios?"
                  onConfirmar={() => {
                    reiniciarDemo()
                    location.reload()
                  }}
                >
                  Reiniciar datos de ejemplo
                </BotonConfirmar>
              </div>
            </>
          ) : (
            <>
              <p>Datos compartidos (Supabase).</p>
              <MiCuenta />
            </>
          )}
        </div>
        </div>
      </aside>

      {/* Espacio al pie en el teléfono: el aviso con Deshacer tapaba lo último de la página. */}
      <main className="min-w-0 flex-1 p-4 pb-24 md:p-6">
        {lineaActiva && (
          <div className="mb-4 flex items-center gap-2 rounded-md px-3 py-2 text-sm" style={{ background: lineaActiva.color + '1a' }}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: lineaActiva.color }} />
            Mostrando solo la línea <b>{lineaActiva.nombre}</b>
            <button className="ml-auto text-xs text-slate-600 underline hover:text-slate-900" onClick={() => setLineaFiltro(null)}>
              Ver todas
            </button>
          </div>
        )}
        {error && cargado && !enHerramienta && (
          <div role="alert" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {/* Solo la carga: lo que no se pudo guardar se dice en el aviso del pie, con Reintentar. */}
            <span>No se pudieron actualizar los datos. Puede que lo que ves no esté al día.</span>
            <button onClick={reintentar} className="font-medium underline hover:text-red-900">
              Volver a cargar
            </button>
            <span className="w-full text-xs text-red-600">Detalle: {error}</span>
          </div>
        )}
        <ErrorPantalla clave={pathname}>
        {enHerramienta ? (
          <Routes>
            <Route path="/herramientas/:slug" element={<Herramienta />} />
          </Routes>
        ) : cargando ? (
          <p className="py-20 text-center text-slate-500">Cargando…</p>
        ) : error && !cargado ? (
          // Sin datos cargados no se muestra ninguna pantalla: dirían "nada atrasado" cuando en realidad no se sabe.
          <div role="alert" className="card mx-auto mt-12 max-w-md p-6 text-center">
            <h1 className="font-semibold">No pudimos cargar los proyectos</h1>
            <p className="mt-1 text-sm text-slate-600">Revisa tu conexión a internet e inténtalo de nuevo. Si sigue fallando, avisa a quien administra la app.</p>
            <button onClick={reintentar} className="btn-primary mt-4">
              Reintentar
            </button>
            <p className="mt-4 text-xs break-words text-slate-500">Detalle: {error}</p>
          </div>
        ) : (
          <Routes>
            <Route path="/" element={<Inicio />} />
            <Route path="/semana" element={<Semana />} />
            <Route path="/gantt" element={<GanttGeneral />} />
            <Route path="/proyectos" element={<Proyectos />} />
            <Route path="/proyectos/:id" element={<ProyectoDetalle />} />
            <Route path="/equipo" element={<Equipo />} />
          </Routes>
        )}
        </ErrorPantalla>
      </main>
      {gestionLineas && <FormLineas onCerrar={() => setGestionLineas(false)} />}
    </div>
  )
}
