/**
 * TA-040 · Dashboard conectado a la API real de supervisión (TA-022).
 *
 * HU-006 · I1–I4 del corte elegido, con su fórmula y la fecha de corte.
 * HU-007 · Alertas R1–R5 del mismo corte, cada una con su evidencia de origen.
 * TA-020 · Estado de GitHub, Notion y Google Drive y espacio de validación (CP-17).
 *
 * «Ejecutar supervisión» llama a POST /proyectos/{id}/consolidacion: el backend
 * corre el grafo de agentes, guarda el corte en PostgreSQL y devuelve el
 * consolidado. Después se vuelven a leer indicadores, alertas e historial.
 */
import { useCallback, useEffect, useState } from 'react'
import { Activity, CalendarX, ChartColumn, CircleCheck, Clock, ExternalLink } from 'lucide-react'
import { LogoFuente } from '../componentes/Marcas.jsx'
import {
  ejecutarConsolidacion, obtenerAlertas, obtenerHistorial, obtenerIndicadores, obtenerValidaciones,
} from '../api.js'
import {
  Aviso, Ayuda, Barra, Boton, Encabezado, ErrorReintentar, Esqueleto, Estadistica, FechaLima, Pill, Tendencia,
  TituloConAyuda,
} from '../componentes/UI.jsx'
import ListaAlertas from '../componentes/ListaAlertas.jsx'
import { INDICADORES, formatoIndicador } from '../datos/indicadores.js'
import {
  ESTADO_FUENTE, alertaDeApi, corteFinDeDia, diaCorte, duracion, errorFuente, hoyEnLima, mensajeError,
  textoCorte,
} from '../datos/supervision_api.js'

const FUENTES = [
  { id: 'github', nombre: 'GitHub', aporta: 'commits' },
  { id: 'notion', nombre: 'Notion', aporta: 'tareas' },
  { id: 'drive', nombre: 'Google Drive', aporta: 'documentos' },
]

/** Qué revisar cuando una fuente no se pudo leer en un corte. */
const QUE_HACER = {
  github: 'Revisa que el enlace sea el del repositorio y que el GITHUB_TOKEN del servidor esté vigente.',
  notion: 'Revisa que la base de datos esté compartida con la integración de Notion del servidor.',
  drive: 'Comparte la carpeta con la cuenta de servicio (la indica «Verificar acceso» de Drive en Editar proyecto). Si el equipo no usa Drive, borra ese enlace en Editar proyecto y deja de contarse como fuente.',
}

/** Cortes que se dibujan en la tendencia de cada indicador. */
const CORTES_TENDENCIA = 8

/** Línea con la evolución de un indicador hasta el corte mostrado. */
function TendenciaIndicador({ id, serie }) {
  const puntos = serie.filter(c => typeof c.indicadores?.[id] === 'number')
  if (puntos.length < 2) return null
  const descripcion = `Evolución de ${id} en los últimos ${puntos.length} cortes: ` +
    puntos.map(c => `${diaCorte(c.fecha_corte)} ${formatoIndicador(id, c.indicadores[id])}`).join('; ')
  return (
    <>
      <Tendencia valores={serie.map(c => c.indicadores?.[id] ?? null)} descripcion={descripcion} />
      <span className="tendencia-texto">Últimos {puntos.length} cortes</span>
    </>
  )
}

/** Por qué un indicador queda en «—» (no se inventa un valor). */
const SIN_VALOR = {
  I1: 'Sin valor: en esa fecha no había tareas de Notion registradas, o Notion no se pudo leer en este corte.',
  I2: 'Sin valor: en esa fecha no había tareas de Notion registradas, o Notion no se pudo leer en este corte.',
  I3: 'Sin valor: no se pudieron leer las tareas de Notion en este corte.',
  I4: 'Sin valor: ninguna fuente tenía evidencia con fecha anterior al corte.',
}

function AyudaIndicador({ id, valor, dia }) {
  return (
    <Ayuda id={`ayuda-${id}`} etiqueta={`${id} · ${INDICADORES[id].etiqueta}`}>
      <b>{INDICADORES[id].formula}</b>
      <br />
      {valor == null
        ? SIN_VALOR[id]
        : <>Valor guardado en el corte: {formatoIndicador(id, valor)}.</>}
      <br />
      Fecha de corte: {textoCorte(dia)}
    </Ayuda>
  )
}

/** Líneas de la traza a partir de la respuesta real de POST /consolidacion. */
function trazaDe(r) {
  const fuente = id => {
    const f = r.fuentes?.[id] ?? {}
    const nombre = FUENTES.find(x => x.id === id).nombre
    if (f.estado === 'ok') return `${nombre}: ${f.evidencias} evidencias · OK`
    if (f.estado === 'no_configurada') return `${nombre}: no configurada en el proyecto · se omite`
    return `${nombre}: ${f.error ? errorFuente(f.error) : 'fallo'} · fallo controlado`
  }
  const origenes = [...new Set((r.alertas ?? []).map(a => a.origen_explicacion))].join(', ') || '—'
  return [
    `Supervisor: corte ${r.fecha_corte} iniciado`,
    fuente('github'),
    fuente('notion'),
    fuente('drive'),
    `Motor de reglas: I1 ${formatoIndicador('I1', r.indicadores.I1)} · I2 ${formatoIndicador('I2', r.indicadores.I2)} · I3 ${r.indicadores.I3} · I4 ${formatoIndicador('I4', r.indicadores.I4)}`,
    `Explicación: ${r.alertas?.length ?? 0} alertas (origen: ${origenes})`,
    `PostgreSQL: ${r.guardado?.evidencias ?? 0} evidencias y ${r.guardado?.alertas ?? 0} alertas guardadas`,
    `Duración: grafo ${r.duracion_grafo_ms} ms · servicio ${r.duracion_servicio_ms} ms`,
  ]
}

export default function DashboardApi({ proyecto, onAlerta, onValidacion, onHistorial }) {
  const [cortes, setCortes] = useState([])
  const [historico, setHistorico] = useState([]) // cortes completos, del más antiguo al más reciente
  const [dia, setDia] = useState(null) // null = el corte más reciente
  const [datos, setDatos] = useState(null) // { indicadores, alertas } del corte mostrado
  const [estado, setEstado] = useState('cargando') // cargando | listo | sin_cortes | error
  const [error, setError] = useState('')
  const [nuevoCorte, setNuevoCorte] = useState(hoyEnLima)
  const [ejecutando, setEjecutando] = useState(false)
  const [ejecucion, setEjecucion] = useState(null) // última respuesta de /consolidacion
  const [validacion, setValidacion] = useState(undefined)

  const cargar = useCallback(async (diaPedido, senal) => {
    setEstado('cargando')
    setError('')
    try {
      // El historial va primero: si el proyecto aún no tiene cortes no se piden
      // indicadores ni alertas, porque responderían 404 y el navegador lo
      // registraría como error de consola (TA-039: 0 errores en la consola).
      const historial = await obtenerHistorial(proyecto.id, { senal })
      const dias = historial.cortes.map(c => c.fecha_corte)
      setCortes([...dias].reverse())
      setHistorico(historial.cortes)
      if (dias.length === 0 || (diaPedido && !dias.includes(diaPedido))) {
        setDatos(null)
        setEstado('sin_cortes')
        return
      }
      const [indicadores, alertas] = await Promise.all([
        obtenerIndicadores(proyecto.id, diaPedido, { senal }),
        obtenerAlertas(proyecto.id, diaPedido, { senal }),
      ])
      setDatos({
        indicadores,
        alertas: alertas.alertas.map(a => alertaDeApi(a, alertas.fecha_corte, proyecto)),
      })
      setEstado('listo')
    } catch (e) {
      if (e.name === 'AbortError') return
      if (e.estado === 404) {
        setDatos(null)
        setEstado('sin_cortes')
        return
      }
      setError(mensajeError(e, 'No se pudo leer la supervisión'))
      setEstado('error')
    }
  }, [proyecto])

  useEffect(() => {
    const control = new AbortController()
    cargar(dia ?? undefined, control.signal)
    return () => control.abort()
  }, [cargar, dia])

  // Espacio de validación funcional: último CP-17 registrado (HU-008).
  useEffect(() => {
    const control = new AbortController()
    setValidacion(undefined)
    obtenerValidaciones(proyecto.id, { senal: control.signal })
      .then(r => setValidacion(r.items[0] ?? null))
      .catch(e => { if (e.name !== 'AbortError') setValidacion(null) })
    return () => control.abort()
  }, [proyecto.id])

  // Al cambiar de proyecto se vuelve al corte más reciente.
  useEffect(() => { setDia(null); setEjecucion(null) }, [proyecto.id])

  async function ejecutar() {
    setEjecutando(true)
    setError('')
    try {
      const r = await ejecutarConsolidacion(proyecto.id, corteFinDeDia(nuevoCorte))
      setEjecucion(r)
      const diaNuevo = r.fecha_corte.slice(0, 10)
      if (dia === diaNuevo) cargar(diaNuevo)
      else setDia(diaNuevo)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo ejecutar la supervisión'))
    } finally {
      setEjecutando(false)
    }
  }

  const ind = datos?.indicadores
  const diaMostrado = ind?.fecha_corte
  const ejecucionDelCorte = ejecucion && ejecucion.fecha_corte.slice(0, 10) === diaMostrado ? ejecucion : null
  const estados = ind?.estado_fuentes ?? {}
  const disponibles = FUENTES.filter(f => estados[f.id] === 'ok').length
  const caidas = FUENTES.filter(f => estados[f.id] === 'fallo')
  // Drive es opcional: si el proyecto no la registró no cuenta en el total.
  const configuradas = FUENTES.filter(f => estados[f.id] !== 'no_configurada').length
  const serie = historico.filter(c => diaMostrado && c.fecha_corte.slice(0, 10) <= diaMostrado).slice(-CORTES_TENDENCIA)

  const accion = (
    <div className="acciones-corte">
      <label className="campo-corte">
        Fecha de corte
        <input
          type="date"
          value={nuevoCorte}
          max={hoyEnLima()}
          onChange={e => setNuevoCorte(e.target.value)}
          disabled={ejecutando}
        />
      </label>
      <Boton onClick={ejecutar} disabled={ejecutando || !proyecto.activo || !nuevoCorte}>
        {ejecutando ? 'Ejecutando agentes…' : 'Ejecutar supervisión'}
      </Boton>
    </div>
  )

  return (
    <>
      <Encabezado
        antetitulo="Dashboard / Resumen"
        titulo="Dashboard"
        icono={ChartColumn}
        descripcion={`Una vista consolidada de la evidencia y las alertas de ${proyecto.nombre}.`}
        accion={accion}
      />

      {!proyecto.activo && (
        <Aviso>Este proyecto está desactivado: se pueden consultar sus cortes, pero no ejecutar nuevos.</Aviso>
      )}

      {ejecutando && (
        <Aviso>
          Los agentes están leyendo GitHub, Notion y Google Drive. Si el servidor estaba en reposo,
          la primera respuesta puede tardar hasta un minuto.
        </Aviso>
      )}

      {error && (
        <ErrorReintentar
          titulo="No se pudo completar la operación"
          mensaje={error}
          onReintentar={estado === 'error' ? () => cargar(dia ?? undefined) : undefined}
        />
      )}

      {estado === 'cargando' && <Esqueleto etiqueta="Cargando el último corte del proyecto…" lineas={1} tarjetas={4} />}

      {estado === 'sin_cortes' && (
        <Aviso>
          Este proyecto todavía no tiene cortes guardados. Elige la fecha de corte y pulsa
          «Ejecutar supervisión» para que los agentes calculen sus indicadores y alertas.
        </Aviso>
      )}

      {estado === 'listo' && (
        <div className="aviso barra-corte">
          <span>
            Fecha de corte: <b>{textoCorte(diaMostrado)}</b>. Indicadores y alertas guardados en
            PostgreSQL por el motor de reglas.
          </span>
          {cortes.length > 1 && (
            <label className="campo-corte">
              Ver corte
              <select value={diaMostrado} onChange={e => setDia(e.target.value)}>
                {cortes.map(c => (
                  <option key={c} value={c}>{diaCorte(c)}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      {estado === 'listo' && caidas.length > 0 && (
        <Aviso tipo="error">
          <strong>
            No se pudo leer {caidas.map(f => f.nombre).join(' ni ')} en este corte.
          </strong>{' '}
          Los indicadores se calcularon con las demás fuentes.
          <ul className="lista-caidas">
            {caidas.map(f => {
              const detalle = ejecucionDelCorte?.fuentes?.[f.id]?.error
              return (
                <li key={f.id}>
                  <b>{f.nombre}:</b> {detalle ? `${errorFuente(detalle)}. ` : ''}{QUE_HACER[f.id]}
                </li>
              )
            })}
          </ul>
        </Aviso>
      )}

      <section aria-labelledby="dash-indicadores">
        <h2 id="dash-indicadores" className="seccion">Indicadores del proyecto</h2>
        {ind ? (
          <div className="grid cuatro">
            <Estadistica
              etiqueta={`${INDICADORES.I1.etiqueta} (I1)`}
              icono={CircleCheck}
              tono="verde"
              valor={formatoIndicador('I1', ind.indicadores.I1)}
              detalle="de las tareas de Notion están en «Listo»"
              ayuda={<AyudaIndicador id="I1" valor={ind.indicadores.I1} dia={diaMostrado} />}
            >
              <Barra porcentaje={ind.indicadores.I1 ?? 0} etiqueta="Indicador I1" />
              <TendenciaIndicador id="I1" serie={serie} />
            </Estadistica>
            <Estadistica
              etiqueta={`${INDICADORES.I2.etiqueta} (I2)`}
              icono={Clock}
              tono="azul"
              valor={formatoIndicador('I2', ind.indicadores.I2)}
              detalle="de las tareas aún no terminan (sin empezar o en curso)"
              ayuda={<AyudaIndicador id="I2" valor={ind.indicadores.I2} dia={diaMostrado} />}
            >
              <TendenciaIndicador id="I2" serie={serie} />
            </Estadistica>
            <Estadistica
              etiqueta={`${INDICADORES.I3.etiqueta} (I3)`}
              icono={CalendarX}
              tono="rojo"
              valor={formatoIndicador('I3', ind.indicadores.I3)}
              detalle="tareas pasaron su fecha límite sin terminar"
              ayuda={<AyudaIndicador id="I3" valor={ind.indicadores.I3} dia={diaMostrado} />}
            >
              <TendenciaIndicador id="I3" serie={serie} />
            </Estadistica>
            <Estadistica
              etiqueta={`${INDICADORES.I4.etiqueta} (I4)`}
              icono={Activity}
              tono="violeta"
              valor={formatoIndicador('I4', ind.indicadores.I4)}
              detalle="días desde la última evidencia en GitHub, Notion o Drive"
              ayuda={<AyudaIndicador id="I4" valor={ind.indicadores.I4} dia={diaMostrado} />}
            >
              <TendenciaIndicador id="I4" serie={serie} />
            </Estadistica>
          </div>
        ) : estado === 'cargando' ? null : (
          <p className="muted">Sin datos que mostrar todavía: ejecuta la supervisión con la fecha de corte de arriba.</p>
        )}
      </section>

      <section aria-labelledby="dash-fuentes">
        <TituloConAyuda
          id="dash-fuentes"
          className="seccion"
          texto="Estado de las fuentes"
          ayuda="«Disponible»: la fuente se leyó bien en la última supervisión. «Integración fallida»: no se pudo leer (falta de permiso, enlace o token); las demás fuentes siguen. «Sin sincronizar»: todavía no se ejecuta la supervisión. «No configurada»: el proyecto no la registró."
        >
          Estado de las fuentes{ind ? ` · ${disponibles} de ${configuradas} disponibles` : ''}
        </TituloConAyuda>
        <div className="grid tres">
          {FUENTES.map(f => {
            const e = ESTADO_FUENTE[estados[f.id]] ?? ESTADO_FUENTE.pendiente
            const leida = ejecucionDelCorte?.fuentes?.[f.id]
            return (
              <article className="card fuente-card" key={f.id}>
                <div className="fuente-cab">
                  <h3><LogoFuente fuente={f.id} />{f.nombre}</h3>
                  <Pill tono={e.tono}>{e.texto}</Pill>
                </div>
                <p className="muted small">
                  {estados[f.id] === 'no_configurada'
                    ? 'El proyecto no registró esta fuente; no se evalúa su regla.'
                    : leida
                      ? leida.estado === 'ok'
                        ? `${leida.evidencias} ${f.aporta} leídos en esta ejecución`
                        : errorFuente(leida.error)
                      : 'Estado registrado en la última sincronización.'}
                </p>
                {/^https?:\/\//.test(proyecto[f.id] ?? '') ? (
                  <a className="fuente-enlace small" href={proyecto[f.id]} target="_blank" rel="noreferrer">
                    <ExternalLink size={16} aria-hidden="true" />
                    Abrir en {f.nombre}<span className="solo-lectores"> (se abre en otra pestaña)</span>
                  </a>
                ) : (
                  <small className="muted">Referencia: {proyecto[f.id] || '—'}</small>
                )}
              </article>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="dash-alerta">
        <TituloConAyuda
          id="dash-alerta"
          className="seccion"
          texto="Alertas"
          ayuda="R1: tarea vencida y no terminada. R2: tarea en curso sin ediciones por más de 7 días. R3: repositorio sin commits en los 7 días previos al corte. R4: carpeta de Drive sin cambios en 14 días. R5: commit de la última semana cuyo mensaje no coincide con lo que cambió. R6: tarea sin terminar que se pasó a una semana posterior desde el corte anterior. Las calcula el sistema con reglas fijas; el texto de cada alerta solo las explica."
        >
          Alertas{datos ? ` · ${datos.alertas.length}` : ''}
        </TituloConAyuda>
        {datos && datos.alertas.length > 0 ? (
          <ListaAlertas alertas={datos.alertas} onAlerta={onAlerta} />
        ) : (
          <article className="card">
            <p>{datos ? 'No hay alertas para este proyecto en la fecha de corte.' : 'Sin corte que mostrar.'}</p>
          </article>
        )}
      </section>

      <div className="grid dos" style={{ alignItems: 'start' }}>
        <article className="card">
          <TituloConAyuda
            as="h3"
            texto="Validación funcional · CP-17"
            ayuda="El sistema abre la URL pública del proyecto con un navegador y comprueba que aparezca el elemento registrado (selector CSS). PASS: apareció. FAIL: la página no cargó o el elemento no estaba."
          >
            Validación funcional · CP-17
          </TituloConAyuda>
          {validacion === undefined && <Esqueleto etiqueta="Consultando la última validación…" lineas={1} />}
          {validacion === null && <p className="muted">Todavía no hay validaciones de la URL pública.</p>}
          {validacion && (
            <p>
              <Pill tono={validacion.resultado === 'PASS' ? 'ok' : 'bad'}>{validacion.resultado}</Pill>{' '}
              <FechaLima valor={validacion.ejecutada_en} /> · {duracion(validacion.duracion_ms)}
            </p>
          )}
          <Boton variante="secundario" onClick={onValidacion}>Ver validación</Boton>
        </article>

        <article className="card">
          <TituloConAyuda
            as="h3"
            texto="Flujo de supervisión · 5 agentes"
            ayuda="El Supervisor pide la evidencia a los agentes de GitHub, Notion y Drive; con ella el Analista calcula los indicadores y las alertas, y se guarda el corte. La traza muestra lo que pasó en la última ejecución."
          >
            Flujo de supervisión · 5 agentes
          </TituloConAyuda>
          <p>Supervisor → GitHub + Notion + Drive → Analista → resultado para el docente.</p>
          {ejecucion ? (
            <div className="traza" role="status">
              {trazaDe(ejecucion).map(linea => <div key={linea}>{linea}</div>)}
            </div>
          ) : (
            <p className="small muted">
              Pulsa «Ejecutar supervisión» para ver aquí la traza real de la última ejecución.
            </p>
          )}
          <Boton variante="secundario" onClick={onHistorial} style={{ marginTop: 'var(--sp-4)' }}>
            Ver historial de cortes
          </Boton>
        </article>
      </div>
    </>
  )
}
