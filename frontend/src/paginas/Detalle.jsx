/** HU-003 / HU-004 · Detalle del proyecto con sus fuentes de evidencia. */
import { useEffect, useState } from 'react'
import {
  API_ACTIVA, ejecutarValidacion, obtenerCommits, obtenerDocumentos,
  obtenerTareas, obtenerValidaciones,
} from '../api.js'
import {
  Aviso, Ayuda, Boton, EnlaceExterno, Encabezado, ErrorReintentar, Esqueleto, Estadistica, FechaLima,
  Pill, Tabla, Tabs, Vacio, fechaCorta,
} from '../componentes/UI.jsx'
import { COMMITS, DOCUMENTOS, TAREAS, tonoEstado } from '../datos/demo.js'
import { duracion, enlaceEvidencia, mensajeError, tipoArchivo } from '../datos/supervision_api.js'
import IntegrantesApi from './Integrantes.jsx'
import { ArrowLeft, CalendarDays, Clock, ExternalLink, FileText, GitCommitHorizontal, Layers, LayoutDashboard, Search, ShieldCheck, Users } from 'lucide-react'
import { IconoCaja, Iniciales } from '../componentes/UI.jsx'
import { LogoDrive, LogoGithub, LogoNotion } from '../componentes/Marcas.jsx'
import { haceCuanto } from '../datos/fechas.js'

const ICONOS_PESTANA = {
  resumen: LayoutDashboard, github: LogoGithub, notion: LogoNotion, drive: LogoDrive,
  integrantes: Users, validacion: ShieldCheck,
}

/** Nombre con sus iniciales en un círculo de color. */
const Persona = ({ nombre }) => (
  <span className="con-iniciales"><Iniciales nombre={nombre} />{nombre}</span>
)

/** Cifras de una fuente sobre la evidencia guardada. */
function CifrasFuente({ items }) {
  return (
    <div className="cifras-fuente">
      {items.map(i => (
        <div key={i.etiqueta} className="cifra-fuente" data-tono={i.tono}>
          <IconoCaja icono={i.icono} tono={i.tono} />
          <div><strong>{i.valor}</strong><span>{i.etiqueta}</span></div>
        </div>
      ))}
    </div>
  )
}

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
        <div className="titulo-fuente">
          <span className="logo-fuente"><LogoNotion size={34} /></span>
          <div>
            <div className="eyebrow">HU-004 · CP-07 / CP-08</div>
            <h2>Tareas de Notion</h2>
            <p className="muted">Responsables, estados y fechas límite del equipo.</p>
          </div>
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
              t.responsable ? <Persona key="r" nombre={t.responsable} /> : 'Sin responsable',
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
function FuenteApi({ eyebrow, titulo, descripcion, unidad, estado, columnas, filas, logo: Logo, cifras, textoDe, autorDe, enlace }) {
  const { datos, error, reintentar } = estado
  // Búsqueda y filtro por autor sobre los registros ya cargados (no hace otra consulta).
  const [texto, setTexto] = useState('')
  const [autor, setAutor] = useState('')
  const items = datos?.items ?? []
  const autores = autorDe ? [...new Set(items.map(autorDe).filter(Boolean))].sort() : []
  const buscado = texto.trim().toLowerCase()
  const visibles = items.filter(i =>
    (!autor || autorDe(i) === autor) && (!buscado || (textoDe ? textoDe(i) : '').toLowerCase().includes(buscado)))
  return (
    <article className="card">
      <div className="head">
        <div className="titulo-fuente">
          {Logo && <span className="logo-fuente"><Logo size={34} /></span>}
          <div>
            <div className="eyebrow">{eyebrow}</div>
            <h2>{titulo}</h2>
            <p className="muted">{descripcion}</p>
          </div>
        </div>
        <div className="acciones">
        {enlace && /^https?:\/\//.test(enlace.href ?? '') && (
          <a className="btn secundario" href={enlace.href} target="_blank" rel="noreferrer">
            <ExternalLink size={18} aria-hidden="true" />{enlace.texto}
            <span className="solo-lectores"> (se abre en otra pestaña)</span>
          </a>
        )}
        {datos && datos.estado_fuente === 'no_configurada' && <Pill>No configurada</Pill>}
        {datos && datos.estado_fuente !== 'no_configurada' && (
          <Pill tono={datos.estado_fuente === 'ok' ? 'ok' : 'warn'}>{datos.total} {unidad}</Pill>
        )}
        </div>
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

      {datos && datos.estado_fuente !== 'no_configurada' && cifras && datos.items.length > 0 && (
        <CifrasFuente items={cifras(datos.items)} />
      )}

      {datos && datos.estado_fuente !== 'no_configurada' && textoDe && items.length > 0 && (
        <div className="barra-filtros">
          <label className="buscador">
            <span className="solo-lectores">Buscar en {titulo}</span>
            <span className="campo-con-icono">
              <Search size={18} aria-hidden="true" />
              <input type="search" placeholder="Buscar por mensaje, autor o SHA…" value={texto} onChange={e => setTexto(e.target.value)} />
            </span>
          </label>
          {autores.length > 1 && (
            <label className="filtro-autor">
              <span className="solo-lectores">Filtrar por autor</span>
              <span className="campo-con-icono">
                <Users size={18} aria-hidden="true" />
                <select value={autor} onChange={e => setAutor(e.target.value)}>
                  <option value="">Todos los autores</option>
                  {autores.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </span>
            </label>
          )}
          {(texto || autor) && <span className="small muted" role="status">{visibles.length} de {items.length}</span>}
        </div>
      )}

      {datos && datos.estado_fuente !== 'no_configurada' && <Tabla columnas={columnas} filas={filas(visibles)} vacio={items.length ? 'Ningún registro coincide con la búsqueda.' : 'Todavía no hay registros guardados: se guardan al ejecutar la supervisión desde el Dashboard.'} />}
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
      logo={LogoGithub}
      cifras={items => [
        { icono: GitCommitHorizontal, tono: 'azul', valor: items.length, etiqueta: 'Commits guardados' },
        { icono: Users, tono: 'verde', valor: new Set(items.map(c => c.autor)).size, etiqueta: 'Autores' },
        { icono: Clock, tono: 'naranja', valor: haceCuanto(items[0].fecha) || '—', etiqueta: 'Último commit' },
      ]}
      textoDe={c => `${c.mensaje} ${c.autor} ${c.sha}`}
      autorDe={c => c.autor}
      enlace={{ href: proyecto.github, texto: 'Abrir en GitHub' }}
      columnas={['Autor', 'Fecha', 'Mensaje', 'SHA corto', 'GitHub']}
      filas={items => items.map(c => [
        <Persona key="a" nombre={c.autor} />, <FechaLima key="f" valor={c.fecha} />, c.mensaje, <code key={c.sha}>{c.sha.slice(0, 7)}</code>,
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
      logo={LogoDrive}
      cifras={items => [
        { icono: FileText, tono: 'azul', valor: items.length, etiqueta: 'Documentos guardados' },
        { icono: Users, tono: 'verde', valor: new Set(items.map(d => d.ultimo_editor)).size, etiqueta: 'Editores' },
        { icono: Clock, tono: 'naranja', valor: haceCuanto(items[0].fecha) || '—', etiqueta: 'Último cambio' },
      ]}
      columnas={['Nombre', 'Último editor', 'Última modificación', 'Tipo', 'Drive']}
      filas={items => items.map(d => [
        d.nombre, <Persona key="e" nombre={d.ultimo_editor} />, <FechaLima key="f" valor={d.fecha} />, tipoArchivo(d.tipo),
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
        antetitulo={`Mis proyectos / ${proyecto.nombre}`}
        titulo={proyecto.nombre}
        icono={Layers}
        descripcion={`${proyecto.curso} · ${proyecto.integrantes}`}
        accion={
          <div className="acciones encabezado-acciones">
            <Pill tono={proyecto.activo === false ? 'warn' : 'ok'}>
              <span className="punto" aria-hidden="true" />{proyecto.activo === false ? 'Inactivo' : 'Activo'}
            </Pill>
            <span className="chip-fechas"><CalendarDays size={16} aria-hidden="true" />
              {fechaCorta(proyecto.inicio)} → {fechaCorta(proyecto.fin)}</span>
            <Boton variante="secundario" icono={ArrowLeft} onClick={onVolver}>
              Volver a Mis proyectos
            </Boton>
          </div>
        }
      />

      <Tabs opciones={PESTANAS} activa={pestana} onCambio={setPestana} iconos={ICONOS_PESTANA} />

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
