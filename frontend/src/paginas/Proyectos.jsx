/** HU-002 · Listado de proyectos académicos supervisados. */
import { useEffect, useRef, useState } from 'react'
import {
  Bell, CalendarDays, Eye, FolderClosed, FolderOpen, Laptop, LayoutGrid, List, Pencil, Plus, Power, Search,
  TrendingUp, TriangleAlert, Users,
} from 'lucide-react'
import { API_ACTIVA, obtenerHistorial } from '../api.js'
import { Ayuda, Barra, Boton, Encabezado, FranjaResumen, IconoCaja, Pill, Vacio, fechaCorta } from '../componentes/UI.jsx'
import { ChipFuente } from '../componentes/Marcas.jsx'
import { nombresIntegrantes } from '../datos/proyectos_api.js'
import { formatoIndicador } from '../datos/indicadores.js'
import { haceCuanto } from '../datos/fechas.js'
import { diaCorte } from '../datos/supervision_api.js'
import { FECHA_CORTE, SUPERVISION_DEMO } from '../datos/demo_supervision.js'

/**
 * Resultado de la última supervisión guardada del proyecto (GET /historial):
 * avance I1, alertas y la validación CP-17 de ese día. Solo con la API.
 */
/** Última supervisión de cada proyecto (GET /historial), compartida por la franja y las tarjetas. */
// En la maqueta, el «último corte» es el que calculó el motor real (TA-019) sobre el
// dataset de demostración; un proyecto sin dataset queda «sin supervisión».
function corteDemo(proyecto) {
  const sup = SUPERVISION_DEMO[proyecto.id]
  if (!sup) return { ultimo: null, total: 0 }
  return {
    ultimo: { fecha_corte: FECHA_CORTE, indicadores: sup.indicadores, total_alertas: sup.alertas.length, validacion: null },
    total: 1,
  }
}

function useCortes(proyectos) {
  const [cortes, setCortes] = useState({})
  const [intento, setIntento] = useState(0)
  const ids = proyectos.map(p => p.id).join(',')
  useEffect(() => {
    if (!API_ACTIVA) return undefined
    const control = new AbortController()
    for (const p of proyectos) {
      setCortes(c => ({ ...c, [p.id]: { cargando: true } }))
      obtenerHistorial(p.id, { senal: control.signal })
        .then(h => setCortes(c => ({ ...c, [p.id]: { ultimo: h.cortes[h.cortes.length - 1] ?? null, total: h.total_cortes } })))
        .catch(e => {
          if (e.name === 'AbortError') return
          // Un proyecto sin cortes puede responder 404: es el mismo caso que una lista vacía.
          setCortes(c => ({ ...c, [p.id]: e.estado === 404 ? { ultimo: null, total: 0 } : { error: true } }))
        })
    }
    return () => control.abort()
  }, [ids, intento]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!API_ACTIVA) return [Object.fromEntries(proyectos.map(p => [p.id, corteDemo(p)])), () => {}]
  return [cortes, () => setIntento(n => n + 1)]
}

function EstadoCorte({ proyecto, estado = { cargando: true }, onReintentar, onDashboard }) {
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
          <button type="button" className="enlace-boton" onClick={onReintentar}>Reintentar</button>
        </p>
      </div>
    )
  }

  const { ultimo, total } = estado
  if (!ultimo) {
    return (
      <div className="estado-corte">
        <p className="estado-corte-pie nota-info">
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
  const integrantes = nombresIntegrantes(proyecto.integrantes).length
  const validacion = ultimo.validacion?.resultado
  return (
    <div className="estado-corte">
      <dl className="estado-corte-datos" aria-label={`Última supervisión de ${proyecto.nombre}`}>
        <div>
          <dt>Avance (I1)</dt>
          <dd>
            {formatoIndicador('I1', ultimo.indicadores?.I1)}
            <Barra porcentaje={ultimo.indicadores?.I1 ?? 0} etiqueta={`Avance de ${proyecto.nombre}`} />
          </dd>
        </div>
        <div>
          <dt><Bell size={16} aria-hidden="true" />Alertas</dt>
          <dd><Pill tono={alertas > 0 ? 'bad' : 'ok'}>{alertas}</Pill></dd>
        </div>
        <div>
          <dt><Users size={16} aria-hidden="true" />Equipo</dt>
          <dd>{integrantes} {integrantes === 1 ? 'integrante' : 'integrantes'}</dd>
        </div>
      </dl>
      <p className="estado-corte-pie">
        <CalendarDays size={16} aria-hidden="true" />
        Último corte: {diaCorte(ultimo.fecha_corte)} ({haceCuanto(ultimo.fecha_corte.slice(0, 10))})
        {' '}· {total} {total === 1 ? 'corte guardado' : 'cortes guardados'}
        {' '}· CP-17:{' '}
        {validacion
          ? <Pill tono={validacion === 'PASS' ? 'ok' : 'bad'}>{validacion}</Pill>
          : 'sin ejecutar'}
        <Ayuda etiqueta="Última supervisión">
          {API_ACTIVA ? 'Datos del corte más reciente guardado en PostgreSQL:' : 'Corte calculado por el motor de reglas sobre el dataset de demostración:'} I1 es el porcentaje de tareas en
          «Listo», «Alertas» suma las reglas R1–R6 que se activaron y «CP-17» es la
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

const coincide = (p, texto) => {
  const t = texto.trim().toLowerCase()
  return !t || [p.nombre, p.curso, p.integrantes].some(v => String(v ?? '').toLowerCase().includes(t))
}

export default function Proyectos({ proyectos, onAbrir, onEditar, onNuevo, onAlternar, onDashboard }) {
  const [filtro, setFiltro] = useState('activos')
  const [busqueda, setBusqueda] = useState('')
  const [vista, setVista] = useState('cuadricula')
  const [confirmando, setConfirmando] = useState(null)
  const enFiltro = proyectos.filter(p => filtro === 'todos' || p.activo)
  const visibles = enFiltro.filter(p => coincide(p, busqueda))
  const [cortes, reintentar] = useCortes(enFiltro)

  // Cifras de la franja: solo datos reales del último corte de cada proyecto.
  const conCorte = enFiltro.map(p => cortes[p.id]?.ultimo).filter(Boolean)
  const avances = conCorte.map(c => c.indicadores?.I1).filter(v => typeof v === 'number')
  const franja = [
    { icono: FolderClosed, tono: 'azul', valor: enFiltro.filter(p => p.activo).length, etiqueta: 'Proyectos activos' },
    { icono: Users, tono: 'verde', valor: enFiltro.reduce((n, p) => n + nombresIntegrantes(p.integrantes).length, 0), etiqueta: 'Integrantes' },
  ]
  {
    const alertas = conCorte.reduce((n, c) => n + (c.total_alertas ?? 0), 0)
    franja.push(
      { icono: TriangleAlert, tono: 'naranja', valor: conCorte.length ? alertas : '—', etiqueta: 'Alertas abiertas', alerta: alertas > 0 },
      { icono: TrendingUp, tono: 'verde', valor: avances.length ? `${Math.round(avances.reduce((a, b) => a + b, 0) / avances.length)} %` : '—', etiqueta: 'Avance promedio' },
    )
  }

  const acciones = p => (
    <div className="acciones acciones-tarjeta">
      <Boton icono={Eye} onClick={() => onAbrir(p.id)}>Ver proyecto</Boton>
      <Boton variante="secundario" icono={Pencil} onClick={() => onEditar(p.id)}>
        Editar
      </Boton>
      <Boton
        variante="secundario"
        className="btn-texto"
        icono={Power}
        aria-expanded={p.activo ? confirmando === p.id : undefined}
        onClick={() => (p.activo ? setConfirmando(c => (c === p.id ? null : p.id)) : onAlternar(p.id))}
      >
        {p.activo ? 'Desactivar' : 'Reactivar'}
      </Boton>
    </div>
  )

  return (
    <>
      <Encabezado
        antetitulo="Mis proyectos"
        titulo="Mis proyectos"
        icono={FolderClosed}
        descripcion="Las fuentes y el avance de cada equipo. Los integrantes no reciben cuentas: solo se supervisa su evidencia."
        accion={<Boton icono={Plus} className="btn-grande" onClick={onNuevo}>Registrar proyecto</Boton>}
      />

      <div className="barra-filtros">
        <label className="filtro-proyectos">
          Mostrar
          <span className="campo-con-icono">
            <FolderOpen size={18} aria-hidden="true" />
            <select value={filtro} onChange={e => setFiltro(e.target.value)}>
              <option value="activos">Proyectos activos</option>
              <option value="todos">Todos los proyectos</option>
            </select>
          </span>
        </label>
        <label className="buscador">
          <span className="solo-lectores">Buscar proyecto</span>
          <span className="campo-con-icono">
            <Search size={18} aria-hidden="true" />
            <input type="search" value={busqueda} placeholder="Buscar proyecto, integrante o curso…"
              onChange={e => setBusqueda(e.target.value)} />
          </span>
        </label>
        <div className="vista-toggle" role="group" aria-label="Vista de los proyectos">
          <button type="button" aria-pressed={vista === 'cuadricula'} aria-label="Ver como tarjetas"
            onClick={() => setVista('cuadricula')}><LayoutGrid size={18} aria-hidden="true" /></button>
          <button type="button" aria-pressed={vista === 'lista'} aria-label="Ver como lista"
            onClick={() => setVista('lista')}><List size={18} aria-hidden="true" /></button>
        </div>
      </div>

      {enFiltro.length > 0 && <FranjaResumen items={franja} etiqueta="Resumen de los proyectos" />}

      {visibles.length === 0 ? (
        <Vacio
          titulo={busqueda ? 'Ningún proyecto coincide con la búsqueda' : proyectos.length ? 'No hay proyectos activos' : 'Todavía no registraste proyectos'}
          accion={<Boton icono={Plus} onClick={onNuevo}>Registrar proyecto</Boton>}
        >
          {busqueda
            ? 'Prueba con otro nombre, integrante o curso.'
            : proyectos.length
              ? 'Elige «Todos los proyectos» para ver los desactivados o registra uno nuevo.'
              : 'Registra el primero con su repositorio de GitHub y su página de Notion para empezar a supervisarlo.'}
        </Vacio>
      ) : vista === 'lista' ? (
        <div className="tabla-wrap" tabIndex={0} role="region" aria-label="Lista de proyectos">
          <table>
            <thead><tr><th>Proyecto</th><th>Periodo</th><th>Fuentes</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {visibles.map(p => (
                <tr key={p.id}>
                  <td><b>{p.nombre}</b><div className="small muted">{p.integrantes}</div></td>
                  <td className="small">{fechaCorta(p.inicio)} → {fechaCorta(p.fin)}</td>
                  <td><div className="acciones small"><ChipFuente fuente="github" /><ChipFuente fuente="notion" />{p.drive ? <ChipFuente fuente="drive" /> : null}</div></td>
                  <td><Pill tono={p.activo ? 'ok' : 'warn'}>{p.activo ? 'Activo' : 'Inactivo'}</Pill></td>
                  <td>{acciones(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid dos">
          {visibles.map((p, i) => (
            <article className="card tarjeta-proyecto" data-tono={i % 2 ? 'verde' : 'azul'} key={p.id}>
              <div className="head">
                <Pill tono={p.activo ? 'ok' : 'warn'}><span className="punto" aria-hidden="true" />{p.activo ? 'Activo' : 'Inactivo'}</Pill>
                <span className="chip-curso">{p.curso}</span>
              </div>

              <div className="tarjeta-titulo">
                <IconoCaja icono={i % 2 ? Users : Laptop} tono={i % 2 ? 'verde' : 'azul'} size={26} />
                <div>
                  <h2>{p.nombre}</h2>
                  <p className="muted">{p.integrantes}</p>
                </div>
              </div>
              <div className="acciones small meta-proyecto">
                <span className="con-icono"><CalendarDays size={16} aria-hidden="true" />{fechaCorta(p.inicio)} → {fechaCorta(p.fin)}</span>
                <ChipFuente fuente="github" />
                <ChipFuente fuente="notion" />
                {p.drive ? <ChipFuente fuente="drive" /> : null}
              </div>

              <EstadoCorte proyecto={p} estado={cortes[p.id]} onReintentar={reintentar} onDashboard={onDashboard} />

              {acciones(p)}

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
