/** TA-005 · Marco de la aplicación: barra lateral + contenido. */
import { useState } from 'react'
import { API_ACTIVA } from '../api.js'
import { Boton } from '../componentes/UI.jsx'

const SECCIONES = [
  ['proyectos', 'Mis proyectos'],
  ['dashboard', 'Dashboard'],
  ['historial', 'Historial'],
  ['sistema', 'Sistema visual'],
]

export default function Shell({ ruta, email, onNavegar, onSalir, children }) {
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
            <span className="brand-marca" aria-hidden="true" />
            AgenteSeguimiento
            <small>Supervisión académica</small>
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
          {SECCIONES.map(([id, etiqueta]) => (
            <button
              key={id}
              aria-current={ruta === id ? 'page' : undefined}
              onClick={() => ir(id)}
            >
              {etiqueta}
            </button>
          ))}
        </nav>

        <div className="perfil">
          <b>Cuenta docente</b>
          <small>{email}</small>
          {API_ACTIVA && (
            <Boton
              variante="secundario"
              aria-current={ruta === 'cuenta' ? 'page' : undefined}
              onClick={() => ir('cuenta')}
              style={{ marginTop: 'var(--sp-4)' }}
            >
              Cambiar contraseña
            </Boton>
          )}
          <Boton variante="secundario" onClick={onSalir} style={{ marginTop: 'var(--sp-2)' }}>
            Cerrar sesión
          </Boton>
        </div>
      </aside>

      <main id="contenido" tabIndex={-1}>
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
