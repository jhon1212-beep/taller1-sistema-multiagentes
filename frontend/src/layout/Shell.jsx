/** TA-005 · Marco de la aplicación: barra lateral + contenido. */
import { useEffect, useRef, useState } from 'react'
import { Bell, ChartColumn, ChevronDown, FolderClosed, GraduationCap, History, KeyRound, Layers, LogOut, Menu, X } from 'lucide-react'
import { API_ACTIVA } from '../api.js'
import { Iniciales } from '../componentes/UI.jsx'
import { MarcaApp } from '../componentes/Marcas.jsx'

const SECCIONES = [
  ['proyectos', 'Mis proyectos', FolderClosed],
  ['dashboard', 'Dashboard', ChartColumn],
  ['historial', 'Historial', History],
  ['sistema', 'Sistema visual', Layers],
]

export default function Shell({ ruta, email, estado, onNavegar, onSalir, children }) {
  // En teléfono y tableta el menú es un panel lateral que se abre con «Menú»;
  // mientras está abierto el contenido queda inerte, Escape lo cierra y el foco vuelve al botón.
  const [abierto, setAbierto] = useState(false)
  const botonMenu = useRef(null)
  const cajon = useRef(null)
  const ir = destino => {
    setAbierto(false)
    onNavegar(destino)
  }

  // Si la ventana pasa a escritorio con el panel abierto, se cierra para no dejar el contenido inerte.
  useEffect(() => {
    const escritorio = window.matchMedia?.('(min-width: 1024px)')
    if (!escritorio) return undefined
    const alCambiar = e => { if (e.matches) setAbierto(false) }
    escritorio.addEventListener('change', alCambiar)
    return () => escritorio.removeEventListener('change', alCambiar)
  }, [])

  useEffect(() => {
    if (!abierto) return undefined
    cajon.current?.querySelector('button')?.focus()
    const alTeclear = evento => {
      if (evento.key === 'Escape') {
        setAbierto(false)
        botonMenu.current?.focus()
        return
      }
      if (evento.key !== 'Tab' || !cajon.current) return
      const enfocables = [...cajon.current.querySelectorAll('button')]
      const primero = enfocables[0]
      const ultimo = enfocables[enfocables.length - 1]
      if (evento.shiftKey && document.activeElement === primero) { evento.preventDefault(); ultimo.focus() }
      else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primero.focus() }
    }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [abierto])

  const cerrar = () => {
    setAbierto(false)
    botonMenu.current?.focus()
  }

  return (
    <div className="shell" data-menu={abierto ? 'abierto' : 'cerrado'}>
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <aside data-abierto={abierto ? 'true' : 'false'}>
        <div className="aside-cab">
          <div className="brand">
            <MarcaApp size={30} />
            <span className="brand-texto">
              AgenteSeguimiento
              <small>Supervisión académica</small>
            </span>
          </div>
          <button
            ref={botonMenu}
            type="button"
            className="menu-boton"
            aria-label="Menú"
            aria-expanded={abierto}
            aria-controls="cajon-menu"
            onClick={() => setAbierto(a => !a)}
          >
            {abierto ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            <span aria-hidden="true">{abierto ? 'Cerrar' : 'Menú'}</span>
          </button>
        </div>

        <div className="cajon" id="cajon-menu" ref={cajon}>
        <nav id="menu-docente" aria-label="Navegación docente">
          {SECCIONES.map(([id, etiqueta, Icono]) => (
            <button
              key={id}
              aria-current={ruta === id ? 'page' : undefined}
              onClick={() => ir(id)}
            >
              <Icono size={20} strokeWidth={2} aria-hidden="true" />
              {etiqueta}
            </button>
          ))}
        </nav>

        <div className="perfil">
          <div className="perfil-cab">
            <span className="avatar-perfil" aria-hidden="true"><GraduationCap size={20} /></span>
            <div>
              <b>Cuenta docente</b>
              <small>{email}</small>
            </div>
          </div>
          {API_ACTIVA && (
            <button
              type="button"
              className="perfil-accion"
              aria-current={ruta === 'cuenta' ? 'page' : undefined}
              onClick={() => ir('cuenta')}
            >
              <KeyRound size={18} aria-hidden="true" />
              Cambiar contraseña
            </button>
          )}
          <button type="button" className="perfil-accion" onClick={onSalir}>
            <LogOut size={18} aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
        </div>
      </aside>
      {abierto && <div className="cajon-velo" aria-hidden="true" onClick={cerrar} />}

      <main id="contenido" tabIndex={-1} inert={abierto || undefined}>
        <div className="barra-superior no-imprimir">
          {estado}
          <button type="button" className="boton-icono" aria-label="Ver las alertas en el Dashboard"
            title="Alertas del Dashboard" onClick={() => onNavegar('dashboard')}>
            <Bell size={22} aria-hidden="true" />
          </button>
          <button type="button" className="avatar-docente" title={email} onClick={() => onNavegar('cuenta')}>
            <span className="solo-lectores">Cuenta docente</span>
            <Iniciales nombre={(email ?? '').split('@')[0].replace(/[._-]+/g, ' ')} />
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        </div>
        {children}
        <div className="pie">
          {API_ACTIVA
            ? 'Conectado al servidor · Datos reales de la API y de PostgreSQL.'
            : 'Maqueta con datos de demostración · Las acciones representan el flujo propuesto.'}
        </div>
      </main>
    </div>
  )
}
