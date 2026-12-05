/** TA-005 · Marco de la aplicación: barra lateral + contenido. */
import { useState } from 'react'
import { Bell, ChartColumn, ChevronDown, FolderClosed, GraduationCap, History, KeyRound, Layers, LogOut } from 'lucide-react'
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
  // En el teléfono el menú se pliega bajo el botón «Menú»; en escritorio siempre se ve.
  const [abierto, setAbierto] = useState(false)
  const ir = destino => {
    setAbierto(false)
    onNavegar(destino)
  }

  return (
    <div className="shell">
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
            type="button"
            className="menu-boton"
            aria-expanded={abierto}
            aria-controls="menu-docente"
            onClick={() => setAbierto(a => !a)}
          >
            {abierto ? 'Cerrar menú' : 'Menú'}
          </button>
        </div>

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
      </aside>

      <main id="contenido" tabIndex={-1}>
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
