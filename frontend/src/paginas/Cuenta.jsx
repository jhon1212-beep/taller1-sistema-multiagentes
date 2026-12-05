/** HU-001 · Cambiar la contraseña del docente de la sesión. */
import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { Aviso, Boton, CampoClave, Encabezado } from '../componentes/UI.jsx'
import { cambiarPassword } from '../api.js'

const MINIMO = 8
const VACIO = { actual: '', nueva: '', repetida: '' }

export default function Cuenta({ correo }) {
  const [datos, setDatos] = useState(VACIO)
  const [error, setError] = useState('')
  const [listo, setListo] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const campo = (clave, etiqueta, autoComplete, ayuda) => (
    <CampoClave
      etiqueta={etiqueta}
      name={clave}
      autoComplete={autoComplete}
      required
      ayuda={ayuda}
      value={datos[clave]}
      onChange={e => { setDatos({ ...datos, [clave]: e.target.value }); setListo(false) }}
    />
  )

  function problema() {
    if (!datos.actual || !datos.nueva || !datos.repetida) return 'Completa los tres campos.'
    if (datos.nueva.trim().length < MINIMO) return `La contraseña nueva debe tener al menos ${MINIMO} caracteres.`
    if (datos.nueva !== datos.repetida) return 'La contraseña nueva y su repetición no coinciden.'
    if (datos.nueva === datos.actual) return 'La contraseña nueva debe ser distinta de la actual.'
    return ''
  }

  async function enviar(e) {
    e.preventDefault()
    const mensaje = problema()
    setError(mensaje)
    if (mensaje) return
    setEnviando(true)
    try {
      await cambiarPassword(datos.actual, datos.nueva)
      setDatos(VACIO)
      setListo(true)
    } catch (err) {
      setError(typeof err.detalle === 'string' && err.detalle
        ? err.detalle
        : 'No se pudo cambiar la contraseña. Inténtalo de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Encabezado
        antetitulo="Cuenta docente"
        titulo="Cambiar contraseña"
        icono={KeyRound}
        descripcion={`Cuenta: ${correo}. La contraseña distingue mayúsculas y minúsculas.`}
      />
      <form className="card" onSubmit={enviar} noValidate style={{ maxWidth: 480 }}>
        {campo('actual', 'Contraseña actual', 'current-password')}
        {campo('nueva', 'Contraseña nueva', 'new-password', `Al menos ${MINIMO} caracteres.`)}
        {campo('repetida', 'Repite la contraseña nueva', 'new-password')}
        {error && <Aviso tipo="error">{error}</Aviso>}
        {listo && <Aviso>Contraseña actualizada. Úsala la próxima vez que inicies sesión.</Aviso>}
        <Boton type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Cambiar contraseña'}
        </Boton>
      </form>
    </>
  )
}
