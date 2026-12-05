/** HU-002 · Alta y edición de un proyecto académico. */
import { useState } from 'react'
import { API_ACTIVA, verificarNotion } from '../api.js'
import { nombresIntegrantes } from '../datos/proyectos_api.js'
import { Aviso, Boton, Campo, Encabezado } from '../componentes/UI.jsx'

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

export default function Formulario({ proyecto, onGuardar, onCancelar }) {
  const [datos, setDatos] = useState({ ...VACIO, ...(proyecto || {}) })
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
    if (!limpio.integrantes.split(',').some(v => v.trim())) {
      marcar(['integrantes'], 'Registra al menos un integrante.')
    }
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
      requestAnimationFrame(() => formulario.elements[primero]?.focus())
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
    onGuardar({ ...limpio, usuariosGithub: datos.usuariosGithub ?? {} })
  }

  return (
    <>
      <Encabezado
        antetitulo={`Mis proyectos / ${editando ? 'Editar' : 'Registrar'} proyecto`}
        titulo={editando ? 'Editar proyecto' : 'Registrar proyecto académico'}
        descripcion="Todos los campos son obligatorios salvo la carpeta de Google Drive. El equipo se registra como información del proyecto."
        accion={
          <Boton variante="secundario" onClick={onCancelar}>
            Volver a Mis proyectos
          </Boton>
        }
      />

      <form onSubmit={enviar} noValidate>
        <article className="card">
          <h3>1. Datos del proyecto</h3>
          <div className="grid dos">
            {campo('nombre', 'Nombre del proyecto')}
            {campo('curso', 'Curso')}
            {campo('inicio', 'Fecha de inicio', 'date')}
            {campo('fin', 'Fecha de fin', 'date')}
          </div>
          <Campo
            etiqueta="Integrantes del equipo (al menos uno; separados por coma)"
            as="textarea"
            name="integrantes"
            required
            aria-invalid={invalidos.integrantes ? 'true' : undefined}
            value={datos.integrantes}
            onChange={e => setDatos({ ...datos, integrantes: e.target.value })}
          />
          {API_ACTIVA && nombresIntegrantes(datos.integrantes).length > 0 && (
            <fieldset className="usuarios-github">
              <legend>Usuario de GitHub de cada integrante (opcional)</legend>
              <p className="small muted">
                Une los commits de cada integrante con sus tareas de Notion, para comprobar en la
                pestaña Integrantes que lo que el tablero da por hecho está en el repositorio. Si
                usa más de una cuenta, o git le pone otro nombre en otra PC, sepáralos con coma.
              </p>
              <div className="grid dos">
                {nombresIntegrantes(datos.integrantes).map(nombre => (
                  <Campo
                    key={nombre}
                    etiqueta={nombre}
                    name={`github-${nombre}`}
                    placeholder="usuario-de-github"
                    autoComplete="off"
                    spellCheck={false}
                    value={datos.usuariosGithub?.[nombre] ?? ''}
                    onChange={e => setDatos({
                      ...datos,
                      usuariosGithub: { ...datos.usuariosGithub, [nombre]: e.target.value },
                    })}
                  />
                ))}
              </div>
            </fieldset>
          )}
        </article>

        <article className="card">
          <h3>2. Fuentes de evidencia</h3>
          {campo('github', 'Repositorio de GitHub', 'url')}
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
                onClick={() => verificarEnlaceNotion()}
                disabled={verificacion.estado === 'cargando'}
              >
                Verificar acceso
              </Boton>
            </div>
          )}
          <ResultadoNotion verificacion={verificacion} />
          {campo(
            'drive',
            'Carpeta de Google Drive (opcional)',
            'url',
            'Déjalo vacío si el equipo no usa Drive: no se evalúa la regla R4 y la fuente aparece como «No configurada».',
          )}
        </article>

        <article className="card">
          <h3>3. Aplicación a verificar</h3>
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

        {error && <Aviso tipo="error">{error}</Aviso>}
        {confirmarSinNotion && (
          <Aviso>
            No se pudo verificar Notion. Si guardas igual, la fuente aparecerá como fallida hasta
            que la página esté conectada a la integración.
          </Aviso>
        )}

        <div className="acciones">
          <Boton type="submit" disabled={verificacion.estado === 'cargando'}>
            {confirmarSinNotion ? 'Guardar de todos modos' : 'Guardar proyecto'}
          </Boton>
          <Boton
            variante="secundario"
            type="button"
            onClick={() => {
              setDatos({ ...VACIO, ...(proyecto || {}) })
              setError('')
              setInvalidos({})
              setVerificacion({ estado: 'sin' })
              setConfirmarSinNotion(false)
            }}
          >
            Limpiar cambios
          </Boton>
        </div>
      </form>
    </>
  )
}
