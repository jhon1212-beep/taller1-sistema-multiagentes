/** HU-002 · Listado de proyectos académicos supervisados. */
import { useEffect, useRef, useState } from 'react'
import { API_ACTIVA, obtenerHistorial } from '../api.js'
import { Aviso, Ayuda, Boton, Encabezado, Pill, Vacio, fechaCorta } from '../componentes/UI.jsx'
import { formatoIndicador } from '../datos/indicadores.js'
import { haceCuanto } from '../datos/fechas.js'
import { diaCorte } from '../datos/supervision_api.js'

/**
 * Resultado de la última supervisión guardada del proyecto (GET /historial):
 * avance I1, alertas y la validación CP-17 de ese día. Solo con la API.
 */
function EstadoCorte({ proyecto, onDashboard }) {
  const [estado, setEstado] = useState({ cargando: true })
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const control = new AbortController()
    setEstado({ cargando: true })
    obtenerHistorial(proyecto.id, { senal: control.signal })
      .then(h => setEstado({ ultimo: h.cortes[h.cortes.length - 1] ?? null, total: h.total_cortes }))
      .catch(e => {
        if (e.name === 'AbortError') return
        // Un proyecto sin cortes puede responder 404: es el mismo caso que una lista vacía.
        setEstado(e.estado === 404 ? { ultimo: null, total: 0 } : { error: true })
      })
    return () => control.abort()
  }, [proyecto.id, intento])

  if (estado.cargando) {
    return (
      <div className="estado-corte" role="status">
        <span className="solo-lector">Cargando la última supervisión…</span>
        {[0, 1, 2].map(i => <div key={i} className="esq-linea" aria-hidden="true" />)}
      </div>
    )
  }

  if (estado.error) {
    return (
      <div className="estado-corte">
        <p className="estado-corte-pie">
          No se pudo leer la última supervisión.{' '}
          <button type="button" className="enlace-boton" onClick={() => setIntento(n => n + 1)}>Reintentar</button>
        </p>
      </div>
    )
  }

  const { ultimo, total } = estado
  if (!ultimo) {
    return (
      <div className="estado-corte">
        <p className="estado-corte-pie">
          Sin supervisión todavía. En el Dashboard eliges la fecha de corte y los agentes calculan
          los indicadores y las alertas.
          {proyecto.activo && onDashboard && (
            <>
              {' '}
              <button type="button" className="enlace-boton" onClick={() => onDashboard(proyecto.id)}>
                Ir al Dashboard
              </button>
            </>
          )}
        </p>
      </div>
    )
  }

  const alertas = ultimo.total_alertas
  const validacion = ultimo.validacion?.resultado
  return (
    <div className="estado-corte">
      <dl className="estado-corte-datos" aria-label={`Última supervisión de ${proyecto.nombre}`}>
        <div>
          <dt>Avance (I1)</dt>
          <dd>{formatoIndicador('I1', ultimo.indicadores?.I1)}</dd>
        </div>
        <div>
          <dt>Alertas</dt>
          <dd><Pill tono={alertas > 0 ? 'bad' : 'ok'}>{alertas}</Pill></dd>
        </div>
        <div>
          <dt>CP-17 del día</dt>
          <dd>
            {validacion
              ? <Pill tono={validacion === 'PASS' ? 'ok' : 'bad'}>{validacion}</Pill>
              : <span className="muted">Sin ejecutar</span>}
          </dd>
        </div>
      </dl>
      <p className="estado-corte-pie">
        Último corte: {diaCorte(ultimo.fecha_corte)} ({haceCuanto(ultimo.fecha_corte.slice(0, 10))})
        {' '}· {total} {total === 1 ? 'corte guardado' : 'cortes guardados'}
        <Ayuda etiqueta="Última supervisión">
          Datos del corte más reciente guardado en PostgreSQL: I1 es el porcentaje de tareas en
          «Listo», «Alertas» suma las reglas R1–R5 que se activaron y «CP-17 del día» es la
          verificación de la URL pública ejecutada ese mismo día, si la hubo.
        </Ayuda>
      </p>
    </div>
  )
}

/** Confirmación en línea antes de desactivar: el proyecto sale de la lista de activos. */
function ConfirmarDesactivar({ proyecto, onConfirmar, onCancelar }) {
  const cancelar = useRef(null)
  useEffect(() => { cancelar.current?.focus() }, [])
  return (
    <div className="confirmar" role="group" aria-label={`Confirmar desactivación de ${proyecto.nombre}`}>
      <p>
        ¿Desactivar este proyecto? Deja de aparecer entre los activos y no se pueden ejecutar
        cortes nuevos. Sus cortes y evidencias se conservan y puedes reactivarlo cuando quieras.
      </p>
      <Boton variante="peligro" onClick={onConfirmar}>Sí, desactivar</Boton>
      <Boton variante="secundario" ref={cancelar} onClick={onCancelar}>Cancelar</Boton>
    </div>
  )
}

export default function Proyectos({ proyectos, onAbrir, onEditar, onNuevo, onAlternar, onDashboard }) {
  const [filtro, setFiltro] = useState('activos')
  const [confirmando, setConfirmando] = useState(null)
  const visibles = proyectos.filter(p => filtro === 'todos' || p.activo)

  return (
    <>
      <Encabezado
        antetitulo="Mis proyectos / Listado"
        titulo="Mis proyectos"
        descripcion="Organiza las fuentes y supervisa el avance de cada equipo."
        accion={<Boton onClick={onNuevo}>+ Registrar proyecto</Boton>}
      />

      <Aviso>
        Los integrantes forman parte del equipo supervisado. No se crean cuentas ni accesos
        para ellos.
      </Aviso>

      <label style={{ maxWidth: '260px' }}>
        Mostrar
        <select value={filtro} onChange={e => setFiltro(e.target.value)}>
          <option value="activos">Proyectos activos</option>
          <option value="todos">Todos los proyectos</option>
        </select>
      </label>

      {visibles.length === 0 ? (
        <Vacio
          titulo={proyectos.length ? 'No hay proyectos activos' : 'Todavía no registraste proyectos'}
          accion={<Boton onClick={onNuevo}>+ Registrar proyecto</Boton>}
        >
          {proyectos.length
            ? 'Elige «Todos los proyectos» para ver los desactivados o registra uno nuevo.'
            : 'Registra el primero con su repositorio de GitHub y su página de Notion para empezar a supervisarlo.'}
        </Vacio>
      ) : (
        <div className="grid dos">
          {visibles.map(p => (
            <article className="card" key={p.id}>
              <div className="head">
                <Pill tono={p.activo ? 'ok' : 'warn'}>{p.activo ? 'Activo' : 'Inactivo'}</Pill>
                <span className="small muted">{p.curso}</span>
              </div>

              <h2>{p.nombre}</h2>
              <p className="muted">{p.integrantes}</p>
              <p className="small">
                {fechaCorta(p.inicio)} → {fechaCorta(p.fin)}
              </p>

              <div className="acciones small">
                <Pill>GitHub</Pill>
                <Pill>Notion</Pill>
                {p.drive ? <Pill>Google Drive</Pill> : null}
              </div>

              {API_ACTIVA && <EstadoCorte proyecto={p} onDashboard={onDashboard} />}

              <div className="acciones" style={{ marginTop: 'var(--sp-4)' }}>
                <Boton onClick={() => onAbrir(p.id)}>Ver proyecto</Boton>
                <Boton variante="secundario" onClick={() => onEditar(p.id)}>
                  Editar
                </Boton>
                <Boton
                  variante="secundario"
                  aria-expanded={p.activo ? confirmando === p.id : undefined}
                  onClick={() => (p.activo ? setConfirmando(c => (c === p.id ? null : p.id)) : onAlternar(p.id))}
                >
                  {p.activo ? 'Desactivar' : 'Reactivar'}
                </Boton>
              </div>

              {p.activo && confirmando === p.id && (
                <ConfirmarDesactivar
                  proyecto={p}
                  onConfirmar={() => { setConfirmando(null); onAlternar(p.id) }}
                  onCancelar={() => setConfirmando(null)}
                />
              )}
            </article>
          ))}
        </div>
      )}
    </>
  )
}
