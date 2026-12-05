/**
 * Indicador del servidor: solo dice «Conectado» cuando /health respondió de verdad.
 * Consulta al montar y cada minuto; si no hay respuesta lo muestra sin disimularlo.
 */
import { useEffect, useState } from 'react'
import { alResponderServidor, comprobarServidor } from '../api.js'

const CADA_MS = 60_000
const TEXTO = {
  comprobando: ['Comprobando servidor…', 'Esperando la primera respuesta de la API.'],
  ok: ['Conectado al servidor.', 'Sesión, proyectos, evidencias, indicadores, alertas, historial y validación se leen de la API y de PostgreSQL.'],
  caido: ['Sin respuesta del servidor.', 'Puede estar arrancando (Render tarda hasta un minuto). Se vuelve a intentar solo.'],
}

export default function EstadoServidor() {
  const [estado, setEstado] = useState('comprobando')

  useEffect(() => {
    let vigente = true
    const consultar = () => comprobarServidor().then(vivo => { if (vigente) setEstado(vivo ? 'ok' : 'caido') })
    consultar()
    const reloj = setInterval(consultar, CADA_MS)
    const dejar = alResponderServidor(() => { if (vigente) setEstado('ok') })
    return () => { vigente = false; clearInterval(reloj); dejar() }
  }, [])

  const [titulo, detalle] = TEXTO[estado]
  return (
    <div className="demo" data-modo="api" data-estado={estado} role="status">
      <span className="demo-punto" aria-hidden="true" />
      <strong>{titulo}</strong>{' '}
      <span className="demo-detalle">{detalle}</span>
    </div>
  )
}
