/**
 * TA-016 · Historial de supervisión.
 *
 * HU-009 · Con API activa compara los cortes guardados en PostgreSQL (TA-018)
 * con I1–I4, alertas por regla y la validación CP-17 del día, y ofrece un
 * reporte imprimible que el navegador guarda como PDF.
 * Sin API se mantiene el historial de ejecuciones simuladas de la sesión.
 */
import { useEffect, useState } from 'react'
import { API_ACTIVA, obtenerHistorial } from '../api.js'
import { CalendarDays, ChartColumn, History, Layers, Printer, TrendingUp, Users } from 'lucide-react'
import { Aviso, Boton, Encabezado, ErrorReintentar, Esqueleto, FranjaResumen, IconoCaja, Pill, Tabla, Vacio, fechaCorta } from '../componentes/UI.jsx'
import { INDICADORES, REGLAS, formatoIndicador } from '../datos/indicadores.js'
import { diaCorte, duracion, mensajeError } from '../datos/supervision_api.js'

const IDS = ['I1', 'I2', 'I3', 'I4']

/**
 * Evolución de I1 (completadas) e I2 (pendientes) por corte. Son los dos
 * indicadores en porcentaje; I3 (tareas) e I4 (días) no comparten esa escala.
 */
function GraficoEvolucion({ cortes }) {
  const W = 520, H = 220, M = { i: 44, d: 16, a: 16, b: 34 }
  const x = i => M.i + (cortes.length === 1 ? 0 : (i * (W - M.i - M.d)) / (cortes.length - 1))
  const y = v => M.a + ((100 - v) * (H - M.a - M.b)) / 100
  const series = [
    { id: 'I1', color: 'var(--azul-tono)', nombre: 'I1 completadas' },
    { id: 'I2', color: 'var(--naranja-tono)', nombre: 'I2 pendientes' },
  ]
  const primero = cortes[0].indicadores.I1, ultimo = cortes[cortes.length - 1].indicadores.I1
  const cambio = typeof primero === 'number' && typeof ultimo === 'number' ? Math.round(ultimo - primero) : null
  const descripcion = cambio === null ? 'Sin datos de I1 suficientes.'
    : `I1 pasó de ${Math.round(primero)} % a ${Math.round(ultimo)} % entre el primer y el último corte (${cambio >= 0 ? '+' : ''}${cambio} puntos).`
  return (
    <figure className="grafico-evolucion">
      <figcaption><b>Evolución de I1 e I2</b></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Evolución de I1 e I2 en ${cortes.length} cortes. ${descripcion}`}>
        {[0, 25, 50, 75, 100].map(v => (
          <g key={v}>
            <line x1={M.i} x2={W - M.d} y1={y(v)} y2={y(v)} className="grafico-guia" />
            <text x={M.i - 8} y={y(v) + 4} textAnchor="end" className="grafico-texto">{v} %</text>
          </g>
        ))}
        {cortes.map((c, i) => (
          <text key={c.fecha_corte} x={x(i)} y={H - 10} textAnchor="middle" className="grafico-texto">
            {diaCorte(c.fecha_corte).slice(0, 5)}
          </text>
        ))}
        {series.map(sr => {
          const puntos = cortes.map((c, i) => [x(i), c.indicadores[sr.id]]).filter(([, v]) => typeof v === 'number')
          return (
            <g key={sr.id}>
              <polyline fill="none" stroke={sr.color} strokeWidth="3" strokeLinejoin="round"
                points={puntos.map(([px, v]) => `${px},${y(v)}`).join(' ')} />
              {puntos.map(([px, v], k) => <circle key={k} cx={px} cy={y(v)} r="5" fill="#fff" stroke={sr.color} strokeWidth="3" />)}
            </g>
          )
        })}
      </svg>
      <div className="grafico-leyenda">
        {series.map(sr => <span key={sr.id}><i style={{ background: sr.color }} />{sr.nombre}</span>)}
      </div>
      <p className="nota-info small">{descripcion}</p>
    </figure>
  )
}

export default function Historial(props) {
  return API_ACTIVA ? <HistorialApi {...props} /> : <HistorialDemo {...props} />
}

function HistorialDemo({ corridas, onDashboard }) {
  return (
    <>
      <Encabezado
        antetitulo="Historial / Supervisión"
        titulo="Historial de supervisión"
        descripcion="Ejecuciones simuladas durante esta sesión; se reinician al recargar."
      />
      <article className="card">
        <Tabla
          columnas={['Fecha', 'Resultado', 'Tipo de evidencia']}
          filas={corridas.map(c => [c.fecha, c.estado, 'Simulación del prototipo'])}
          vacio="No hay ejecuciones en esta sesión."
        />
        <Boton variante="secundario" onClick={onDashboard} style={{ marginTop: 'var(--sp-4)' }}>
          Ir al Dashboard
        </Boton>
      </article>
    </>
  )
}

/** Diferencia entre dos valores de un indicador, con signo («+10 pts», «−2»). */
function diferencia(id, antes, despues) {
  if (antes == null || despues == null) return '—'
  const d = Math.round((despues - antes) * 100) / 100
  if (d === 0) return 'sin cambio'
  const signo = d > 0 ? '+' : '−'
  const valor = String(Math.abs(d)).replace('.', ',')
  return id === 'I1' || id === 'I2' ? `${signo}${valor} pts` : `${signo}${valor}`
}

const textoAlertas = c =>
  c.total_alertas === 0
    ? '0'
    : `${c.total_alertas} (${Object.entries(c.alertas_por_regla).map(([r, n]) => `${r}: ${n}`).join(', ')})`

const textoValidacion = v => (v ? `${v.resultado} · ${duracion(v.duracion_ms)}` : 'Sin ejecutar')

function HistorialApi({ proyecto, onDashboard }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [comparar, setComparar] = useState({ a: null, b: null })
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!proyecto) return undefined
    const control = new AbortController()
    setDatos(null)
    setError('')
    obtenerHistorial(proyecto.id, { senal: control.signal })
      .then(r => {
        setDatos(r)
        const dias = r.cortes.map(c => c.fecha_corte)
        setComparar({ a: dias[Math.max(0, dias.length - 2)] ?? null, b: dias[dias.length - 1] ?? null })
      })
      .catch(e => { if (e.name !== 'AbortError') setError(mensajeError(e, 'No se pudo leer el historial')) })
    return () => control.abort()
  }, [proyecto, intento])

  if (!proyecto) {
    return (
      <>
        <Encabezado antetitulo="Historial / Supervisión" titulo="Historial de supervisión" />
        <Aviso>Elige un proyecto en «Mis proyectos» para ver sus cortes.</Aviso>
      </>
    )
  }

  const cortes = datos?.cortes ?? []
  const corteA = cortes.find(c => c.fecha_corte === comparar.a)
  const corteB = cortes.find(c => c.fecha_corte === comparar.b)
  const emitido = new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' })

  const selector = (clave, etiqueta) => (
    <label className="campo-corte">
      {etiqueta}
      <select value={comparar[clave] ?? ''} onChange={e => setComparar(c => ({ ...c, [clave]: e.target.value }))}>
        {cortes.map(c => <option key={c.fecha_corte} value={c.fecha_corte}>{diaCorte(c.fecha_corte)}</option>)}
      </select>
    </label>
  )

  return (
    <div className="reporte">
      <Encabezado
        antetitulo={`Mis proyectos / ${proyecto.nombre} / Historial de supervisión`}
        titulo="Historial de supervisión"
        icono={History}
        descripcion={`${proyecto.nombre} · ${proyecto.curso}. Cortes guardados en PostgreSQL, del más antiguo al más reciente.`}
        accion={
          <Boton className="no-imprimir" icono={Printer} onClick={() => window.print()} disabled={!cortes.length}>
            Imprimir reporte
          </Boton>
        }
      />

      <p className="solo-imprimir small">
        Reporte emitido el {emitido} (hora de Lima). Cada corte corresponde al fin del día indicado.
      </p>

      {error && <ErrorReintentar titulo="No se pudo leer el historial" mensaje={error} onReintentar={() => setIntento(n => n + 1)} />}
      {!datos && !error && <Esqueleto etiqueta="Cargando los cortes del proyecto…" lineas={5} />}

      {datos && cortes.length === 0 && (
        <Vacio
          titulo="Todavía no hay cortes guardados"
          accion={onDashboard && <Boton onClick={onDashboard}>Ir al Dashboard</Boton>}
        >
          Ejecuta la supervisión desde el Dashboard para crear el primero.
        </Vacio>
      )}

      {cortes.length > 0 && (
        <FranjaResumen etiqueta="Datos del proyecto" items={[
          { icono: Layers, tono: 'azul', valor: cortes.length, etiqueta: cortes.length === 1 ? 'Corte guardado' : 'Cortes guardados' },
          { icono: CalendarDays, tono: 'violeta', valor: `${fechaCorta(proyecto.inicio).slice(0, 5)}–${fechaCorta(proyecto.fin).slice(0, 5)}`, etiqueta: 'Periodo del proyecto' },
          { icono: Users, tono: 'verde', valor: String(proyecto.integrantes ?? '').split(',').filter(n => n.trim()).length, etiqueta: 'Integrantes' },
          { icono: TrendingUp, tono: 'verde', valor: formatoIndicador('I1', cortes[cortes.length - 1].indicadores.I1), etiqueta: 'Avance actual (I1)' },
        ]} />
      )}

      {cortes.length > 0 && (
        <article className="card" aria-labelledby="hist-cortes">
          <div className="head">
            <div className="cabecera-tarjeta">
              <IconoCaja icono={Layers} tono="azul" />
              <h2 id="hist-cortes">Cortes del proyecto</h2>
            </div>
            <Pill tono="ok">{datos.total_cortes} {datos.total_cortes === 1 ? 'corte' : 'cortes'}</Pill>
          </div>
          <Tabla
            columnas={['Fecha de corte', 'I1', 'I2', 'I3', 'I4', 'Alertas', 'Validación CP-17']}
            filas={cortes.map(c => [
              diaCorte(c.fecha_corte),
              ...IDS.map(id => <span key={id} className="chip-ind" data-ind={id}>{formatoIndicador(id, c.indicadores[id])}</span>),
              textoAlertas(c),
              textoValidacion(c.validacion),
            ])}
          />
          <p className="small muted">
            {IDS.map(id => `${id}: ${INDICADORES[id].etiqueta}`).join(' · ')}.{' '}
            {Object.entries(REGLAS).map(([r, x]) => `${r}: ${x.titulo}`).join(' · ')}.
          </p>
        </article>
      )}

      {cortes.length > 1 && corteA && corteB && (
        <article className="card" aria-labelledby="hist-comparar">
          <div className="head">
            <div className="cabecera-tarjeta">
              <IconoCaja icono={ChartColumn} tono="azul" />
              <h2 id="hist-comparar">Comparación entre cortes</h2>
            </div>
            <div className="acciones-corte no-imprimir">
              {selector('a', 'Corte anterior')}
              {selector('b', 'Corte posterior')}
            </div>
          </div>
          <Tabla
            columnas={['Indicador', diaCorte(corteA.fecha_corte), diaCorte(corteB.fecha_corte), 'Cambio']}
            filas={[
              ...IDS.map(id => [
                `${INDICADORES[id].etiqueta} (${id})`,
                formatoIndicador(id, corteA.indicadores[id]),
                formatoIndicador(id, corteB.indicadores[id]),
                diferencia(id, corteA.indicadores[id], corteB.indicadores[id]),
              ]),
              ['Alertas', textoAlertas(corteA), textoAlertas(corteB),
                diferencia('A', corteA.total_alertas, corteB.total_alertas)],
            ]}
          />
          <GraficoEvolucion cortes={cortes} />
        </article>
      )}

      <Boton className="no-imprimir" variante="secundario" onClick={onDashboard} style={{ marginTop: 'var(--sp-4)' }}>
        Ir al Dashboard
      </Boton>
    </div>
  )
}
