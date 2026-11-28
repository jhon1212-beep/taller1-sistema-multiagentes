/**
 * TA-005 · Componentes base de interfaz
 *
 * Primitivas reutilizables del sistema visual (EN-UI-001). Toda vista debe
 * construirse con estas piezas para que el estilo quede en un solo lugar.
 */

import { useId, useState } from 'react'

const clases = (...xs) => xs.filter(Boolean).join(' ')

/** Indicador de estado. tono: 'neutro' | 'ok' | 'warn' | 'bad' */
export function Pill({ tono = 'neutro', children }) {
  const mapa = { ok: 'pill-ok', warn: 'pill-warn', bad: 'pill-bad', neutro: '' }
  return <span className={clases('pill', mapa[tono])}>{children}</span>
}

/** Botón. variante: 'primario' | 'secundario' | 'peligro' */
export function Boton({ variante = 'primario', className, children, ...props }) {
  const mapa = { primario: '', secundario: 'btn-sec', peligro: 'btn-danger' }
  return (
    <button className={clases('btn', mapa[variante], className)} {...props}>
      {children}
    </button>
  )
}

/** Contenedor de contenido. */
export function Tarjeta({ titulo, children, ...props }) {
  return (
    <article className="card" {...props}>
      {titulo && <h3>{titulo}</h3>}
      {children}
    </article>
  )
}

/**
 * HU-006 · Ayuda contextual con la fórmula de un indicador.
 *
 * Se abre con el ratón y con el teclado (foco) y se cierra con Esc sin mover el
 * foco (WCAG 1.4.13). El texto vive siempre en el DOM para que
 * aria-describedby lo lea un lector de pantalla.
 */
export function Ayuda({ id, etiqueta, children }) {
  const [visible, setVisible] = useState(false)
  return (
    <span
      className="ayuda"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      <button
        type="button"
        className="ayuda-btn"
        aria-label={`Cómo se calcula: ${etiqueta}`}
        aria-describedby={id}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        onKeyDown={e => { if (e.key === 'Escape') setVisible(false) }}
      >
        ?
      </button>
      <span role="tooltip" id={id} className={clases('ayuda-texto', visible && 'ayuda-visible')}>
        {children}
      </span>
    </span>
  )
}

/** Cifra destacada con etiqueta, detalle y ayuda opcionales. */
export function Estadistica({ etiqueta, valor, detalle, ayuda, children }) {
  return (
    <div className="card stat">
      <small>
        {etiqueta}
        {ayuda}
      </small>
      <strong>{valor}</strong>
      {children}
      {detalle && <small>{detalle}</small>}
    </div>
  )
}

/** Barra de progreso. porcentaje: 0-100 */
export function Barra({ porcentaje, etiqueta = 'Progreso' }) {
  const valor = Math.max(0, Math.min(100, Number(porcentaje) || 0))
  return (
    <div
      className="barra"
      role="progressbar"
      aria-label={etiqueta}
      aria-valuenow={valor}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${valor}%` }} />
    </div>
  )
}

/** Tabla con encabezados y filas ya formateadas. */
export function Tabla({ columnas, filas, vacio = 'Sin datos para mostrar.' }) {
  if (!filas.length) return <p className="muted">{vacio}</p>
  return (
    <div className="tabla-wrap">
      <table>
        <thead>
          <tr>{columnas.map(c => <th key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((fila, i) => (
            <tr key={i}>{fila.map((celda, j) => <td key={j}>{celda}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Enlace con forma de botón que abre el registro original (commit, tarea o
 * archivo) en una pestaña nueva. Sin URL muestra «—»: p. ej., datos de demostración.
 */
export function EnlaceExterno({ href, descripcion, children = 'Abrir' }) {
  if (!href) return <span className="muted">—</span>
  return (
    <a className="btn btn-sec btn-enlace" href={href} target="_blank" rel="noopener noreferrer"
      aria-label={descripcion}>
      {children}
    </a>
  )
}

/** Navegación por pestañas accesible. */
export function Tabs({ opciones, activa, onCambio }) {
  return (
    <div className="tabs" role="tablist">
      {Object.entries(opciones).map(([clave, etiqueta]) => (
        <button
          key={clave}
          role="tab"
          aria-selected={clave === activa}
          onClick={() => onCambio(clave)}
        >
          {etiqueta}
        </button>
      ))}
    </div>
  )
}

/** Mensaje informativo (aviso) o de error. */
export function Aviso({ tipo = 'info', children }) {
  return (
    <div className={tipo === 'error' ? 'error' : 'aviso'} role={tipo === 'error' ? 'alert' : undefined}>
      {children}
    </div>
  )
}

/** Campo de formulario con etiqueta asociada. */
export function Campo({ etiqueta, as = 'input', ayuda, ...props }) {
  const Etiqueta = as
  return (
    <label>
      {etiqueta}
      <Etiqueta {...props} />
      {ayuda && <span className="small muted">{ayuda}</span>}
    </label>
  )
}

/**
 * Campo de contraseña con botón para mostrarla u ocultarla y aviso de Bloq Mayús.
 * Empieza oculta. El botón queda fuera del <label> para que el nombre accesible
 * del campo siga siendo solo la etiqueta.
 */
export function CampoClave({ etiqueta, ayuda, ...props }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const [mayusculas, setMayusculas] = useState(false)
  const revisarMayusculas = e => setMayusculas(Boolean(e.getModifierState?.('CapsLock')))
  return (
    <div className="campo-clave">
      <label htmlFor={id}>{etiqueta}</label>
      <div className="campo-clave-entrada">
        <input
          id={id}
          {...props}
          type={visible ? 'text' : 'password'}
          onKeyDown={revisarMayusculas}
          onKeyUp={revisarMayusculas}
        />
        <button
          type="button"
          className="ver-clave"
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          onClick={() => setVisible(v => !v)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>
      {mayusculas && <p className="small aviso-mayus" role="status">Bloq Mayús está activado.</p>}
      {ayuda && <span className="small muted">{ayuda}</span>}
    </div>
  )
}

/** Encabezado de página: antetítulo, título, descripción y acción. */
export function Encabezado({ antetitulo, titulo, descripcion, accion }) {
  return (
    <div className="head">
      <div>
        {antetitulo && <div className="eyebrow">{antetitulo}</div>}
        <h1>{titulo}</h1>
        {descripcion && <p className="muted">{descripcion}</p>}
      </div>
      {accion}
    </div>
  )
}

/** Convierte una fecha ISO (aaaa-mm-dd) al formato visible dd/mm/aaaa. */
export function fechaCorta(iso) {
  const [a, m, d] = String(iso ?? '').split('-')
  return a && m && d ? `${d}/${m}/${a}` : String(iso ?? '')
}
