/** TA-005 · Marco de la aplicación: barra lateral + contenido. */
import { API_ACTIVA } from '../api.js'
import { Boton } from '../componentes/UI.jsx'

const SECCIONES = [
  ['proyectos', 'Mis proyectos'],
  ['dashboard', 'Dashboard'],
  ['historial', 'Historial'],
  ['sistema', 'Sistema visual'],
]

export default function Shell({ ruta, email, onNavegar, onSalir, children }) {
  return (
    <div className="shell">
      <aside>
        <div className="brand">
          ◈ AgenteSeguimiento
          <small>Supervisión académica</small>
        </div>

        <nav aria-label="Navegación docente">
          {SECCIONES.map(([id, etiqueta]) => (
            <button
              key={id}
              aria-current={ruta === id ? 'page' : undefined}
              onClick={() => onNavegar(id)}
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
              onClick={() => onNavegar('cuenta')}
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

      <main>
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
