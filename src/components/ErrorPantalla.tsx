import { Component, type ErrorInfo, type ReactNode } from 'react'

/**
 * Si una pantalla falla al mostrarse, en vez de dejar toda la app en blanco muestra un mensaje con salida
 * (Inicio o volver a cargar). Rodea solo el contenido: el menú sigue visible y usable.
 * `clave` (la ruta actual) lo reinicia al cambiar de pantalla, para que el error no siga a la persona.
 */
export class ErrorPantalla extends Component<{ children: ReactNode; clave?: string }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error al mostrar la pantalla', error, info.componentStack)
  }

  componentDidUpdate(prev: { clave?: string }) {
    if (this.state.error && prev.clave !== this.props.clave) this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="card mx-auto mt-12 max-w-md p-6 text-center">
        <h1 className="font-semibold">No pudimos mostrar esta pantalla</h1>
        <p className="mt-1 text-sm text-slate-600">
          Tus datos no se perdieron. Vuelve a Inicio o recarga la página. Si sigue pasando, avisa a quien administra la app.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <a href="#/" className="btn-secondary">
            Ir a Inicio
          </a>
          <button onClick={() => window.location.reload()} className="btn-primary">
            Volver a cargar
          </button>
        </div>
        <p className="mt-4 text-xs break-words text-slate-500">Detalle: {this.state.error.message}</p>
      </div>
    )
  }
}
