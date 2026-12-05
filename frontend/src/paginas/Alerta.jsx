/**
 * TA-016 · Detalle de una alerta con su causa y evidencia.
 * HU-007 · La alerta es una de R1–R5: se muestra la regla, la explicación y el
 * registro de origen (tarea, commit o documento) que la disparó.
 */
import { useState } from 'react'
import { Activity, ArrowLeft, Bell, Check, ChevronLeft, ChevronRight, CircleHelp, Layers, TriangleAlert } from 'lucide-react'
import { Aviso, Boton, EnlaceExterno, Encabezado, IconoCaja, Pill, fechaCorta } from '../componentes/UI.jsx'
import { FECHA_CORTE, DESCRIPCION_REGLAS } from '../datos/demo_supervision.js'
import { REGLAS, fechaHoraUtc } from '../datos/indicadores.js'
import { API_ACTIVA } from '../api.js'
import { textoCorte, tipoArchivo } from '../datos/supervision_api.js'

/** Filas «etiqueta: valor» de la evidencia, según de qué fuente venga. */
function filasEvidencia(ev, regla) {
  if (ev.tipo === 'tarea') {
    return [
      ['Tarea', ev.titulo],
      ['Responsable del equipo', ev.responsable ?? 'Sin responsable'],
      ['Estado', ev.estado],
      ['Fecha límite', ev.fecha_limite ? fechaCorta(ev.fecha_limite) : 'Sin fecha límite'],
      ['Última edición', fechaHoraUtc(ev.fecha)],
      ['Identificador', ev.id],
    ]
  }
  if (ev.tipo === 'commit') {
    return [
      [regla === 'R5' ? 'Commit' : 'Último commit', ev.titulo],
      ['Autor', ev.responsable],
      ['Fecha', fechaHoraUtc(ev.fecha)],
      ['SHA corto', ev.sha],
    ]
  }
  return [
    ['Último documento modificado', ev.titulo],
    ['Último editor', ev.responsable],
    ['Última modificación', fechaHoraUtc(ev.fecha)],
    ['Tipo de archivo', tipoArchivo(ev.tipo_archivo)],
    ['Identificador', ev.id],
  ]
}

export default function Alerta({ proyecto, alerta, alertas = [], onCambiar, onVolver }) {
  const [revisada, setRevisada] = useState(false)

  if (!alerta) {
    return (
      <>
        <Encabezado antetitulo="Dashboard / Detalle de alerta" titulo="Detalle de alerta" />
        <Aviso>Elige una alerta en el Dashboard para ver su explicación y su evidencia.</Aviso>
        <Boton variante="secundario" onClick={onVolver}>
          Volver al Dashboard
        </Boton>
      </>
    )
  }

  const regla = REGLAS[alerta.regla]
  // TA-040 · Con la API, la alerta trae el día de su corte; en la demo, el corte fijo del dataset.
  const corte = alerta.fecha_corte ? textoCorte(alerta.fecha_corte) : fechaHoraUtc(FECHA_CORTE)
  const origen = alerta.origen_explicacion === 'gemini' ? 'Gemini' : 'plantilla'

  const posicion = alertas.indexOf(alerta)
  const ir = paso => onCambiar?.(alertas[posicion + paso])

  return (
    <>
      <Encabezado
        antetitulo={`Dashboard / ${proyecto.nombre} / Alerta ${alerta.regla}`}
        titulo={regla.titulo}
        icono={TriangleAlert}
        descripcion={`${proyecto.nombre} · fecha de corte ${corte}`}
        accion={
          <Boton variante="secundario" icono={ArrowLeft} onClick={onVolver}>
            Volver al Dashboard
          </Boton>
        }
      />

      {posicion >= 0 && alertas.length > 1 && (
        <div className="navegar-alertas" role="group" aria-label="Otras alertas del corte">
          <button type="button" className="boton-icono" aria-label="Alerta anterior"
            disabled={posicion === 0} onClick={() => ir(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
          <span>Alerta {posicion + 1} de {alertas.length}</span>
          <button type="button" className="boton-icono" aria-label="Alerta siguiente"
            disabled={posicion === alertas.length - 1} onClick={() => ir(1)}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
      )}

      <div className="alerta-columnas">
        <div>
          <section className="card alerta-titulo" aria-label={`Alerta ${alerta.regla}`}>
            <IconoCaja icono={TriangleAlert} tono="rojo" size={30} />
            <div>
              <p className="alerta-proyecto">{proyecto.nombre}</p>
              <div className="alerta-cab">
                <Pill tono="bad"><span className="punto" aria-hidden="true" />Regla {alerta.regla}</Pill>
                <Pill>{regla.fuente}</Pill>
                <Pill>Explicación: {origen}</Pill>
              </div>
            </div>
          </section>

          <article className="card" aria-labelledby="alerta-explicacion">
            <div className="cabecera-tarjeta">
              <IconoCaja icono={CircleHelp} tono="naranja" />
              <h2 id="alerta-explicacion">¿Por qué se generó?</h2>
            </div>
            <p>{DESCRIPCION_REGLAS[alerta.regla]}</p>
            <p className="explicacion">{alerta.explicacion}</p>
            {alerta.regla === 'R5' && (
              <Aviso>
                Posible incoherencia entre el mensaje del commit y los archivos que modifica. No prueba
                que el estudiante haya mentido: un mensaje mal redactado o un commit combinado también la
                generan. Abra el commit para revisarlo.
              </Aviso>
            )}

            <div className="cabecera-tarjeta separada">
              <IconoCaja icono={Layers} tono="azul" />
              <h2 id="alerta-evidencia">Evidencia de origen</h2>
            </div>
            <dl className="filas-evidencia" aria-labelledby="alerta-evidencia">
              {filasEvidencia(alerta.evidencia, alerta.regla).map(([etiqueta, valor]) => (
                <div key={etiqueta}>
                  <dt><b>{etiqueta}:</b></dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            </dl>
            {alerta.evidencia.enlace && (
              <p>
                <EnlaceExterno href={alerta.evidencia.enlace}
                  descripcion={`Abrir la evidencia en ${regla.fuente} (pestaña nueva)`}>
                  Abrir la evidencia en {regla.fuente}
                </EnlaceExterno>
              </p>
            )}
          </article>

          <div className="acciones">
            <Boton icono={Check} onClick={() => setRevisada(true)}>
              {API_ACTIVA ? 'Marcar revisada' : 'Marcar revisada en demo'}
            </Boton>
          </div>
          {revisada && (
            <p role="status" style={{ marginTop: 'var(--sp-4)' }}>
              {API_ACTIVA
                ? 'Marcada como revisada en esta sesión.'
                : 'Revisada por el docente en esta demostración.'}
            </p>
          )}
        </div>

        <section className="alerta-lateral" aria-label="Estado de la alerta">
          <article className="card">
            <div className="cabecera-tarjeta">
              <IconoCaja icono={Activity} tono="azul" />
              <h3>Estado de la alerta</h3>
            </div>
            <p className={revisada ? 'estado-alerta revisada' : 'estado-alerta'}>
              <Bell size={18} aria-hidden="true" /> {revisada ? 'Revisada en esta sesión' : 'Abierta'}
            </p>
            <dl className="filas-evidencia compactas">
              <div><dt>Regla</dt><dd>{alerta.regla} · {regla.titulo}</dd></div>
              <div><dt>Fuente</dt><dd>{regla.fuente}</dd></div>
              <div><dt>Fecha de corte</dt><dd>{corte}</dd></div>
              <div><dt>Explicación</dt><dd>{origen === 'Gemini' ? 'Redactada por Gemini' : 'Plantilla fija'}</dd></div>
            </dl>
          </article>
          <p className="nota-info small">
            La alerta describe una situación del proyecto a partir de la evidencia; no asigna notas
            ni juzga a ningún estudiante.
          </p>
        </section>
      </div>
    </>
  )
}
