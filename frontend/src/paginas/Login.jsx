/** HU-001 · Inicio de sesión del docente. */
import { useEffect, useState } from 'react'
import { ChartColumn, LockKeyhole, Mail, Target, Users } from 'lucide-react'
import { Aviso, Boton, Campo, CampoClave } from '../componentes/UI.jsx'
import { MarcaApp } from '../componentes/Marcas.jsx'
import { API_ACTIVA, comprobarServidor, establecerToken, iniciarSesion } from '../api.js'
import { CLAVE_DEMO, CUENTAS } from '../datos/demo.js'

// Ilustración de la idea central: la tarea declarada y la evidencia que la respalda.
const EJEMPLO = [
  { tarea: 'TA-022 Corte diario', evidencia: 'Commit «TA-022 corte con reintento» de Ana', tono: 'ok', resultado: 'Hecha por la responsable' },
  { tarea: 'SP-001 Spike de agentes', evidencia: 'comparativa.pdf adjunto en la tarea', tono: 'ok', resultado: 'Respaldada con documento' },
  { tarea: 'TA-030 Reintentos', evidencia: 'Commit de Luis, no del responsable', tono: 'warn', resultado: 'Subida por otro integrante' },
  { tarea: 'TA-041 Componentes base', evidencia: 'Ningún commit la menciona', tono: 'bad', resultado: 'Sin evidencia' },
]

function LibroMayor() {
  return (
    <figure className="libro-mayor" aria-label="Ejemplo: tareas en «Listo» y su evidencia">
      <div className="libro-cab" aria-hidden="true">
        <span>Notion dice «Listo»</span>
        <span>El repositorio muestra</span>
      </div>
      <ul>
        {EJEMPLO.map(f => (
          <li key={f.tarea} data-tono={f.tono}>
            <span className="libro-tarea">{f.tarea}</span>
            <span className="libro-evidencia">
              {f.evidencia}
              <b>{f.resultado}</b>
            </span>
          </li>
        ))}
      </ul>
      <figcaption>Ejemplo ilustrativo</figcaption>
    </figure>
  )
}

export default function Login({ bloqueado = false, onEntrar }) {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  // TA-025 · El backend gratuito se duerme tras 15 min sin uso. Al abrir el
  // login se le pide /health para que vaya despertando mientras el docente
  // escribe: verificando | listo | despertando (tarda más de 5 s) | sin_conexion
  const [servidor, setServidor] = useState(API_ACTIVA ? 'verificando' : 'listo')

  useEffect(() => {
    if (!API_ACTIVA) return undefined
    let vigente = true
    const lento = setTimeout(() => setServidor(e => (e === 'verificando' ? 'despertando' : e)), 5000)
    comprobarServidor()
      .then(vivo => { if (vigente) setServidor(vivo ? 'listo' : 'sin_conexion') })
      .finally(() => clearTimeout(lento))
    return () => { vigente = false; clearTimeout(lento) }
  }, [])

  /** TA-039 · Con API activa la sesión la crea el servidor (POST /auth/login). */
  async function entrarConApi() {
    setEnviando(true)
    try {
      const sesion = await iniciarSesion(correo.trim(), clave)
      establecerToken(sesion.token)
      setError('')
      onEntrar(sesion.docente.correo)
    } catch (e) {
      setError(
        e.estado === 401
          ? 'Correo o contraseña incorrectos.'
          : 'No se pudo conectar con el servidor. Si estaba en reposo puede tardar hasta un minuto en despertar; inténtalo de nuevo.',
      )
      setEnviando(false)
    }
  }

  function enviar(e) {
    e.preventDefault()

    // Se distingue «faltan datos» de «credenciales incorrectas»: decirle a
    // alguien que su contraseña es incorrecta cuando ni siquiera la escribió
    // es confuso y manda a revisar donde no toca.
    if (!correo.trim() || !clave) {
      setError('Completa el correo y la contraseña para continuar.')
      return
    }
    if (API_ACTIVA) {
      entrarConApi()
      return
    }
    if (CUENTAS.includes(correo.trim()) && clave === CLAVE_DEMO) {
      setError('')
      onEntrar(correo.trim())
      return
    }
    setError('Correo o contraseña incorrectos.')
  }

  return (
    <main className="login-wrap">
      <section className="login-intro" aria-labelledby="login-titulo">
        <div className="brand login-brand">
          <MarcaApp size={34} />
          <span className="brand-texto">
            AgenteSeguimiento
            <small>Supervisión académica</small>
          </span>
        </div>
        <h1 id="login-titulo">Lo que el equipo dice, frente a lo que el equipo hace.</h1>
        <p>
          Cada tarea que un estudiante marca como terminada en Notion se cruza con sus commits de
          GitHub y sus documentos, semana a semana.
        </p>
        <div className="login-vitrina">
          <LibroMayor />
        </div>
        <ul className="login-ventajas">
          <li>
            <span className="login-ventaja-icono" data-tono="azul"><Target size={22} aria-hidden="true" /></span>
            <span><b>Supervisión clara</b>Cada alerta con su regla y su evidencia.</span>
          </li>
          <li>
            <span className="login-ventaja-icono" data-tono="verde"><ChartColumn size={22} aria-hidden="true" /></span>
            <span><b>Avance por cortes</b>Indicadores I1–I4 en cada supervisión.</span>
          </li>
          <li>
            <span className="login-ventaja-icono" data-tono="coral"><Users size={22} aria-hidden="true" /></span>
            <span><b>Trabajo en equipo</b>Lo que aportó cada integrante.</span>
          </li>
        </ul>
      </section>

      <div className="card login-card">
        <span className="login-logo" aria-hidden="true"><MarcaApp size={44} /></span>
        <h2>Iniciar sesión</h2>
        <p className="muted">Accede a tu cuenta docente para supervisar proyectos, evidencias y avances.</p>

        {bloqueado && (
          <Aviso tipo="error">
            Debes iniciar sesión para acceder a Mis proyectos.
          </Aviso>
        )}

        <form onSubmit={enviar} noValidate aria-label="Inicio de sesión del docente">
          <Campo
            etiqueta="Correo del docente"
            type="email"
            autoComplete="username"
            required
            autoFocus
            icono={Mail}
            placeholder={API_ACTIVA ? 'nombre@upao.edu.pe' : 'docente1@demo.test'}
            value={correo}
            onChange={e => setCorreo(e.target.value)}
          />
          <CampoClave
            etiqueta="Contraseña"
            icono={LockKeyhole}
            autoComplete="current-password"
            required
            placeholder={API_ACTIVA ? 'Contraseña' : 'Contraseña de demostración'}
            value={clave}
            onChange={e => setClave(e.target.value)}
          />
          {error && <Aviso tipo="error">{error}</Aviso>}
          {servidor === 'despertando' && (
            <p className="small muted" role="status">
              Despertando el servidor; la primera conexión puede tardar hasta un minuto.
            </p>
          )}
          {servidor === 'sin_conexion' && !error && (
            <p className="small muted" role="status">
              El servidor no responde todavía. Puedes intentar ingresar de todos modos.
            </p>
          )}
          <Boton type="submit" className="btn-grande login-entrar" disabled={enviando}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </Boton>
        </form>

        {!API_ACTIVA && (
          <div className="login-foot">
            <strong>Recorrido de demostración</strong>
            <br />
            Correo: docente1@demo.test
            <br />
            Contraseña: {CLAVE_DEMO}
            <br />
            <span className="muted">
              Cuentas ficticias docente1 a docente5. No ingreses credenciales reales.
            </span>
          </div>
        )}
      </div>
    </main>
  )
}
