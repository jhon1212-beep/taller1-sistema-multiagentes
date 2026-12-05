/** EN-UI-001 · Muestrario del sistema visual compartido. */
import { Boton, Campo, Encabezado, Pill, Tabla } from '../componentes/UI.jsx'
import { Layers } from 'lucide-react'

const COLORES = [
  ['brand', 'Marca'],
  ['marcador', 'Sección activa'],
  ['brand2', 'Acción'],
  ['ok', 'Éxito'],
  ['warn', 'Atención'],
  ['bad', 'Error'],
]

const ESCALA = [
  ['--fs-kpi', '30px', 'Cifras KPI y título de página'],
  ['--fs-h2', '22px', 'Título de sección'],
  ['--fs-lg', '16.5px', 'Subtítulo'],
  ['--fs-h3', '16px', 'Título de tarjeta'],
  ['--fs-base', '15px', 'Cuerpo'],
  ['--fs-sm', '13px', 'Texto de apoyo'],
  ['--fs-xs', '12px', 'Etiquetas'],
]

export default function SistemaVisual({ onEjemplo }) {
  return (
    <>
      <Encabezado
        antetitulo="Sistema visual / Guía"
        titulo="Diseño compartido"
        icono={Layers}
        descripcion="Tokens y componentes que consumen todas las vistas."
      />

      <article className="card">
        <h3>Cinco colores de referencia</h3>
        <div className="muestras">
          {COLORES.map(([token, etiqueta]) => (
            <div className="muestra" key={token} style={{ background: `var(--${token})`, color: token === 'marcador' ? 'var(--ink)' : undefined }}>
              {etiqueta}
              <br />
              <code>--{token}</code>
            </div>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 'var(--sp-4)' }}>
          Superficies, bordes y textos consumen también los tokens semánticos.
        </p>
      </article>

      <article className="card">
        <h3>Escala tipográfica</h3>
        <Tabla columnas={['Token', 'Tamaño', 'Uso']} filas={ESCALA.map(f => [<code key={f[0]}>{f[0]}</code>, f[1], f[2]])} />
      </article>

      <article className="card">
        <h3>Componentes base</h3>
        <div className="acciones">
          <Boton onClick={onEjemplo}>Botón</Boton>
          <Boton variante="secundario">Secundario</Boton>
          <Boton variante="peligro">Peligro</Boton>
          <Pill tono="ok">ok</Pill>
          <Pill tono="warn">warn</Pill>
          <Pill tono="bad">bad</Pill>
          <Pill>neutro</Pill>
        </div>
        <Campo etiqueta="Campo de formulario" placeholder="Ejemplo de campo" />
        <p className="small muted">
          Tarjeta, tabla, pestañas, barra de progreso y aviso completan el conjunto base.
        </p>
      </article>
    </>
  )
}
