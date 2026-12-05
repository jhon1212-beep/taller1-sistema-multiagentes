/** HU-002 · Alta y edición de un proyecto académico. */
import { useState } from 'react'
import { API_ACTIVA, proponerVinculos, verificarDrive, verificarGithub, verificarNotion } from '../api.js'
import { filasDe, repetidos } from '../datos/proyectos_api.js'
import { ArrowLeft, Eraser, FilePlus2, FolderPen, Globe, Layers, Plug, Save, ShieldCheck, Sparkles, UserPlus, Users } from 'lucide-react'
import { Aviso, Boton, Campo, Encabezado, IconoCaja } from '../componentes/UI.jsx'
import { LogoDrive, LogoGithub, LogoNotion } from '../componentes/Marcas.jsx'

const VACIO = {
  nombre: '', curso: '', inicio: '', fin: '', integrantes: '',
  github: '', notion: '', drive: '', url: '', selector: '',
}

// Drive es opcional: hay equipos que no usan una carpeta compartida.
const OPCIONALES = ['drive']

const esURL = valor => {
  try {
    return ['http:', 'https:'].includes(new URL(valor).protocol)
  } catch {
    return false
  }
}

// Cada fuente debe apuntar a su servicio; GitHub además a un repositorio (usuario/repositorio).
const SERVICIO = {
  github: url => /(^|\.)github\.com$/.test(url.hostname) && url.pathname.split('/').filter(Boolean).length >= 2,
  notion: url => /(^|\.)notion\.(so|site|com)$/.test(url.hostname),
  drive: url => url.hostname === 'drive.google.com',
}
const esDelServicio = (clave, valor) => SERVICIO[clave](new URL(valor))

// Qué columna de la base usa el sistema para cada dato (respuesta de la verificación).
const DATOS_NOTION = [
  ['tarea', 'Tarea'],
  ['codigo', 'Código'],
  ['responsable', 'Responsable'],
  ['estado', 'Estado'],
  ['fecha_limite', 'Fecha límite'],
]

/** Resultado de «Verificar acceso» debajo del campo de Notion. */
function ResultadoNotion({ verificacion }) {
  if (verificacion.estado === 'cargando') {
    return <p className="small muted" role="status">Consultando Notion…</p>
  }
  if (verificacion.estado === 'error') {
    return <Aviso tipo="error">{verificacion.mensaje}</Aviso>
  }
  if (verificacion.estado !== 'ok') return null
  const r = verificacion.datos
  const columna = clave => {
    if (clave === 'responsable' && !r.columnas.responsable && r.columnas.responsable_respaldo) {
      return `${r.columnas.responsable_respaldo} (texto)`
    }
    return r.columnas[clave] ?? 'no encontrada'
  }
  return (
    <div className="aviso" role="status">
      <p>
        <strong>Base encontrada: «{r.titulo}»</strong> ({r.tareas} tareas)
        {r.es_pagina ? ' · se tomó de la página que pegaste' : ''}
      </p>
      <p className="small">
        {DATOS_NOTION.map(([clave, nombre]) => `${nombre} → ${columna(clave)}`).join(' · ')}
      </p>
      {r.avisos.length > 0 && (
        <ul className="small">
          {r.avisos.map(aviso => <li key={aviso}>{aviso}</li>)}
        </ul>
      )}
    </div>
  )
}

/** Cabecera de cada bloque del formulario: ícono en un cuadro de color, título y detalle. */
function CabeceraTarjeta({ icono, tono, titulo, detalle, id }) {
  return (
    <div className="cabecera-tarjeta">
      <IconoCaja icono={icono} tono={tono} />
      <div>
        <h3 id={id}>{titulo}</h3>
        {detalle && <p className="small muted">{detalle}</p>}
      </div>
    </div>
  )
}

/** Resultado de «Verificar acceso» de GitHub o Drive. */
function ResultadoFuente({ verificacion, fuente }) {
  if (verificacion.estado === 'cargando') {
    return <p className="small muted" role="status">Consultando {fuente === 'github' ? 'GitHub' : 'Google Drive'}…</p>
  }
  if (verificacion.estado === 'error') return <Aviso tipo="error">{verificacion.mensaje}</Aviso>
  if (verificacion.estado !== 'ok') return null
  const r = verificacion.datos
  return (
    <div className="aviso" role="status">
      {fuente === 'github' ? (
        <p>
          <strong>Repositorio encontrado: {r.repositorio}</strong> ({r.privado ? 'privado' : 'público'},
          rama {r.rama}) · {r.commits} commits de {r.autores.length} {r.autores.length === 1 ? 'autor' : 'autores'}
        </p>
      ) : (
        <p>
          <strong>Carpeta encontrada</strong> · {r.documentos} documentos de {r.editores.length}
          {' '}{r.editores.length === 1 ? 'editor' : 'editores'}
        </p>
      )}
      {r.aviso && <p className="small"><strong>Aviso:</strong> {r.aviso}</p>}
    </div>
  )
}

const FILA_VACIA = { nombre: '', notion: '', github: '', drive: '' }

/**
 * Integrantes y su vínculo 1 a 1 con Notion, GitHub y Drive. Las listas de cada
 * fuente salen de «Verificar acceso»; una identidad ya elegida no se ofrece de nuevo.
 */
function TablaIntegrantes({ filas, onCambio, opciones, marcas, invalido }) {
  const conVinculo = API_ACTIVA
  const usado = (campo, valor, propia) => filas.some((f, i) => i !== propia
    && String(f[campo] ?? '').split(',').map(v => v.trim().toLowerCase()).includes(valor.toLowerCase()))
  const cambiar = (i, campo, valor) => onCambio(filas.map((f, k) => (k === i ? { ...f, [campo]: valor } : f)))
  const marcada = (i, campo) => marcas.some(m => m.fila === i && m.campo === campo)
  const lista = (campo, i, valores) => (
    <datalist id={`opciones-${campo}-${i}`}>
      {valores.filter(v => !usado(campo, v.valor, i)).map(v => (
        <option key={v.valor} value={v.valor}>{v.detalle}</option>
      ))}
    </datalist>
  )
  return (
    <div className="tabla-integrantes" data-vinculo={conVinculo ? 'si' : 'no'}>
      <div className="fila-integrante cabecera" aria-hidden="true">
        <span>Integrante</span>
        {conVinculo && <><span>Persona en Notion</span><span>Usuario de GitHub</span><span>Usuario de Drive</span></>}
        <span />
      </div>
      {filas.map((f, i) => (
        <div className="fila-integrante" key={i}>
          <label>
            <span className="etiqueta-nombre">Integrante {i + 1}</span>
            <input value={f.nombre} placeholder="Nombre completo" autoComplete="off"
              aria-invalid={(invalido && !f.nombre.trim()) || marcada(i, 'nombre') ? 'true' : undefined}
              onChange={e => cambiar(i, 'nombre', e.target.value)} />
          </label>
          {conVinculo && (
            <>
              <label>
                <span className="etiqueta-corta" aria-hidden="true">Notion</span><span className="solo-lectores">Persona en Notion del integrante {i + 1}</span>
                <input value={f.notion} list={`opciones-notion-${i}`} placeholder="Responsable en Notion"
                  autoComplete="off" aria-invalid={marcada(i, 'notion') ? 'true' : undefined}
                  onChange={e => cambiar(i, 'notion', e.target.value)} />
                {lista('notion', i, opciones.notion)}
              </label>
              <label>
                <span className="etiqueta-corta" aria-hidden="true">GitHub</span><span className="solo-lectores">Usuario de GitHub del integrante {i + 1}</span>
                <input value={f.github} list={`opciones-github-${i}`} placeholder="usuario-de-github"
                  autoComplete="off" spellCheck={false} aria-invalid={marcada(i, 'github') ? 'true' : undefined}
                  onChange={e => cambiar(i, 'github', e.target.value)} />
                {lista('github', i, opciones.github)}
              </label>
              <label>
                <span className="etiqueta-corta" aria-hidden="true">Drive</span><span className="solo-lectores">Usuario de Drive del integrante {i + 1}</span>
                <input value={f.drive} list={`opciones-drive-${i}`} placeholder="Opcional"
                  autoComplete="off" aria-invalid={marcada(i, 'drive') ? 'true' : undefined}
                  onChange={e => cambiar(i, 'drive', e.target.value)} />
                {lista('drive', i, opciones.drive)}
              </label>
            </>
          )}
          <button type="button" className="quitar-fila" aria-label={`Quitar al integrante ${i + 1}`}
            disabled={filas.length === 1} onClick={() => onCambio(filas.filter((_, k) => k !== i))}>
            Quitar
          </button>
        </div>
      ))}
      <Boton variante="secundario" type="button" icono={UserPlus} onClick={() => onCambio([...filas, { ...FILA_VACIA }])}>
        Agregar integrante
      </Boton>
    </div>
  )
}

export default function Formulario({ proyecto, onGuardar, onCancelar }) {
  const [datos, setDatos] = useState(() => {
    const inicial = { ...VACIO, ...(proyecto || {}) }
    const filas = filasDe(inicial)
    return { ...inicial, filas: filas.length ? filas : [{ ...FILA_VACIA }] }
  })
  // «Verificar acceso» de GitHub y Drive, y la propuesta de vínculo de integrantes.
  const [verGithub, setVerGithub] = useState({ estado: 'sin' })
  const [verDrive, setVerDrive] = useState({ estado: 'sin' })
  const [propuesta, setPropuesta] = useState({ estado: 'sin' })
  const [marcas, setMarcas] = useState([])
  const [error, setError] = useState('')
  const [invalidos, setInvalidos] = useState({})
  // Verificación del enlace de Notion: { estado: 'sin' | 'cargando' | 'ok' | 'error', datos, mensaje, enlace }
  const [verificacion, setVerificacion] = useState({ estado: 'sin' })
  const [confirmarSinNotion, setConfirmarSinNotion] = useState(false)
  const editando = Boolean(proyecto)

  async function verificarEnlaceNotion(enlace = String(datos.notion ?? '').trim()) {
    if (!enlace || !esURL(enlace) || !esDelServicio('notion', enlace)) {
      const resultado = { estado: 'error', enlace, mensaje: 'Pega primero un enlace de Notion (de la base o de la página del grupo).' }
      setVerificacion(resultado)
      return resultado
    }
    setVerificacion({ estado: 'cargando', enlace })
    let resultado
    try {
      const datosVerificacion = await verificarNotion(enlace)
      resultado = datosVerificacion.ok
        ? { estado: 'ok', enlace, datos: datosVerificacion }
        : { estado: 'error', enlace, mensaje: datosVerificacion.mensaje }
    } catch (fallo) {
      resultado = { estado: 'error', enlace, mensaje: `No se pudo verificar: ${fallo.detalle || fallo.message}` }
    }
    setVerificacion(resultado)
    return resultado
  }

  async function verificarOtra(fuente) {
    const enlace = String(datos[fuente] ?? '').trim()
    const fijar = fuente === 'github' ? setVerGithub : setVerDrive
    if (!enlace || !esURL(enlace) || !esDelServicio(fuente, enlace)) {
      fijar({ estado: 'error', mensaje: fuente === 'github'
        ? 'Pega primero el enlace del repositorio (github.com/usuario/repositorio).'
        : 'Pega primero el enlace de la carpeta de Google Drive.' })
      return
    }
    fijar({ estado: 'cargando' })
    try {
      const r = await (fuente === 'github' ? verificarGithub : verificarDrive)(enlace)
      fijar(r.ok ? { estado: 'ok', datos: r } : { estado: 'error', mensaje: r.mensaje })
    } catch (fallo) {
      fijar({ estado: 'error', mensaje: `No se pudo verificar: ${fallo.detalle || fallo.message}` })
    }
  }

  // Opciones de cada columna: lo que encontraron las verificaciones y la propuesta.
  const opciones = {
    notion: (verificacion.datos?.personas ?? []).map(p => ({ valor: p.nombre, detalle: `${p.tareas} tareas` })),
    github: (verGithub.datos?.autores ?? []).map(a => ({
      valor: a.usuario, detalle: `${a.nombre && a.nombre !== a.usuario ? `${a.nombre} · ` : ''}${a.commits} commits`,
    })),
    drive: (verDrive.datos?.editores ?? []).map(e => ({ valor: e.nombre, detalle: `${e.documentos} documentos` })),
  }

  /** Arma las filas con la propuesta del servidor: una por persona de Notion. */
  async function proponer() {
    const notion = String(datos.notion ?? '').trim()
    const github = String(datos.github ?? '').trim()
    if (!notion || !github) {
      setPropuesta({ estado: 'error', mensaje: 'Primero pega los enlaces de Notion y GitHub.' })
      return
    }
    setPropuesta({ estado: 'cargando' })
    try {
      const r = await proponerVinculos({ notion, github, drive: String(datos.drive ?? '').trim() || null })
      if (!r.filas.length) {
        setPropuesta({ estado: 'error', mensaje: Object.values(r.errores)[0]
          ?? 'La base de Notion no tiene responsables todavía: agrega a los integrantes a mano.' })
        return
      }
      const actuales = datos.filas.filter(f => f.nombre.trim())
      const porNotion = new Map(actuales.map(f => [f.notion.trim().toLowerCase(), f]))
      const nuevas = r.filas.map(p => {
        const previa = porNotion.get(p.nombre_notion.toLowerCase())
        return previa
          ? { ...previa, github: previa.github || p.github || '', drive: previa.drive || p.drive || '' }
          : { nombre: p.nombre_notion, notion: p.nombre_notion, github: p.github ?? '', drive: p.drive ?? '' }
      })
      const restantes = actuales.filter(f => !r.filas.some(p => p.nombre_notion.toLowerCase() === f.notion.trim().toLowerCase()))
      setDatos({ ...datos, filas: [...nuevas, ...restantes] })
      const porCorreo = r.filas.filter(p => p.motivo_github === 'correo' || p.motivo_drive === 'correo').length
      const sinGithub = r.filas.filter(p => !p.github).length
      setPropuesta({ estado: 'ok', porCorreo, sinGithub, errores: r.errores })
    } catch (fallo) {
      setPropuesta({ estado: 'error', mensaje: `No se pudo proponer el vínculo: ${fallo.detalle || fallo.message}` })
    }
  }

  const campo = (clave, etiqueta, type = 'text', ayuda) => (
    <Campo
      etiqueta={etiqueta}
      type={type}
      name={clave}
      required={!OPCIONALES.includes(clave)}
      aria-invalid={invalidos[clave] ? 'true' : undefined}
      ayuda={ayuda}
      value={datos[clave] ?? ''}
      onChange={e => {
        setDatos({ ...datos, [clave]: e.target.value })
        if (clave === 'notion') {
          setVerificacion({ estado: 'sin' })
          setConfirmarSinNotion(false)
        }
        if (clave === 'github') setVerGithub({ estado: 'sin' })
        if (clave === 'drive') setVerDrive({ estado: 'sin' })
      }}
    />
  )

  async function enviar(e) {
    e.preventDefault()
    const formulario = e.target
    const limpio = Object.fromEntries(
      Object.keys(VACIO).map(k => [k, String(datos[k] ?? '').trim()]),
    )

    // TA-031 · H3: se validan todos los campos a la vez, se marcan los inválidos
    // (aria-invalid) y el foco va al primero.
    const errs = {}
    const mensajes = []
    const marcar = (claves, msg) => {
      claves.forEach(k => { errs[k] = true })
      mensajes.push(msg)
    }
    if (!limpio.nombre) marcar(['nombre'], 'El nombre del proyecto es obligatorio.')
    const faltan = Object.entries(limpio)
      .filter(([k, v]) => !v && k !== 'nombre' && k !== 'integrantes' && !OPCIONALES.includes(k))
      .map(([k]) => k)
    if (faltan.length) marcar(faltan, 'Completa todos los campos obligatorios.')
    const filas = datos.filas.filter(f => f.nombre.trim() || f.notion.trim() || f.github.trim() || f.drive.trim())
    if (!filas.some(f => f.nombre.trim())) {
      marcar(['integrantes'], 'Registra al menos un integrante.')
    } else if (filas.some(f => !f.nombre.trim())) {
      marcar(['integrantes'], 'Cada integrante necesita su nombre.')
    }
    const dobles = repetidos(filas)
    setMarcas(dobles.marcas)
    if (dobles.mensajes.length) marcar(['integrantes'], dobles.mensajes.join(' '))
    if (limpio.inicio && limpio.fin && limpio.inicio > limpio.fin) {
      marcar(['fin'], 'La fecha de fin debe ser igual o posterior a la fecha de inicio.')
    }
    const urlsMalas = ['github', 'notion', 'url', 'drive'].filter(k => limpio[k] && !esURL(limpio[k]))
    if (urlsMalas.length) {
      marcar(urlsMalas, 'Las referencias de fuentes y la URL pública deben ser direcciones HTTP o HTTPS válidas.')
    }
    const ajenas = ['github', 'notion', 'drive']
      .filter(k => limpio[k] && !urlsMalas.includes(k) && !esDelServicio(k, limpio[k]))
    if (ajenas.length) {
      marcar(ajenas, 'Cada fuente debe ser un enlace de su servicio: github.com/usuario/repositorio, una página de Notion y una carpeta de drive.google.com.')
    }

    if (mensajes.length) {
      setInvalidos(errs)
      setError(mensajes.join(' '))
      const primero = Object.keys(VACIO).find(k => errs[k])
      requestAnimationFrame(() => (primero === 'integrantes'
        ? formulario.querySelector('.tabla-integrantes [aria-invalid="true"], .tabla-integrantes input')
        : formulario.elements[primero])?.focus())
      return
    }

    setInvalidos({})
    setError('')

    // Con la API real se comprueba que el sistema vea la base de Notion. Si no la
    // ve, se avisa y se puede guardar igual con un segundo clic: la fuente quedará
    // en fallo hasta que se conecte la integración.
    if (API_ACTIVA && !confirmarSinNotion) {
      const vigente = verificacion.enlace === limpio.notion && verificacion.estado === 'ok'
        ? verificacion
        : await verificarEnlaceNotion(limpio.notion)
      if (vigente.estado !== 'ok') {
        setConfirmarSinNotion(true)
        return
      }
    }
    const filasFinales = filas.map(f => ({ ...f, nombre: f.nombre.trim() }))
    onGuardar({ ...limpio, filas: filasFinales, integrantes: filasFinales.map(f => f.nombre).join(', ') })
  }

  return (
    <>
      <Encabezado
        antetitulo={`Mis proyectos / ${editando ? 'Editar' : 'Registrar'} proyecto`}
        titulo={editando ? 'Editar proyecto' : 'Registrar proyecto académico'}
        icono={editando ? FolderPen : FilePlus2}
        descripcion="Todos los campos son obligatorios salvo la carpeta de Google Drive. El equipo se registra como información del proyecto."
        accion={
          <Boton variante="secundario" icono={ArrowLeft} onClick={onCancelar}>
            Volver a Mis proyectos
          </Boton>
        }
      />

      <form onSubmit={enviar} noValidate className="form-proyecto">
        <div className="form-columnas">
        <div className="form-columna">
        <article className="card">
          <CabeceraTarjeta icono={Layers} tono="verde" titulo="1. Datos del proyecto" detalle="Nombre, curso y periodo del proyecto." />
          <div className="grid dos">
            {campo('nombre', 'Nombre del proyecto')}
            {campo('curso', 'Curso')}
            {campo('inicio', 'Fecha de inicio', 'date')}
            {campo('fin', 'Fecha de fin', 'date')}
          </div>
        </article>

        <article className="card">
          <CabeceraTarjeta icono={Plug} tono="violeta" titulo="2. Fuentes de evidencia"
            detalle="Notion y GitHub son obligatorios; Drive es opcional. Verifica cada enlace antes de vincular a los integrantes." />
          <div className="fuente-titulo"><LogoGithub size={18} /> GitHub</div>
          {campo('github', 'Repositorio de GitHub', 'url')}
          {API_ACTIVA && (
            <div className="acciones">
              <Boton variante="secundario" type="button" icono={ShieldCheck} aria-label="Verificar acceso a GitHub"
                onClick={() => verificarOtra('github')} disabled={verGithub.estado === 'cargando'}>
                Verificar acceso
              </Boton>
            </div>
          )}
          <ResultadoFuente verificacion={verGithub} fuente="github" />
          <div className="fuente-titulo"><LogoNotion size={18} /> Notion</div>
          {campo(
            'notion',
            'Notion del proyecto',
            'url',
            'Pega el enlace de la página del grupo (por ejemplo, la del Notion del docente) o el de su base de tareas (Backlog). La página debe estar conectada a la integración del sistema.',
          )}
          {API_ACTIVA && (
            <div className="acciones">
              <Boton
                variante="secundario"
                type="button"
                icono={ShieldCheck}
                aria-label="Verificar acceso a Notion"
                onClick={() => verificarEnlaceNotion()}
                disabled={verificacion.estado === 'cargando'}
              >
                Verificar acceso
              </Boton>
            </div>
          )}
          <ResultadoNotion verificacion={verificacion} />
          <div className="fuente-titulo"><LogoDrive size={18} /> Google Drive</div>
          {campo(
            'drive',
            'Carpeta de Google Drive (opcional)',
            'url',
            'Déjalo vacío si el equipo no usa Drive: no se evalúa la regla R4 y la fuente aparece como «No configurada».',
          )}
          {API_ACTIVA && String(datos.drive ?? '').trim() && (
            <div className="acciones">
              <Boton variante="secundario" type="button" icono={ShieldCheck} aria-label="Verificar acceso a Google Drive"
                onClick={() => verificarOtra('drive')} disabled={verDrive.estado === 'cargando'}>
                Verificar acceso
              </Boton>
            </div>
          )}
          <ResultadoFuente verificacion={verDrive} fuente="drive" />
        </article>
        </div>

        <div className="form-columna">

        <section className="card" aria-labelledby="titulo-integrantes">
          <div className="head subhead">
            <CabeceraTarjeta icono={Users} tono="azul" titulo="3. Integrantes y su vínculo" id="titulo-integrantes"
              detalle={API_ACTIVA
                ? 'Cada integrante con su persona de Notion y sus usuarios de GitHub y Drive. Una misma identidad no puede ir en dos integrantes.'
                : 'Al menos un integrante. No se crean cuentas para ellos.'} />
            {API_ACTIVA && (
              <Boton variante="secundario" type="button" icono={Sparkles} onClick={proponer}
                disabled={propuesta.estado === 'cargando'}>
                {propuesta.estado === 'cargando' ? 'Leyendo las fuentes…' : 'Proponer desde Notion y GitHub'}
              </Boton>
            )}
          </div>
          {propuesta.estado === 'error' && <Aviso tipo="error">{propuesta.mensaje}</Aviso>}
          {propuesta.estado === 'ok' && (
            <p className="nota-aviso small" role="status">
              Propuesta lista: una fila por responsable de Notion.
              {propuesta.porCorreo > 0 && ` ${propuesta.porCorreo === 1 ? '1 vinculado' : `${propuesta.porCorreo} vinculados`} por el mismo correo.`}
              {propuesta.sinGithub > 0 && ` ${propuesta.sinGithub} sin usuario de GitHub: elígelo de la lista o déjalo para después.`}
              {' '}Revisa antes de guardar.
            </p>
          )}
          <TablaIntegrantes
            filas={datos.filas}
            onCambio={filas => { setDatos({ ...datos, filas }); setMarcas([]) }}
            opciones={opciones}
            marcas={marcas}
            invalido={Boolean(invalidos.integrantes)}
          />
        </section>

        <article className="card">
          <CabeceraTarjeta icono={Globe} tono="naranja" titulo="4. Aplicación a verificar" detalle="La página pública que revisa la validación funcional (CP-17)." />
          <div className="grid dos">
            {campo('url', 'URL pública de la aplicación', 'url')}
            {campo('selector', 'Elemento a verificar (selector CSS)')}
          </div>
          <p className="small muted">
            {API_ACTIVA
              ? 'El sistema abre la URL con un navegador y comprueba que el elemento aparezca. Ejemplo: h1 o #formulario-login.'
              : 'Ejemplo: h1 o #formulario-login. En la demostración la verificación se representa con datos simulados.'}
          </p>
        </article>
        </div>
        </div>

        {error && <Aviso tipo="error">{error}</Aviso>}
        {confirmarSinNotion && (
          <Aviso>
            No se pudo verificar Notion. Si guardas igual, la fuente aparecerá como fallida hasta
            que la página esté conectada a la integración.
          </Aviso>
        )}

        <div className="acciones barra-guardar">
          <Boton variante="secundario" type="button" icono={ArrowLeft} className="btn-texto" onClick={onCancelar}>
            Cancelar
          </Boton>
          <span className="espaciador" />
          <Boton type="submit" icono={Save} disabled={verificacion.estado === 'cargando'}>
            {confirmarSinNotion ? 'Guardar de todos modos' : 'Guardar proyecto'}
          </Boton>
          <Boton
            variante="secundario"
            type="button"
            onClick={() => {
              const inicial = { ...VACIO, ...(proyecto || {}) }
              setDatos({ ...inicial, filas: filasDe(inicial).length ? filasDe(inicial) : [{ ...FILA_VACIA }] })
              setVerGithub({ estado: 'sin' })
              setVerDrive({ estado: 'sin' })
              setPropuesta({ estado: 'sin' })
              setMarcas([])
              setError('')
              setInvalidos({})
              setVerificacion({ estado: 'sin' })
              setConfirmarSinNotion(false)
            }}
            icono={Eraser}
          >
            Limpiar cambios
          </Boton>
        </div>
      </form>
    </>
  )
}
