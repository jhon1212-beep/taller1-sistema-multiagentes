/** HU-003 / HU-004 · Detalle del proyecto con sus fuentes de evidencia. */
import { useEffect, useState } from 'react'
import {
  API_ACTIVA, ejecutarValidacion, obtenerCommits, obtenerDocumentos,
  obtenerIntegrantes, obtenerTareas, obtenerValidaciones,
} from '../api.js'
import {
  Aviso, Ayuda, Boton, ConAyuda, EnlaceExterno, Encabezado, ErrorReintentar, Esqueleto, Estadistica, FechaLima,
  Pill, Tabla, Tabs, TituloConAyuda, Vacio, fechaCorta,
} from '../componentes/UI.jsx'
import { COMMITS, DOCUMENTOS, TAREAS, tonoEstado } from '../datos/demo.js'
import { duracion, enlaceEvidencia, mensajeError, tipoArchivo } from '../datos/supervision_api.js'

const PESTANAS = {
  resumen: 'Resumen',
  github: 'GitHub',
  notion: 'Notion',
  drive: 'Google Drive',
  integrantes: 'Integrantes',
  validacion: 'Validación web',
}

const SOLO_CON_API = (
  <Aviso>
    Esta vista lee la evidencia guardada del proyecto desde el servidor; no está
    disponible en el modo de demostración.
  </Aviso>
)

const pct = valor => (valor === null || valor === undefined ? '—' : `${valor.toLocaleString('es-PE')} %`)
const NOMBRE_FUENTE = { github: 'GitHub', notion: 'Notion', drive: 'Drive' }

/** Barra de porcentaje con su texto (la barra es decorativa: el número es el dato). */
function Porcentaje({ valor }) {
  return (
    <div>
      <strong>{pct(valor)}</strong>
      {valor !== null && valor !== undefined && (
        <div className="barra" aria-hidden="true"><span style={{ width: `${Math.min(valor, 100)}%` }} /></div>
      )}
    </div>
  )
}

/** Todo lo hecho por una persona: tareas, commits y documentos. */
function ResumenIntegrante({ integrante, proyecto, onCerrar }) {
  const { resumen, tareas } = integrante
  return (
    <article className="card" aria-label={`Resumen de ${integrante.nombre}`}>
      <div className="head">
        <div>
          <div className="eyebrow">Resumen del integrante</div>
          <h2>{integrante.nombre}</h2>
          <p className="muted">
            {tareas.asignadas} tareas ({tareas.listas} listas, {tareas.en_curso} en curso,
            {' '}{tareas.sin_empezar} sin empezar{tareas.vencidas ? `, ${tareas.vencidas} vencidas` : ''})
            {' '}· {integrante.commits} commits · {integrante.documentos} documentos
            {integrante.alias.length > 0 && ` · también aparece como ${integrante.alias.join(', ')}`}
          </p>
        </div>
        <Boton variante="secundario" onClick={onCerrar}>Cerrar resumen</Boton>
      </div>

      <TituloConAyuda
        as="h3"
        texto="Tareas de Notion"
        ayuda="Tareas de la base de Notion donde figura como responsable. «Vencida»: la fecha límite ya pasó y la tarea no está en «Listo»."
      >
        Tareas de Notion
      </TituloConAyuda>
      <Tabla
        columnas={['Tarea', 'Estado', 'Fecha límite', 'Notion']}
        vacio="No tiene tareas asignadas en Notion."
        filas={resumen.tareas.map(t => [
          t.tarea,
          t.vencida ? <Pill key="v" tono="bad">Vencida · {t.estado ?? 'sin estado'}</Pill> : (t.estado ?? 'Sin estado'),
          t.fecha_limite ? fechaCorta(t.fecha_limite) : '—',
          <EnlaceExterno key={t.id} href={enlaceEvidencia('notion', t.id, proyecto)}
            descripcion={`Abrir «${t.tarea}» en Notion`} />,
        ])}
      />

      <h3>Commits de GitHub</h3>
      <Tabla
        columnas={['Fecha', 'Mensaje', 'GitHub']}
        vacio="No tiene commits guardados con este nombre."
        filas={resumen.commits.map(c => [
          <FechaLima key="f" valor={c.fecha} />, c.mensaje,
          <EnlaceExterno key={c.sha} href={enlaceEvidencia('github', c.sha, proyecto)}
            descripcion={`Abrir el commit ${c.sha?.slice(0, 7)} en GitHub`} />,
        ])}
      />

      <h3>Documentos de Drive</h3>
      <Tabla
        columnas={['Nombre', 'Última modificación', 'Tipo', 'Drive']}
        vacio="No figura como último editor de ningún documento."
        filas={resumen.documentos.map(d => [
          d.nombre, <FechaLima key="f" valor={d.fecha} />, tipoArchivo(d.tipo),
          <EnlaceExterno key={d.id} href={enlaceEvidencia('drive', d.id, proyecto)}
            descripcion={`Abrir «${d.nombre}» en Google Drive`} />,
        ])}
      />
    </article>
  )
}

// Resultado de comparar una tarea en «Listo» de Notion con los commits y documentos.
const RESULTADO_VERIFICACION = {
  sin_evidencia: { texto: 'Sin evidencia', tono: 'bad' },
  subida_por_otro: { texto: 'Subida por otro integrante', tono: 'warn' },
  solo_integracion: { texto: 'Solo en un merge', tono: 'warn' },
  sin_responsable: { texto: 'Sin responsable en Notion', tono: 'warn' },
  sin_codigo: { texto: 'Sin código', tono: 'neutro' },
  respaldada: { texto: 'Hecha por el responsable', tono: 'ok' },
}

/** Evidencia que menciona la tarea: hasta 3 enlaces y cuántas más hay. */
function EvidenciaTarea({ tarea, proyecto }) {
  if (!tarea.evidencia.length) return <span className="muted">—</span>
  const visibles = tarea.evidencia.slice(0, 3)
  const resto = tarea.evidencia_total - visibles.length
  return (
    <ul className="lista-evidencia small">
      {visibles.map(e => {
        const enlace = enlaceEvidencia(e.tipo === 'documento' ? 'drive' : 'github', e.id, proyecto)
        const etiqueta = e.tipo === 'documento' ? 'Documento' : e.tipo === 'merge' ? 'Merge' : `Commit ${e.id?.slice(0, 7)}`
        return (
          <li key={`${e.tipo}-${e.id}`}>
            {enlace ? <a href={enlace} target="_blank" rel="noreferrer">{etiqueta}</a> : etiqueta}
            {' '}de {e.autor}
          </li>
        )
      })}
      {resto > 0 && <li className="muted">y {resto} más</li>}
    </ul>
  )
}

/** ¿Lo que Notion da por hecho está en GitHub o Drive, y lo subió quien lo tenía asignado? */
function VerificacionDeclarado({ verificacion, filtro, proyecto }) {
  const [resultado, setResultado] = useState('')
  const { resumen } = verificacion
  const visibles = verificacion.tareas.filter(t =>
    (!resultado || t.resultado === resultado)
    && (!filtro || t.responsables.includes(filtro) || t.autores.some(a => a.nombre === filtro)))

  return (
    <article className="card" aria-label="Verificación de lo declarado en Notion">
      <div className="head">
        <div>
          <div className="eyebrow">Notion contra GitHub y Drive</div>
          <TituloConAyuda
            texto="¿Lo que está en «Listo» está en el repositorio?"
            ayuda="Cada tarea en «Listo» se busca por su código (por ejemplo TA-022) en la primera línea de los commits y en el nombre de los documentos de Drive guardados en la última supervisión. Luego se compara quién los subió con el responsable de la tarea en Notion. Los merges de pull requests no cuentan como trabajo propio de quien los integró."
          >
            ¿Lo que está en «Listo» está en el repositorio?
          </TituloConAyuda>
          <p className="muted">
            {resumen.listas === 0
              ? 'No hay tareas en «Listo» para verificar.'
              : `${resumen.respaldada} de ${resumen.listas} tareas en «Listo» tienen commits o documentos de su responsable.`}
          </p>
        </div>
        <label>
          Resultado
          <select value={resultado} onChange={e => setResultado(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(RESULTADO_VERIFICACION).map(([clave, r]) => (
              <option key={clave} value={clave}>{r.texto} ({resumen[clave]})</option>
            ))}
          </select>
        </label>
      </div>
      <Tabla
        columnas={['Tarea', 'Responsable en Notion', 'Resultado', 'Evidencia que la menciona']}
        vacio="Ninguna tarea coincide con el filtro."
        filas={visibles.map(t => [
          <div key="t">
            <b>{t.tarea}</b>
            <div className="small">
              <EnlaceExterno href={enlaceEvidencia('notion', t.id, proyecto)}
                descripcion={`Abrir «${t.tarea}» en Notion`} />
            </div>
          </div>,
          t.responsables.length ? t.responsables.join(', ') : 'Sin responsable',
          <div key="r">
            <Pill tono={RESULTADO_VERIFICACION[t.resultado].tono}>{RESULTADO_VERIFICACION[t.resultado].texto}</Pill>
            <div className="small">{t.mensaje}</div>
          </div>,
          <EvidenciaTarea key="e" tarea={t} proyecto={proyecto} />,
        ])}
      />
    </article>
  )
}

/** «3 de 5» tareas en «Listo» respaldadas, con avisos si hay tareas sin evidencia o subidas por otro. */
function VerificadoIntegrante({ v }) {
  if (!v || v.listas === 0) return <span className="muted">—</span>
  return (
    <div>
      <b>{v.respaldada} de {v.listas}</b>
      <div className="acciones small">
        {v.sin_evidencia > 0 && <Pill tono="bad">{v.sin_evidencia} sin evidencia</Pill>}
        {v.subida_por_otro + v.solo_integracion > 0 && (
          <Pill tono="warn">{v.subida_por_otro + v.solo_integracion} subidas por otro</Pill>
        )}
      </div>
    </div>
  )
}

/** Avance por integrante con filtro, porcentajes y la opción «Resumen». */
function IntegrantesApi({ proyecto, onDashboard }) {
  const { datos, error, reintentar } = useConsulta(obtenerIntegrantes, proyecto.id)
  const [filtro, setFiltro] = useState('')
  const [resumen, setResumen] = useState(null)

  if (error) return <ErrorReintentar mensaje={error} onReintentar={reintentar} />
  if (!datos) return <Esqueleto etiqueta="Cargando el avance por integrante…" lineas={5} />

  const visibles = datos.integrantes.filter(i => !filtro || i.nombre === filtro)
  const seleccionado = datos.integrantes.find(i => i.nombre === resumen)
  const { totales } = datos
  const sinEvidencia = totales.tareas + totales.commits + totales.documentos === 0

  return (
    <>
      <article className="card">
        <div className="head">
          <div>
            <div className="eyebrow">Avance del equipo</div>
            <h2>Avance por integrante</h2>
            <p className="muted">
              Sale de la evidencia guardada en la última supervisión: {totales.tareas} tareas de Notion,
              {' '}{totales.commits} commits y {totales.documentos} documentos
              {totales.tareas_sin_responsable === 1 && ' (1 tarea sin responsable)'}
              {totales.tareas_sin_responsable > 1 && ` (${totales.tareas_sin_responsable} tareas sin responsable)`}.
            </p>
          </div>
          <label>
            Integrante
            <select value={filtro} onChange={e => { setFiltro(e.target.value); setResumen(e.target.value || null) }}>
              <option value="">Todos</option>
              {datos.integrantes.map(i => <option key={i.nombre} value={i.nombre}>{i.nombre}</option>)}
            </select>
          </label>
        </div>

        {datos.github_sin_vincular?.length > 0 && (
          <Aviso tipo="advertencia">
            <b>Usuarios de GitHub sin vincular:</b>{' '}
            {datos.github_sin_vincular.map(u => `${u.usuario} (${u.commits} ${u.commits === 1 ? 'commit' : 'commits'})`).join(', ')}.
            {' '}Sus commits no se cuentan como de ningún integrante. Si son de un integrante, agrega
            el usuario en «Editar proyecto» (Usuario de GitHub de cada integrante).
          </Aviso>
        )}

        {sinEvidencia && (
          <Vacio
            titulo="Todavía no hay evidencia guardada"
            accion={onDashboard && <Boton onClick={onDashboard}>Ir al Dashboard</Boton>}
          >
            El avance sale de la última supervisión. Ejecútala desde el Dashboard y vuelve a esta
            pestaña para ver las tareas, commits y documentos de cada integrante.
          </Vacio>
        )}

        <Tabla
          columnas={[
            <ConAyuda key="i" texto="Integrante">
              Personas que aparecen como responsables en Notion, autores en GitHub o editores en
              Drive, más los integrantes registrados en el proyecto. Los nombres se unen si
              coinciden o si el usuario de GitHub está registrado como suyo en el proyecto; si no,
              el usuario de GitHub aparece en su propia fila.
            </ConAyuda>,
            <ConAyuda key="a" texto="Avance de sus tareas">
              Tareas en «Listo» dividido entre las tareas que tiene asignadas en Notion. Si una
              tarea tiene dos responsables, cuenta para los dos.
            </ConAyuda>,
            <ConAyuda key="v" texto="Verificado en GitHub">
              De sus tareas en «Listo», cuántas tienen al menos un commit o documento suyo que
              menciona el código de la tarea. El detalle está en la tabla de abajo.
            </ConAyuda>,
            <ConAyuda key="p" texto="Participación">
              Sus tareas, commits y documentos dividido entre el total de la evidencia del equipo
              guardada en la última supervisión.
            </ConAyuda>,
            <ConAyuda key="c" texto="Commits">
              Commits de GitHub cuyo autor coincide con esta persona, guardados en la última
              supervisión.
            </ConAyuda>,
            <ConAyuda key="d" texto="Documentos">
              Documentos de Drive en los que esta persona figura como último editor.
            </ConAyuda>,
            '',
          ]}
          vacio="Todavía no hay evidencia guardada. Ejecuta la supervisión desde el Dashboard."
          filas={visibles.map(i => [
            <div key="n">
              <b>{i.nombre}</b>
              <div className="small muted">
                {i.fuentes.length ? i.fuentes.map(f => NOMBRE_FUENTE[f]).join(' · ') : 'Sin evidencia'}
                {i.registrado ? ' · registrado' : ''}
              </div>
              {i.registrado && i.usuarios_github?.length > 0 && (
                <div className="small muted">GitHub: {i.usuarios_github.join(', ')}</div>
              )}
              {(i.tareas.vencidas > 0 || (i.participacion_pct === 0 && !sinEvidencia)) && (
                <div className="acciones small">
                  {i.tareas.vencidas > 0 && (
                    <Pill tono="bad">{i.tareas.vencidas === 1 ? '1 tarea vencida' : `${i.tareas.vencidas} tareas vencidas`}</Pill>
                  )}
                  {i.participacion_pct === 0 && !sinEvidencia && <Pill tono="warn">Sin participación</Pill>}
                </div>
              )}
            </div>,
            <div key="a">
              <Porcentaje valor={i.avance_tareas_pct} />
              <small className="muted">{i.tareas.listas} de {i.tareas.asignadas} listas</small>
            </div>,
            <VerificadoIntegrante key="v" v={i.verificacion} />,
            <Porcentaje key="p" valor={i.participacion_pct} />,
            i.commits,
            i.documentos,
            <Boton key="r" variante="secundario" onClick={() => setResumen(i.nombre)}>Resumen</Boton>,
          ])}
        />
        <p className="small muted">
          Avance de sus tareas: tareas en «Listo» sobre las que tiene asignadas en Notion.
          Participación: parte de la evidencia del equipo (tareas, commits y documentos) que es suya.
          Los nombres de GitHub y Notion se unen cuando coinciden o cuando el usuario de GitHub está
          registrado como del integrante; si no, aparece en su propia fila.
        </p>
      </article>

      {datos.verificacion && (
        <VerificacionDeclarado verificacion={datos.verificacion} filtro={filtro} proyecto={proyecto} />
      )}

      {seleccionado && (
        <ResumenIntegrante integrante={seleccionado} proyecto={proyecto} onCerrar={() => setResumen(null)} />
      )}
    </>
  )
}

/** HU-004 · Tareas de Notion leídas de la API del backend (GET /proyectos/{id}/tareas). */
function TareasNotionApi({ proyecto }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const control = new AbortController()
    setDatos(null)
    setError(null)
    obtenerTareas(proyecto.id, { senal: control.signal })
      .then(setDatos)
      .catch(e => {
        if (e.name !== 'AbortError') setError(e.message)
      })
    return () => control.abort()
  }, [proyecto.id, intento])

  return (
    <article className="card">
      <div className="head">
        <div>
          <div className="eyebrow">HU-004 · CP-07 / CP-08</div>
          <h2>Tareas de Notion</h2>
          <p className="muted">Responsables, estados y fechas límite del equipo.</p>
        </div>
        {datos?.estado === 'ok' && <Pill tono="ok">{datos.total} tareas</Pill>}
      </div>

      {!datos && !error && <Esqueleto etiqueta="Leyendo las tareas de Notion…" lineas={6} />}

      {error && <ErrorReintentar mensaje={error} onReintentar={() => setIntento(n => n + 1)} />}

      {datos?.estado === 'fallo' && (
        <Aviso tipo="error">
          <b>Integración fallida: Notion</b>
          <br />
          {datos.error.replace(/^Integración fallida:\s*/, '')}
        </Aviso>
      )}

      {datos?.estado === 'ok' && (
        <>
          <p className="small muted">
            Terminadas: {datos.resumen.listo} · En curso: {datos.resumen.en_curso} · Sin empezar:{' '}
            {datos.resumen.sin_empezar} · Sin responsable: {datos.resumen.sin_responsable}
          </p>
          <Tabla
            columnas={['Tarea', 'Responsable', 'Estado', 'Fecha límite', 'Notion']}
            filas={datos.tareas.map(t => [
              t.tarea,
              t.responsable ?? 'Sin responsable',
              <Pill key={t.id} tono={t.estado === 'Listo' ? 'ok' : t.estado === 'En curso' ? 'warn' : 'neutro'}>
                {t.estado ?? 'Sin estado'}
              </Pill>,
              t.fecha_limite ? fechaCorta(t.fecha_limite) : '—',
              <EnlaceExterno key={`n-${t.id}`} href={enlaceEvidencia('notion', t.id, proyecto)}
                descripcion={`Abrir la tarea «${t.tarea}» en Notion`} />,
            ])}
          />
        </>
      )}
    </article>
  )
}

/** TA-039 · Lee una lista del backend y la cancela si cambia el proyecto o se cierra la vista. */
function useConsulta(consulta, proyectoId) {
  const [estado, setEstado] = useState({ datos: null, error: null })
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    const control = new AbortController()
    setEstado({ datos: null, error: null })
    consulta(proyectoId, { senal: control.signal })
      .then(datos => setEstado({ datos, error: null }))
      .catch(e => {
        if (e.name !== 'AbortError') setEstado({ datos: null, error: e.message })
      })
    return () => control.abort()
  }, [consulta, proyectoId, intento])
  return { ...estado, reintentar: () => setIntento(n => n + 1) }
}

/** Tarjeta común de una fuente leída de la API: cabecera, carga, error y tabla. */
function FuenteApi({ eyebrow, titulo, descripcion, unidad, estado, columnas, filas }) {
  const { datos, error, reintentar } = estado
  return (
    <article className="card">
      <div className="head">
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h2>{titulo}</h2>
          <p className="muted">{descripcion}</p>
        </div>
        {datos && datos.estado_fuente === 'no_configurada' && <Pill>No configurada</Pill>}
        {datos && datos.estado_fuente !== 'no_configurada' && (
          <Pill tono={datos.estado_fuente === 'ok' ? 'ok' : 'warn'}>{datos.total} {unidad}</Pill>
        )}
      </div>

      {!datos && !error && <Esqueleto etiqueta={`Cargando ${unidad}…`} lineas={6} />}

      {error && <ErrorReintentar mensaje={error} onReintentar={reintentar} />}

      {datos && datos.estado_fuente === 'no_configurada' && (
        <Aviso>
          El proyecto no registró esta fuente. Es opcional: puedes agregarla editando el proyecto.
        </Aviso>
      )}

      {datos && datos.estado_fuente === 'fallo' && (
        <Aviso>La fuente todavía no se ha sincronizado con éxito; se muestra lo último guardado.</Aviso>
      )}

      {datos && datos.estado_fuente !== 'no_configurada' && <Tabla columnas={columnas} filas={filas(datos.items)} vacio="Todavía no hay registros guardados: se guardan al ejecutar la supervisión desde el Dashboard." />}
    </article>
  )
}

function CommitsApi({ proyecto }) {
  const estado = useConsulta(obtenerCommits, proyecto.id)
  return (
    <FuenteApi
      eyebrow="HU-003 · CP-06"
      titulo="Commits de GitHub"
      descripcion="Últimos commits guardados del proyecto, del más reciente al más antiguo. Fechas en hora de Lima."
      unidad="commits"
      estado={estado}
      columnas={['Autor', 'Fecha', 'Mensaje', 'SHA corto', 'GitHub']}
      filas={items => items.map(c => [
        c.autor, <FechaLima key="f" valor={c.fecha} />, c.mensaje, <code key={c.sha}>{c.sha.slice(0, 7)}</code>,
        <EnlaceExterno key={`g-${c.sha}`} href={enlaceEvidencia('github', c.sha, proyecto)}
          descripcion={`Abrir el commit ${c.sha.slice(0, 7)} en GitHub`} />,
      ])}
    />
  )
}

function DocumentosApi({ proyecto }) {
  const estado = useConsulta(obtenerDocumentos, proyecto.id)
  return (
    <FuenteApi
      eyebrow="HU-005 · CP-04"
      titulo="Documentación de Google Drive"
      descripcion="Documentos guardados de la carpeta del proyecto, del más reciente al más antiguo. Fechas en hora de Lima."
      unidad="documentos"
      estado={estado}
      columnas={['Nombre', 'Último editor', 'Última modificación', 'Tipo', 'Drive']}
      filas={items => items.map(d => [
        d.nombre, d.ultimo_editor, <FechaLima key="f" valor={d.fecha} />, tipoArchivo(d.tipo),
        <EnlaceExterno key={`d-${d.id}`} href={enlaceEvidencia('drive', d.id, proyecto)}
          descripcion={`Abrir «${d.nombre}» en Google Drive`} />,
      ])}
    />
  )
}

/**
 * HU-008 / TA-044 · Validación funcional CP-17 leída de la API.
 * Muestra el último resultado y el historial; «Ejecutar validación» dispara el
 * workflow e2e.yml (TA-021) y muestra «en ejecución» hasta recibir el resultado.
 */
function ValidacionApi({ proyecto }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [ejecutando, setEjecutando] = useState(false)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const control = new AbortController()
    setDatos(null)
    setError('')
    obtenerValidaciones(proyecto.id, { senal: control.signal })
      .then(setDatos)
      .catch(e => { if (e.name !== 'AbortError') setError(mensajeError(e, 'No se pudo leer la validación')) })
    return () => control.abort()
  }, [proyecto.id, intento])

  async function ejecutar() {
    setEjecutando(true)
    setError('')
    try {
      const nueva = await ejecutarValidacion(proyecto.id)
      setDatos(d => ({
        ...d,
        resumen: { ...d?.resumen, [nueva.resultado]: (d?.resumen?.[nueva.resultado] ?? 0) + 1 },
        items: [nueva, ...(d?.items ?? [])],
      }))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo ejecutar la validación'))
    } finally {
      setEjecutando(false)
    }
  }

  const ultima = datos?.items?.[0]

  return (
    <article className="card">
      <div className="head">
        <div>
          <div className="eyebrow">HU-008 · CP-17</div>
          <h2>Verificación de la aplicación</h2>
          <p className="muted">
            <b>URL registrada:</b> {proyecto.url} · <b>Elemento esperado:</b> <code>{proyecto.selector}</code>
          </p>
        </div>
        <Boton onClick={ejecutar} disabled={ejecutando || !proyecto.activo}>
          {ejecutando ? 'En ejecución…' : 'Ejecutar validación'}
        </Boton>
      </div>

      <Aviso>
        CP-17 comprueba que la URL pública responda (HTTP 200) y que el elemento configurado esté
        presente. No evalúa la calidad global del código del equipo.
      </Aviso>

      {ejecutando && (
        <p role="status" className="validacion-resultado">
          <Pill tono="warn">En ejecución</Pill>
          Se está verificando la URL pública; puede tardar uno o dos minutos.
        </p>
      )}

      {error && <ErrorReintentar titulo="Validación funcional" mensaje={error}
        onReintentar={datos ? undefined : () => setIntento(n => n + 1)} />}
      {!datos && !error && <Esqueleto etiqueta="Cargando validaciones…" lineas={3} />}

      {datos && !ultima && !ejecutando && (
        <Vacio titulo="Todavía no hay validaciones de este proyecto">
          Pulsa «Ejecutar validación» para comprobar que la URL pública responde y muestra el
          elemento configurado.
        </Vacio>
      )}

      {ultima && (
        <>
          <h3>Último resultado</h3>
          <div className="validacion-resultado">
            <Pill tono={ultima.resultado === 'PASS' ? 'ok' : 'bad'}>{ultima.resultado}</Pill>
            <FechaLima valor={ultima.ejecutada_en} />
            <span>Duración: {duracion(ultima.duracion_ms)}</span>
            {ultima.captura_url && (
              <a href={ultima.captura_url} target="_blank" rel="noopener noreferrer">Ver captura del fallo</a>
            )}
          </div>
          <p className="small muted">
            Total registrado: {datos.resumen?.PASS ?? 0} PASS · {datos.resumen?.FAIL ?? 0} FAIL.
          </p>
          <Tabla
            columnas={['Fecha', 'Resultado', 'Duración', 'Ejecución de Actions', 'Captura']}
            filas={datos.items.map(v => [
              <FechaLima key={`f${v.id}`} valor={v.ejecutada_en} />,
              <Pill key={v.id} tono={v.resultado === 'PASS' ? 'ok' : 'bad'}>{v.resultado}</Pill>,
              duracion(v.duracion_ms),
              // El ejecutor local usa ids negativos para no confundirse con un run de Actions.
              v.run_id_actions < 0 ? 'Local' : String(v.run_id_actions),
              v.captura_url
                ? <a key={`c${v.id}`} href={v.captura_url} target="_blank" rel="noopener noreferrer">Abrir</a>
                : '—',
            ])}
          />
        </>
      )}
    </article>
  )
}

/** Cifras del Resumen leídas de la API (los datos de ejemplo solo valen para la demostración). */
function ResumenApi({ proyecto }) {
  const consultaCommits = useConsulta(obtenerCommits, proyecto.id)
  const consultaTareas = useConsulta(obtenerTareas, proyecto.id)
  const consultaDocumentos = useConsulta(obtenerDocumentos, proyecto.id)
  const commits = consultaCommits.datos
  const tareas = consultaTareas.datos
  const documentos = consultaDocumentos.datos
  const fallidas = [consultaCommits, consultaTareas, consultaDocumentos].filter(c => c.error)
  const valor = (dato, f) => (dato ? f(dato) : '…')
  return (
    <>
    {fallidas.length > 0 && (
      <ErrorReintentar
        mensaje={fallidas[0].error}
        onReintentar={() => fallidas.forEach(c => c.reintentar())}
      />
    )}
    <div className="grid cuatro">
      <Estadistica
        etiqueta="Commits guardados"
        valor={valor(commits, d => d.total)}
        ayuda={<Ayuda etiqueta="Commits guardados">
          Commits del repositorio de GitHub guardados en la última supervisión. Aquí se cuentan
          los 20 más recientes, los mismos que lista la pestaña GitHub.
        </Ayuda>}
      />
      <Estadistica
        etiqueta="Tareas terminadas"
        valor={valor(tareas, d => (d.estado === 'ok' ? `${d.resumen.listo} / ${d.total}` : '—'))}
        ayuda={<Ayuda etiqueta="Tareas terminadas">
          Tareas en estado «Listo» sobre el total de tareas leídas de la base de Notion (hasta 100).
          «Terminado», «Done» o «Closed» también cuentan como «Listo».
        </Ayuda>}
      />
      <Estadistica
        etiqueta="Documentos guardados"
        valor={proyecto.drive ? valor(documentos, d => d.total) : 'No configurada'}
        ayuda={<Ayuda etiqueta="Documentos guardados">
          Archivos de la carpeta de Google Drive del proyecto (y sus subcarpetas) guardados en la
          última supervisión. Drive es opcional: sin carpeta registrada aparece «No configurada».
        </Ayuda>}
      />
      {/* Drive es opcional: el proyecto puede tener 2 o 3 fuentes. */}
      <Estadistica
        etiqueta="Fuentes previstas"
        valor={proyecto.drive ? '3' : '2'}
        ayuda={<Ayuda etiqueta="Fuentes previstas">
          Fuentes de evidencia registradas en el proyecto: GitHub y Notion siempre, y Google Drive
          si se registró su carpeta.
        </Ayuda>}
      />
    </div>
    </>
  )
}

export default function Detalle({ proyecto, notionFallo, onNotionFallo, onVolver, onDashboard, pestanaInicial = 'resumen' }) {
  const [pestana, setPestana] = useState(pestanaInicial)

  return (
    <>
      <Encabezado
        antetitulo="Mis proyectos / Detalle"
        titulo={proyecto.nombre}
        descripcion={`${proyecto.curso} · ${proyecto.integrantes}`}
        accion={
          <Boton variante="secundario" onClick={onVolver}>
            Volver a Mis proyectos
          </Boton>
        }
      />

      <Tabs opciones={PESTANAS} activa={pestana} onCambio={setPestana} />

      {pestana === 'resumen' && (
        <>
          {API_ACTIVA ? (
            <ResumenApi proyecto={proyecto} />
          ) : (
            <div className="grid cuatro">
              <Estadistica etiqueta="Commits de ejemplo" valor="20" />
              <Estadistica etiqueta="Tareas terminadas" valor="8 / 20" />
              <Estadistica etiqueta="Documentos de ejemplo" valor="10" />
              <Estadistica etiqueta="Fuentes previstas" valor="3" />
            </div>
          )}

          <div className="grid dos">
            <article className="card">
              <h3>Fuentes del proyecto</h3>
              {[
                ['GitHub', proyecto.github],
                ['Notion', proyecto.notion],
                ['Drive', proyecto.drive],
              ].map(([nombre, enlace]) => (
                <div className="fuente" key={nombre}>
                  <b>{nombre}</b>
                  {enlace ? (
                    <a href={enlace} target="_blank" rel="noopener noreferrer">
                      {enlace}
                    </a>
                  ) : (
                    <span className="muted">No configurada (opcional)</span>
                  )}
                </div>
              ))}
            </article>

            <article className="card">
              <h3>Configuración de supervisión</h3>
              <p>
                <b>Periodo:</b> {fechaCorta(proyecto.inicio)} a {fechaCorta(proyecto.fin)}
              </p>
              <p>
                <b>URL pública:</b> {proyecto.url}
              </p>
              <p>
                <b>Elemento:</b> <code>{proyecto.selector}</code>
              </p>
              <Pill>Datos del proyecto, sin cuentas para integrantes</Pill>
            </article>
          </div>

          <Boton onClick={onDashboard}>Ver Dashboard</Boton>
        </>
      )}

      {pestana === 'github' && API_ACTIVA && <CommitsApi proyecto={proyecto} />}

      {pestana === 'github' && !API_ACTIVA && (
        <article className="card">
          <div className="head">
            <div>
              <div className="eyebrow">HU-003 · CP-06</div>
              <h2>Commits de GitHub</h2>
              <p className="muted">Últimos {COMMITS.length} commits del dataset de demostración (TA-017). Fechas en UTC.</p>
            </div>
            <div>
              <Pill tono="ok">{COMMITS.length} de {COMMITS.length} mostrados</Pill>{' '}
              <Pill tono="warn">Integración: datos de demostración (API pendiente)</Pill>
            </div>
          </div>
          {NOTA_DEMO}
          <Tabla
            columnas={['Autor', 'Fecha', 'Mensaje', 'SHA corto']}
            filas={COMMITS.map(c => [c.autor, c.fecha, c.mensaje, <code key={c.sha}>{c.sha}</code>])}
          />
        </article>
      )}

      {pestana === 'notion' && API_ACTIVA && <TareasNotionApi proyecto={proyecto} />}

      {pestana === 'notion' && !API_ACTIVA && (
        <article className="card">
          <div className="head">
            <div>
              <div className="eyebrow">HU-004 · CP-07 / CP-08</div>
              <h2>Tareas de Notion</h2>
              <p className="muted">Responsables, estados y fechas límite del equipo.</p>
            </div>
            <Boton
              variante={notionFallo ? 'secundario' : 'peligro'}
              onClick={() => onNotionFallo(!notionFallo)}
            >
              {notionFallo ? 'Restaurar integración demo' : 'Simular token inválido'}
            </Boton>
          </div>
          {NOTA_DEMO}

          {notionFallo ? (
            <>
              <Aviso tipo="error">
                <b>Integración fallida: Notion</b>
                <br />
                El servicio rechazó las credenciales (401/403 simulado). No se cargaron tareas
                nuevas.
              </Aviso>
              <p>
                Revisa la configuración de la integración y vuelve a intentarlo. Las credenciales
                se administran fuera del prototipo.
              </p>
            </>
          ) : (
            <>
              <Pill tono="ok">20 tareas de demostración</Pill>
              <Tabla
                columnas={['Tarea', 'Responsable', 'Estado', 'Fecha límite']}
                filas={TAREAS.map(t => [
                  t.titulo,
                  t.responsable,
                  <Pill key={t.titulo} tono={tonoEstado(t.estado)}>
                    {t.estado}
                  </Pill>,
                  t.vence,
                ])}
              />
            </>
          )}
        </article>
      )}

      {pestana === 'drive' && API_ACTIVA && <DocumentosApi proyecto={proyecto} />}

      {pestana === 'drive' && !API_ACTIVA && (
        <article className="card">
          <div className="head">
            <div>
              <div className="eyebrow">HU-005 · CP-04</div>
              <h2>Documentación de Google Drive</h2>
              <p className="muted">{DOCUMENTOS.length} documentos del dataset de demostración (TA-017). Fechas en UTC.</p>
            </div>
            <div>
              <Pill tono="ok">{DOCUMENTOS.length} de {DOCUMENTOS.length} mostrados</Pill>{' '}
              <Pill tono="warn">Integración: datos de demostración (TA-014 pendiente)</Pill>
            </div>
          </div>
          {NOTA_DEMO}
          <Tabla
            columnas={['Nombre', 'Último editor', 'Última modificación', 'Tipo']}
            filas={DOCUMENTOS.map(d => [d.nombre, d.editor, d.modificado, d.tipo])}
          />
        </article>
      )}

      {pestana === 'integrantes' && (API_ACTIVA ? <IntegrantesApi proyecto={proyecto} onDashboard={onDashboard} /> : SOLO_CON_API)}

      {pestana === 'validacion' && API_ACTIVA && <ValidacionApi proyecto={proyecto} />}

      {pestana === 'validacion' && !API_ACTIVA && (
        <article className="card">
          <h2>Verificación de la aplicación</h2>
          <p>
            <b>URL registrada:</b> {proyecto.url}
          </p>
          <p>
            <b>Elemento esperado:</b> <code>{proyecto.selector}</code>
          </p>
          <Aviso>
            Vista anticipada: aquí se mostrará el resultado de la verificación ejecutada fuera del
            prototipo.
          </Aviso>
          <Pill tono="warn">Sin ejecución real</Pill>
        </article>
      )}
    </>
  )
}
