/**
 * Pestaña Integrantes: lo que cada estudiante dice en Notion frente a lo que hizo.
 *
 * Tres vistas sobre la misma evidencia guardada en la última supervisión:
 * - Avance: tareas, verificación en GitHub, puntos de historia, horas y aporte.
 * - Verificación: cada tarea en «Listo» contra los commits, documentos y adjuntos.
 * - Historia semanal: semana a semana, lo planificado frente a lo subido.
 */
import { useEffect, useState } from 'react'
import { obtenerIntegrantes, obtenerPullRequests } from '../api.js'
import { GitPullRequest, RefreshCw, Users } from 'lucide-react'
import {
  Boton, ConAyuda, EnlaceExterno, IconoCaja, Iniciales, ErrorReintentar, Esqueleto, FechaLima, Pill, Tabla, TituloConAyuda, Vacio,
  fechaCorta,
} from '../componentes/UI.jsx'
import { enlaceEvidencia, tipoArchivo } from '../datos/supervision_api.js'

const numero = valor => Number(valor).toLocaleString('es-PE', { maximumFractionDigits: 2 })
const pct = valor => (valor === null || valor === undefined ? '—' : `${numero(valor)} %`)
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic']

/** «2026-10-05», «2026-10-11» → «5–11 oct» (o «29 set – 5 oct»). */
function rangoSemana(desde, hasta) {
  const [a, b] = [desde, hasta].map(d => new Date(`${d}T12:00:00`))
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${b.getDate()} ${MESES[b.getMonth()]}`
  return `${a.getDate()} ${MESES[a.getMonth()]} – ${b.getDate()} ${MESES[b.getMonth()]}`
}

const diaMes = iso => {
  const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Lee una lista del backend y la cancela si cambia el proyecto o se cierra la vista. */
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

// Resultado de comparar una tarea en «Listo» de Notion con los commits, documentos y adjuntos.
const RESULTADO_VERIFICACION = {
  sin_evidencia: { texto: 'Sin evidencia', tono: 'bad' },
  subida_por_otro: { texto: 'Subida por otro integrante', tono: 'warn' },
  solo_integracion: { texto: 'Solo en un merge', tono: 'warn' },
  sin_responsable: { texto: 'Sin responsable en Notion', tono: 'warn' },
  sin_codigo: { texto: 'Sin código', tono: 'neutro' },
  con_documento: { texto: 'Respaldada con documento', tono: 'ok' },
  respaldada: { texto: 'Hecha por el responsable', tono: 'ok' },
}

const TONO_ESTADO = { Listo: 'ok', 'En curso': 'warn' }

// -- Resumen de una persona ---------------------------------------------------------

/** Todo lo hecho por una persona: tareas, commits y documentos. */
function ResumenIntegrante({ integrante, proyecto, onCerrar }) {
  const { resumen, tareas } = integrante
  return (
    <article className="card" aria-label={`Resumen de ${integrante.nombre}`}>
      <div className="head">
        <div>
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

// -- Vista «Avance» ----------------------------------------------------------------

/** «3 de 5» tareas en «Listo» respaldadas, con avisos si hay tareas sin evidencia o subidas por otro. */
function VerificadoIntegrante({ v }) {
  if (!v || v.listas === 0) return <span className="muted">—</span>
  const respaldadas = v.respaldada + (v.con_documento ?? 0)
  const otro = v.subida_por_otro + v.solo_integracion
  return (
    <div>
      <b>{respaldadas} de {v.listas}</b>
      {(v.sin_evidencia > 0 || otro > 0) && (
        <div className="acciones small">
          {v.sin_evidencia > 0 && <Pill tono="bad">{v.sin_evidencia} sin evidencia</Pill>}
          {otro > 0 && <Pill tono="warn">{otro === 1 ? '1 subida por otro' : `${otro} subidas por otro`}</Pill>}
        </div>
      )}
    </div>
  )
}

/** Puntos de historia u horas: lo asignado y lo terminado. */
function Cantidad({ datos, unidad }) {
  if (!datos) return <span className="muted">—</span>
  const u = unidad === 'h' ? ' h' : ' SP'
  return (
    <div>
      <b>{numero(datos.listas)}{u}</b>
      <small className="muted"> de {numero(datos.asignadas)}{u}</small>
      {unidad === 'h' && datos.reales !== null && datos.reales !== undefined && (
        <div className="small muted">Reales: {numero(datos.reales)} h</div>
      )}
    </div>
  )
}

function VistaAvance({ visibles, sinEvidencia, onResumen, onDashboard }) {
  if (sinEvidencia) {
    return (
      <Vacio
        titulo="Todavía no hay evidencia guardada"
        accion={onDashboard && <Boton onClick={onDashboard}>Ir al Dashboard</Boton>}
      >
        El avance sale de la última supervisión. Ejecútala desde el Dashboard y vuelve a esta
        pestaña para ver las tareas, commits y documentos de cada integrante.
      </Vacio>
    )
  }
  return (
    <Tabla
      columnas={[
        <ConAyuda key="i" texto="Integrante">
          Responsables de Notion, autores de GitHub y editores de Drive, más los integrantes
          registrados. Los nombres se unen si coinciden o si el usuario de GitHub está registrado
          como suyo en el proyecto.
        </ConAyuda>,
        <ConAyuda key="a" texto="Avance">
          Tareas en «Listo» entre las tareas que tiene asignadas en Notion.
        </ConAyuda>,
        <ConAyuda key="v" texto="Verificado">
          De sus tareas en «Listo», cuántas tienen un commit suyo que menciona el código de la tarea
          o un documento adjunto en Notion.
        </ConAyuda>,
        <ConAyuda key="sp" texto="Puntos">
          Puntos de historia (columna SP de Notion) de sus tareas en «Listo», de los que tiene
          asignados. Es la medida de trabajo del curso: las líneas de código no lo son.
        </ConAyuda>,
        <ConAyuda key="h" texto="Horas">
          Horas estimadas de sus tareas en «Listo», de las que tiene asignadas, y las horas reales
          si el equipo las registra. Salen de columnas de horas en Notion; sin ellas queda «—».
        </ConAyuda>,
        <ConAyuda key="p" texto="Aporte">
          Sus tareas, commits y documentos entre toda la evidencia del equipo guardada en la última
          supervisión.
        </ConAyuda>,
        '',
      ]}
      vacio="Ninguna persona coincide con el filtro."
      filas={visibles.map(i => [
        <div key="n" className="persona">
          <span className="con-iniciales"><Iniciales nombre={i.nombre} /><b>{i.nombre}</b></span>
          {i.registrado && i.usuarios_github?.length > 0 && (
            <div className="small muted">GitHub: {i.usuarios_github.join(', ')}</div>
          )}
          {(i.tareas.vencidas > 0 || i.participacion_pct === 0) && (
            <div className="acciones small">
              {i.tareas.vencidas > 0 && (
                <Pill tono="bad">{i.tareas.vencidas === 1 ? '1 tarea vencida' : `${i.tareas.vencidas} tareas vencidas`}</Pill>
              )}
              {i.participacion_pct === 0 && <Pill tono="warn">Sin participación</Pill>}
            </div>
          )}
        </div>,
        <div key="a">
          <Porcentaje valor={i.avance_tareas_pct} />
          <small className="muted">{i.tareas.listas} de {i.tareas.asignadas} listas</small>
        </div>,
        <VerificadoIntegrante key="v" v={i.verificacion} />,
        <Cantidad key="sp" datos={i.puntos} unidad="sp" />,
        <Cantidad key="h" datos={i.horas} unidad="h" />,
        <div key="p">
          <Porcentaje valor={i.participacion_pct} />
          <small className="muted">{i.commits} commits · {i.documentos} docs</small>
        </div>,
        <Boton key="r" variante="secundario" onClick={() => onResumen(i.nombre)}>Resumen</Boton>,
      ])}
    />
  )
}

// -- Vista «Verificación» ----------------------------------------------------------

/** Evidencia que menciona la tarea: hasta 3 enlaces y cuántas más hay. */
function EvidenciaTarea({ tarea, proyecto }) {
  if (!tarea.evidencia.length) return <span className="muted">—</span>
  const visibles = tarea.evidencia.slice(0, 3)
  const resto = tarea.evidencia_total - visibles.length
  const etiqueta = e => ({ documento: 'Documento', merge: 'Merge', adjunto: `Adjunto «${e.texto}»` }[e.tipo]
    ?? `Commit ${e.id?.slice(0, 7)}`)
  const fuente = e => ({ documento: 'drive', adjunto: 'notion' }[e.tipo] ?? 'github')
  return (
    <ul className="lista-evidencia small">
      {visibles.map(e => {
        const enlace = enlaceEvidencia(fuente(e), e.id, proyecto)
        return (
          <li key={`${e.tipo}-${e.id}-${e.texto}`}>
            {enlace ? <a href={enlace} target="_blank" rel="noreferrer">{etiqueta(e)}</a> : etiqueta(e)}
            {' '}de {e.autor}
          </li>
        )
      })}
      {resto > 0 && <li className="muted">y {resto} más</li>}
    </ul>
  )
}

/** ¿Lo que Notion da por hecho está en GitHub, Drive o adjunto, y lo subió quien lo tenía asignado? */
function VerificacionDeclarado({ verificacion, filtro, proyecto }) {
  const [resultado, setResultado] = useState('')
  const { resumen } = verificacion
  const respaldadas = resumen.respaldada + (resumen.con_documento ?? 0)
  const visibles = verificacion.tareas.filter(t =>
    (!resultado || t.resultado === resultado)
    && (!filtro || t.responsables.includes(filtro) || t.autores.some(a => a.nombre === filtro)))

  return (
    <section aria-label="Verificación de lo declarado en Notion">
      <div className="head subhead">
        <div>
          <TituloConAyuda
            as="h3"
            texto="¿Lo que está en «Listo» está demostrado?"
            ayuda="Cada tarea en «Listo» se busca por su código (por ejemplo TA-022) en la primera línea de los commits y en el nombre de los documentos de Drive. Los documentos adjuntos en la tarea de Notion también cuentan, para spikes e investigación que no van a GitHub. Luego se compara quién los subió con el responsable. Los merges no cuentan como trabajo propio de quien los integró."
          >
            ¿Lo que está en «Listo» está demostrado?
          </TituloConAyuda>
          <p className="muted">
            {resumen.listas === 0
              ? 'No hay tareas en «Listo» para verificar.'
              : `${respaldadas} de ${resumen.listas} tareas en «Listo» tienen evidencia de su responsable.`}
          </p>
        </div>
        <label>
          Resultado
          <select value={resultado} onChange={e => setResultado(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(RESULTADO_VERIFICACION).map(([clave, r]) => (
              <option key={clave} value={clave}>{r.texto} ({resumen[clave] ?? 0})</option>
            ))}
          </select>
        </label>
      </div>
      <Tabla
        columnas={['Tarea', 'Responsable', 'Resultado', 'Evidencia']}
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
    </section>
  )
}

// -- Vista «Historia semanal» ------------------------------------------------------

/** Lista plegable (commits, documentos, adjuntos) para no cargar la semana. */
function Plegable({ titulo, items, render }) {
  if (!items.length) return null
  return (
    <details className="plegable">
      <summary>{titulo}</summary>
      <ul>{items.map(render)}</ul>
    </details>
  )
}

function Semana({ semana, proyecto }) {
  const cifras = [
    semana.horas_planificadas !== null && `Plan ${numero(semana.horas_planificadas)} h`,
    semana.horas_reales !== null && `Reales ${numero(semana.horas_reales)} h`,
    semana.puntos_planificados !== null
      && `${numero(semana.puntos_listos ?? 0)} de ${numero(semana.puntos_planificados)} SP listos`,
  ].filter(Boolean)
  return (
    <li className="semana">
      <div className="semana-fecha">
        <b>{semana.numero ? `Semana ${semana.numero}` : 'Semana'}</b>
        <span>{rangoSemana(semana.desde, semana.hasta)}</span>
      </div>
      <div className="semana-cuerpo">
        <p className="relato">{semana.relato}</p>
        {cifras.length > 0 && <p className="cifras small">{cifras.join(' · ')}</p>}

        {semana.tareas.length > 0 && (
          <ul className="semana-tareas">
            {semana.tareas.map(t => {
              const r = t.resultado && RESULTADO_VERIFICACION[t.resultado]
              const meta = [
                t.horas_estimadas !== null && t.horas_estimadas !== undefined && `${numero(t.horas_estimadas)} h`,
                t.puntos !== null && t.puntos !== undefined && `${numero(t.puntos)} SP`,
              ].filter(Boolean).join(' · ')
              return (
                <li key={t.id}>
                  <Pill tono={TONO_ESTADO[t.estado] ?? 'neutro'}>{t.estado ?? 'Sin estado'}</Pill>
                  <span className="semana-tarea">{t.tarea}</span>
                  {meta && <span className="small muted">{meta}</span>}
                  {r && t.estado === 'Listo' && <Pill tono={r.tono}>{r.texto}</Pill>}
                  {t.postergada_desde && (
                    <Pill tono="bad">Postergada desde la semana del {diaMes(t.postergada_desde)}</Pill>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {semana.avance.length > 0 && (
          <ul className="notas">
            {semana.avance.map((n, k) => (
              <li key={k}>
                <span className="small muted">{diaMes(n.fecha)} · {n.tarea}</span>
                <q>{n.texto}</q>
              </li>
            ))}
          </ul>
        )}

        <div className="plegables">
          <Plegable
            titulo={`${semana.commits.length} ${semana.commits.length === 1 ? 'commit' : 'commits'}`}
            items={semana.commits}
            render={c => (
              <li key={c.sha}>
                <span className="small muted">{diaMes(c.fecha)}</span>{' '}
                {enlaceEvidencia('github', c.sha, proyecto)
                  ? <a href={enlaceEvidencia('github', c.sha, proyecto)} target="_blank" rel="noreferrer">{c.mensaje}</a>
                  : c.mensaje}
              </li>
            )}
          />
          <Plegable
            titulo={`${semana.documentos.length} ${semana.documentos.length === 1 ? 'documento' : 'documentos'}`}
            items={semana.documentos}
            render={d => <li key={d.id}><span className="small muted">{diaMes(d.fecha)}</span> {d.nombre}</li>}
          />
          <Plegable
            titulo={`${semana.adjuntos.length} ${semana.adjuntos.length === 1 ? 'adjunto en Notion' : 'adjuntos en Notion'}`}
            items={semana.adjuntos}
            render={(a, k) => <li key={k}><span className="small muted">{diaMes(a.fecha)}</span> {a.nombre} · {a.tarea}</li>}
          />
        </div>
      </div>
    </li>
  )
}

function VistaHistoria({ persona, proyecto }) {
  if (!persona) {
    return <Vacio titulo="Elige un integrante">La historia se arma por persona: elígela en «Integrante».</Vacio>
  }
  const semanas = [...persona.historia].reverse()
  return (
    <section aria-label={`Historia semanal de ${persona.nombre}`}>
      <div className="head subhead">
        <div>
          <TituloConAyuda
            as="h3"
            texto={`Historia de ${persona.nombre}`}
            ayuda="Semana a semana: las tareas que planificó en Notion (por su fecha de inicio o, si no tiene, su fecha límite), con sus horas y puntos, frente a los commits, documentos, adjuntos y notas de avance que subió esa semana. Una tarea sin terminar que se pasó a una semana posterior se marca como postergada; la regla R6 lo avisa en el Dashboard."
          >
            Historia de {persona.nombre}
          </TituloConAyuda>
          <p className="muted">Lo que planificó frente a lo que subió, de la semana más reciente a la primera.</p>
        </div>
      </div>
      {semanas.length === 0 ? (
        <Vacio titulo="Sin semanas que mostrar">
          No tiene tareas con fecha ni evidencia con fecha en la última supervisión.
        </Vacio>
      ) : (
        <ol className="historia">
          {semanas.map(s => <Semana key={s.desde} semana={s} proyecto={proyecto} />)}
        </ol>
      )}
    </section>
  )
}

// -- Vista «Pull requests» --------------------------------------------------------

const RESULTADO_PR = {
  respaldado: { texto: 'Respaldado por su código', tono: 'ok' },
  codigo_de_otro: { texto: 'Código de otro integrante', tono: 'bad' },
  sin_cambios: { texto: 'Sin cambios', tono: 'bad' },
  sin_tarea: { texto: 'No menciona tarea', tono: 'warn' },
  solo_documentacion: { texto: 'Solo documentación', tono: 'neutro' },
}
const POR_PAGINA_PR = 9
const RESULTADO_TAREA_PR = {
  con_pr_propio: { texto: 'En un PR de su responsable', tono: 'ok' },
  en_pr_de_otro: { texto: 'En el PR de otro integrante', tono: 'bad' },
  sin_pr: { texto: 'Sin PR', tono: 'warn' },
}

/** Lo que dice cada PR frente al código que trae, y en qué PR está cada tarea en «Listo». */
function VistaPullRequests({ proyecto, filtro }) {
  const [estado, setEstado] = useState({ datos: null, error: null })
  const [refrescar, setRefrescar] = useState(0)
  const [resultado, setResultado] = useState('')
  const [mostrados, setMostrados] = useState(POR_PAGINA_PR)
  useEffect(() => {
    const control = new AbortController()
    setEstado({ datos: null, error: null })
    obtenerPullRequests(proyecto.id, { senal: control.signal, refrescar: refrescar > 0 })
      .then(datos => setEstado({ datos, error: null }))
      .catch(e => { if (e.name !== 'AbortError') setEstado({ datos: null, error: e.message }) })
    return () => control.abort()
  }, [proyecto.id, refrescar])

  const { datos, error } = estado
  if (error) return <ErrorReintentar mensaje={error} onReintentar={() => setRefrescar(n => n + 1)} />
  if (!datos) return <Esqueleto etiqueta="Leyendo los pull requests en GitHub…" lineas={5} />
  if (datos.estado !== 'ok') {
    return (
      <Vacio titulo={datos.estado === 'fallo' ? 'No se pudieron leer los pull requests' : 'Sin repositorio con enlace'}>
        {datos.mensaje}
        {datos.estado === 'fallo' && (
          <>{' '}<button type="button" className="enlace-boton" onClick={() => setRefrescar(n => n + 1)}>Reintentar</button></>
        )}
      </Vacio>
    )
  }

  const { resumen } = datos
  const prs = datos.pull_requests.filter(p =>
    (!resultado || p.resultado === resultado) && (!filtro || p.autor === filtro || p.autores_commits.includes(filtro)))
  const tareas = datos.tareas.filter(t =>
    !filtro || t.responsables.includes(filtro) || t.prs.some(p => p.autor === filtro))

  return (
    <section aria-label="Pull requests frente a su código" className="vista-prs">
      <div className="head subhead">
        <div>
          <TituloConAyuda
            as="h3"
            texto="¿Lo que dice cada pull request está en su código?"
            ayuda="Se leen los 30 pull requests más recientes de GitHub. De cada uno se toman las tareas que menciona en el título o la descripción (por ejemplo TA-022), quién escribió sus commits y qué archivos cambia. «Respaldado»: trae código de quien abrió el PR. «Código de otro integrante»: lo abrió una persona, pero los commits son de otra. «Solo documentación»: no cambia archivos de código (es lo esperado en un spike teórico). No se usa IA: solo códigos de tarea, autores y tipos de archivo."
          >
            ¿Lo que dice cada pull request está en su código?
          </TituloConAyuda>
          <p className="muted">
            {resumen.prs === 0
              ? 'El repositorio todavía no tiene pull requests.'
              : `${resumen.respaldado} de ${resumen.prs} pull requests traen código de quien los abrió.`}
          </p>
        </div>
        <div className="acciones">
          <label>
            Resultado
            <select value={resultado} onChange={e => { setResultado(e.target.value); setMostrados(POR_PAGINA_PR) }}>
              <option value="">Todos</option>
              {Object.entries(RESULTADO_PR).map(([clave, r]) => (
                <option key={clave} value={clave}>{r.texto} ({resumen[clave] ?? 0})</option>
              ))}
            </select>
          </label>
          <Boton variante="secundario" icono={RefreshCw} onClick={() => setRefrescar(n => n + 1)}>
            Volver a leer
          </Boton>
        </div>
      </div>
      {datos.aviso && <p className="nota-aviso small">{datos.aviso}</p>}

      {resumen.prs > 0 && (
        <ul className="tarjetas-pr">
          {prs.length === 0 && <li className="muted">Ningún pull request coincide con el filtro.</li>}
          {prs.slice(0, mostrados).map(p => (
            <li key={p.numero} className="tarjeta-pr" data-resultado={p.resultado}>
              <div className="tarjeta-pr-cab">
                <span className="pr-numero"><GitPullRequest size={16} aria-hidden="true" />#{p.numero}</span>
                <Pill tono={RESULTADO_PR[p.resultado].tono}>{RESULTADO_PR[p.resultado].texto}</Pill>
              </div>
              <b className="pr-titulo">{p.titulo}</b>
              <div className="pr-autor small">
                <Iniciales nombre={p.autor} /> {p.autor}
                {p.estado && <span className="muted"> · {p.estado === 'fusionado' ? 'fusionado' : p.estado === 'open' ? 'abierto' : 'cerrado'}</span>}
                {p.fecha && <span className="muted"> · {fechaCorta(p.fecha.slice(0, 10))}</span>}
              </div>
              <p className="pr-mensaje">{p.mensaje}</p>
              {p.observaciones.length > 0 && (
                <ul className="pr-observaciones small">
                  {p.observaciones.map(o => <li key={o}>{o}</li>)}
                </ul>
              )}
              <div className="pr-cifras small muted">
                {p.commits} {p.commits === 1 ? 'commit' : 'commits'}
                {p.autores_commits && ` de ${p.autores_commits}`} · {p.archivos_codigo} de {p.archivos_total} archivos son código
              </div>
              {p.url && (
                <a className="small pr-enlace" href={p.url} target="_blank" rel="noreferrer">
                  Abrir el PR #{p.numero} en GitHub<span className="solo-lectores"> (se abre en otra pestaña)</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      {prs.length > mostrados && (
        <div className="mas-prs">
          <Boton variante="secundario" onClick={() => setMostrados(n => n + POR_PAGINA_PR)}>
            Mostrar {Math.min(POR_PAGINA_PR, prs.length - mostrados)} más ({prs.length - mostrados} restantes)
          </Boton>
        </div>
      )}

      <h3 className="seccion">Tareas en «Listo» y su pull request</h3>
      <Tabla
        columnas={['Tarea', 'Responsable', 'Resultado', 'Pull requests']}
        vacio="No hay tareas en «Listo» con código para buscar."
        filas={tareas.map(t => [
          <b key="t">{t.tarea}</b>,
          t.responsables.length ? t.responsables.join(', ') : 'Sin responsable',
          <div key="r">
            <Pill tono={RESULTADO_TAREA_PR[t.resultado].tono}>{RESULTADO_TAREA_PR[t.resultado].texto}</Pill>
            <div className="small">{t.mensaje}</div>
          </div>,
          t.prs.length
            ? <ul key="p" className="lista-evidencia small">{t.prs.map(p => (
              <li key={p.numero}>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">PR #{p.numero}</a> : `PR #${p.numero}`} de {p.autor}</li>
            ))}</ul>
            : <span key="p" className="muted">—</span>,
        ])}
      />
    </section>
  )
}

// -- Pestaña ----------------------------------------------------------------------

const VISTAS = { avance: 'Avance', verificacion: 'Verificación', prs: 'Pull requests', historia: 'Historia semanal' }

export default function IntegrantesApi({ proyecto, onDashboard }) {
  const { datos, error, reintentar } = useConsulta(obtenerIntegrantes, proyecto.id)
  const [filtro, setFiltro] = useState('')
  const [resumen, setResumen] = useState(null)
  const [vista, setVista] = useState('avance')

  if (error) return <ErrorReintentar mensaje={error} onReintentar={reintentar} />
  if (!datos) return <Esqueleto etiqueta="Cargando el avance por integrante…" lineas={5} />

  const { totales } = datos
  const visibles = datos.integrantes.filter(i => !filtro || i.nombre === filtro)
  const seleccionado = datos.integrantes.find(i => i.nombre === resumen)
  const sinEvidencia = totales.tareas + totales.commits + totales.documentos === 0
  const persona = datos.integrantes.find(i => i.nombre === filtro)
    ?? datos.integrantes.find(i => i.registrado) ?? datos.integrantes[0]

  return (
    <>
      <article className="card">
        <div className="head">
          <div className="cabecera-tarjeta sin-margen">
            <IconoCaja icono={Users} tono="azul" />
            <div>
              <h2>Avance por integrante</h2>
              <p className="muted">
                Última supervisión: {totales.tareas} tareas de Notion, {totales.commits} commits y
                {' '}{totales.documentos} documentos.
              </p>
            </div>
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
          <p className="nota-aviso small">
            <b>Sin vincular en GitHub:</b>{' '}
            {datos.github_sin_vincular.map(u => `${u.usuario} (${u.commits})`).join(', ')}. Sus commits
            no cuentan para ningún integrante; agrégalos en «Editar proyecto» si son de alguien del equipo.
          </p>
        )}

        <div className="segmentos" role="tablist" aria-label="Vista de integrantes">
          {Object.entries(VISTAS).map(([clave, etiqueta]) => (
            <button key={clave} role="tab" aria-selected={vista === clave} onClick={() => setVista(clave)}>
              {etiqueta}
            </button>
          ))}
        </div>

        {vista === 'avance' && (
          <VistaAvance visibles={visibles} sinEvidencia={sinEvidencia}
            onResumen={setResumen} onDashboard={onDashboard} />
        )}
        {vista === 'verificacion' && datos.verificacion && (
          <VerificacionDeclarado verificacion={datos.verificacion} filtro={filtro} proyecto={proyecto} />
        )}
        {vista === 'prs' && <VistaPullRequests proyecto={proyecto} filtro={filtro} />}
        {vista === 'historia' && <VistaHistoria persona={persona} proyecto={proyecto} />}
      </article>

      {vista === 'avance' && seleccionado && (
        <ResumenIntegrante integrante={seleccionado} proyecto={proyecto} onCerrar={() => setResumen(null)} />
      )}
    </>
  )
}
