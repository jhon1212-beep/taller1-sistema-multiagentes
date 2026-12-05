/**
 * TA-005 · Componentes base de interfaz
 *
 * Primitivas reutilizables del sistema visual (EN-UI-001). Toda vista debe
 * construirse con estas piezas para que el estilo quede en un solo lugar.
 */

import { forwardRef, useEffect, useId, useRef, useState } from 'react'
import { ChevronRight, House } from 'lucide-react'
import { fechaHoraLima, haceCuanto } from '../datos/fechas.js'

const clases = (...xs) => xs.filter(Boolean).join(' ')

/** Indicador de estado. tono: 'neutro' | 'ok' | 'warn' | 'bad' */
export function Pill({ tono = 'neutro', children }) {
  const mapa = { ok: 'pill-ok', warn: 'pill-warn', bad: 'pill-bad', neutro: '' }
  return <span className={clases('pill', mapa[tono])}>{children}</span>
}

/** Botón. variante: 'primario' | 'secundario' | 'peligro'. icono: un ícono de lucide-react. */
export const Boton = forwardRef(function Boton({ variante = 'primario', icono: Icono, className, children, ...props }, ref) {
  const mapa = { primario: '', secundario: 'btn-sec', peligro: 'btn-danger' }
  return (
    <button ref={ref} className={clases('btn', mapa[variante], className)} {...props}>
      {Icono && <Icono size={18} strokeWidth={2.2} aria-hidden="true" />}
      {children}
    </button>
  )
})

/** Cuadro de color con un ícono (encabezados, cifras, tarjetas). tono: azul | verde | naranja | violeta | rojo */
export function IconoCaja({ icono: Icono, tono = 'azul', size = 22 }) {
  return (
    <span className={clases('icono-caja', `tono-${tono}`)} aria-hidden="true">
      <Icono size={size} strokeWidth={2} />
    </span>
  )
}

/** Iniciales de una persona en un círculo de color (el color sale del nombre). */
export function Iniciales({ nombre }) {
  const palabras = String(nombre ?? '?').replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean)
  const letras = (palabras.length > 1 ? palabras[0][0] + palabras[1][0] : (palabras[0] ?? '?').slice(0, 2)).toUpperCase()
  const tonos = ['azul', 'verde', 'naranja', 'violeta', 'rojo']
  const tono = tonos[[...String(nombre ?? '')].reduce((a, c) => a + c.charCodeAt(0), 0) % tonos.length]
  return <span className={clases('iniciales', `tono-${tono}`)} aria-hidden="true">{letras}</span>
}

/** Franja de cifras del encabezado de una vista: [{ icono, tono, valor, etiqueta }]. */
export function FranjaResumen({ items, etiqueta }) {
  return (
    <section className="franja-resumen" aria-label={etiqueta}>
      {items.map(i => (
        <div key={i.etiqueta} className="franja-item">
          <IconoCaja icono={i.icono} tono={i.tono} />
          <div>
            <strong className={i.alerta ? 'cifra-alerta' : undefined}>{i.valor}</strong>
            <span>{i.etiqueta}</span>
          </div>
        </div>
      ))}
    </section>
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
  // Se muestra al pasar el cursor, al enfocar con el teclado o al tocar (teléfono).
  // Va en posición fija para que no la recorte una tabla con desplazamiento lateral.
  const idPropio = useId()
  const idTexto = id ?? `ayuda${idPropio.replace(/:/g, '')}`
  const [visible, setVisible] = useState(false)
  const [posicion, setPosicion] = useState(null)
  const boton = useRef(null)

  useEffect(() => {
    if (!visible) return undefined
    const ubicar = () => {
      const r = boton.current?.getBoundingClientRect()
      if (!r) return
      const ancho = Math.min(280, window.innerWidth - 16)
      setPosicion({ top: r.bottom + 8, left: Math.max(8, Math.min(r.left, window.innerWidth - ancho - 8)), width: ancho })
    }
    ubicar()
    window.addEventListener('scroll', ubicar, true)
    window.addEventListener('resize', ubicar)
    return () => {
      window.removeEventListener('scroll', ubicar, true)
      window.removeEventListener('resize', ubicar)
    }
  }, [visible])

  return (
    <span
      className="ayuda"
      // Solo el ratón abre y cierra al pasar; en pantallas táctiles se abre al tocar
      // y se cierra al tocar fuera (blur) o con Esc.
      onPointerEnter={e => { if (e.pointerType === 'mouse') setVisible(true) }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') setVisible(false) }}
    >
      <button
        ref={boton}
        type="button"
        className="ayuda-btn"
        aria-label={`Cómo se calcula: ${etiqueta}`}
        aria-describedby={idTexto}
        aria-expanded={visible}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        onClick={() => setVisible(true)}
        onKeyDown={e => { if (e.key === 'Escape') setVisible(false) }}
      >
        ?
      </button>
      <span
        role="tooltip"
        id={idTexto}
        className={clases('ayuda-texto', visible && 'ayuda-visible')}
        style={visible && posicion ? { position: 'fixed', top: posicion.top, left: posicion.left, width: posicion.width } : undefined}
      >
        {children}
      </span>
    </span>
  )
}

/**
 * Título de sección con su «?» al lado. La ayuda va fuera del título para que
 * el nombre accesible del título siga siendo solo su texto.
 */
export function TituloConAyuda({ as: Etiqueta = 'h2', texto, ayuda, children, ...props }) {
  return (
    <div className="titulo-ayuda">
      <Etiqueta {...props}>{children}</Etiqueta>
      <Ayuda etiqueta={texto}>{ayuda}</Ayuda>
    </div>
  )
}

/** Título de columna con su «?» al lado. */
export function ConAyuda({ texto, children }) {
  return (
    <span className="con-ayuda">
      {texto}
      <Ayuda etiqueta={texto}>{children}</Ayuda>
    </span>
  )
}

/** Cifra destacada con etiqueta, detalle y ayuda opcionales. */
export function Estadistica({ etiqueta, valor, detalle, ayuda, icono, tono = 'azul', children }) {
  return (
    <div className={clases('card stat', icono && 'stat-con-icono')} data-tono={icono ? tono : undefined}>
      <div className="stat-cab">
        {icono && <IconoCaja icono={icono} tono={tono} size={20} />}
        <small>
          {etiqueta}
          {ayuda}
        </small>
      </div>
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
    <div className="tabla-wrap" tabIndex={0} role="region" aria-label="Tabla desplazable">
      <table>
        <thead>
          <tr>{columnas.map((c, i) => <th key={typeof c === 'string' ? c : i}>{c}</th>)}</tr>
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
export function Tabs({ opciones, activa, onCambio, iconos = {} }) {
  return (
    <div className="tabs" role="tablist">
      {Object.entries(opciones).map(([clave, etiqueta]) => {
        const Icono = iconos[clave]
        return (
          <button
            key={clave}
            role="tab"
            aria-selected={clave === activa}
            onClick={() => onCambio(clave)}
          >
            {Icono && <Icono size={18} strokeWidth={2} aria-hidden="true" />}
            {etiqueta}
          </button>
        )
      })}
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

/**
 * Marcador de carga con la forma del contenido que viene. El texto queda para
 * lectores de pantalla; las barras grises son decorativas.
 */
export function Esqueleto({ etiqueta = 'Cargando…', lineas = 3, tarjetas = 0 }) {
  return (
    <div className="esqueleto" role="status" aria-live="polite">
      <span className="solo-lector">{etiqueta}</span>
      {tarjetas > 0 && (
        <div className="grid cuatro" aria-hidden="true">
          {Array.from({ length: tarjetas }, (_, i) => <div key={i} className="card esq-tarjeta" />)}
        </div>
      )}
      {Array.from({ length: lineas }, (_, i) => (
        <div key={i} className="esq-linea" aria-hidden="true" style={{ width: `${92 - (i % 3) * 14}%` }} />
      ))}
    </div>
  )
}

/** Error de conexión con la opción de volver a pedir los datos. */
export function ErrorReintentar({ titulo = 'No se pudo consultar el servidor', mensaje, onReintentar }) {
  return (
    <div className="error error-reintentar" role="alert">
      <div>
        <b>{titulo}</b>
        {mensaje && <><br />{mensaje}</>}
      </div>
      {onReintentar && <Boton variante="secundario" onClick={onReintentar}>Reintentar</Boton>}
    </div>
  )
}

/** Estado vacío: qué falta y qué hacer, con una acción opcional. */
export function Vacio({ titulo, children, accion }) {
  return (
    <div className="vacio">
      <b>{titulo}</b>
      {children && <p className="muted">{children}</p>}
      {accion}
    </div>
  )
}

/**
 * Serie corta de valores como línea (sparkline). La descripción con todos los
 * valores va en aria-label, así que el dibujo no es la única forma de leerla.
 */
export function Tendencia({ valores, descripcion, ancho = 120, alto = 28 }) {
  const puntos = valores.map((v, i) => [i, v]).filter(([, v]) => typeof v === 'number')
  if (puntos.length < 2) return null
  const ys = puntos.map(([, v]) => v)
  const min = Math.min(...ys)
  const max = Math.max(...ys)
  const rango = max - min || 1
  const paso = (ancho - 4) / Math.max(valores.length - 1, 1)
  const xy = puntos.map(([i, v]) => [2 + i * paso, alto - 3 - ((v - min) / rango) * (alto - 6)])
  const [ux, uy] = xy[xy.length - 1]
  return (
    <svg className="tendencia" viewBox={`0 0 ${ancho} ${alto}`} width={ancho} height={alto}
      role="img" aria-label={descripcion}>
      <polyline points={xy.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')} />
      <circle cx={ux} cy={uy} r="2.5" />
    </svg>
  )
}

/** Campo de formulario con etiqueta asociada. */
export function Campo({ etiqueta, as = 'input', ayuda, icono: Icono, ...props }) {
  const Etiqueta = as
  return (
    <label>
      {etiqueta}
      {Icono
        ? <span className="campo-con-icono"><Icono size={18} aria-hidden="true" /><Etiqueta {...props} /></span>
        : <Etiqueta {...props} />}
      {ayuda && <span className="small muted">{ayuda}</span>}
    </label>
  )
}

/**
 * Campo de contraseña con botón para mostrarla u ocultarla y aviso de Bloq Mayús.
 * Empieza oculta. El botón queda fuera del <label> para que el nombre accesible
 * del campo siga siendo solo la etiqueta.
 */
export function CampoClave({ etiqueta, ayuda, icono: Icono, ...props }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const [mayusculas, setMayusculas] = useState(false)
  const revisarMayusculas = e => setMayusculas(Boolean(e.getModifierState?.('CapsLock')))
  return (
    <div className="campo-clave">
      <label htmlFor={id}>{etiqueta}</label>
      <div className={`campo-clave-entrada${Icono ? ' campo-con-icono' : ''}`}>
        {Icono && <Icono size={18} aria-hidden="true" />}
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
/**
 * Encabezado de una vista: ruta («Mis proyectos / Detalle»), ícono, título,
 * descripción y la acción principal a la derecha.
 */
export function Encabezado({ antetitulo, titulo, descripcion, accion, icono }) {
  const migas = antetitulo ? antetitulo.split(' / ') : []
  return (
    <div className="head encabezado">
      <div className="encabezado-texto">
        {migas.length > 0 && (
          <nav className="migas" aria-label="Ruta">
            <House size={16} aria-hidden="true" />
            {migas.map((m, i) => (
              <span key={m} className="miga">
                <ChevronRight size={14} aria-hidden="true" />
                <span aria-current={i === migas.length - 1 ? 'page' : undefined}>{m}</span>
              </span>
            ))}
          </nav>
        )}
        <div className="titulo-con-icono">
          {icono && <IconoCaja icono={icono} tono="azul" size={26} />}
          <h1>{titulo}</h1>
        </div>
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

/** Fecha y hora en Lima con el tiempo transcurrido: «12/10/2026 10:30 · hace 3 días». */
export function FechaLima({ valor }) {
  if (!valor) return <span className="muted">—</span>
  const relativa = haceCuanto(valor)
  return (
    <time dateTime={valor} className="fecha-lima">
      {fechaHoraLima(valor)}
      {relativa && <small className="muted"> · {relativa}</small>}
    </time>
  )
}
