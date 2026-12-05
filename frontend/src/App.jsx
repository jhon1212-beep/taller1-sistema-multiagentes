/**
 * TA-005 · Frontend base (React)
 *
 * Orquesta el estado de la sesión, el enrutado por hash y las vistas.
 * El estado vive en memoria: se reinicia al recargar, igual que el prototipo.
 */
import { useEffect, useState } from 'react'
import './estilos/tokens.css'
import './estilos/base.css'

import { Plus } from 'lucide-react'
import Shell from './layout/Shell.jsx'
import Login from './paginas/Login.jsx'
import Proyectos from './paginas/Proyectos.jsx'
import Formulario from './paginas/Formulario.jsx'
import Detalle from './paginas/Detalle.jsx'
import Dashboard from './paginas/Dashboard.jsx'
import Historial from './paginas/Historial.jsx'
import SistemaVisual from './paginas/SistemaVisual.jsx'
import Alerta from './paginas/Alerta.jsx'
import Cuenta from './paginas/Cuenta.jsx'
import { Aviso, Boton, Encabezado, ErrorReintentar, Esqueleto } from './componentes/UI.jsx'
import {
  API_ACTIVA, alExpirarSesion, cerrarSesionApi, crearProyecto, desactivarProyecto, editarProyecto,
  establecerToken, hayTokenGuardado, obtenerProyectos, reactivarProyecto,
} from './api.js'
import { PROYECTOS_INICIALES } from './datos/demo.js'
import { aApi, deApi } from './datos/proyectos_api.js'

const RUTAS_PRIVADAS = [
  'proyectos', 'nuevo', 'editar', 'detalle',
  'dashboard', 'historial', 'sistema', 'alerta', 'cuenta',
]

/** Sección del menú lateral que corresponde a cada ruta. */
const SECCION = {
  proyectos: 'proyectos', nuevo: 'proyectos', editar: 'proyectos', detalle: 'proyectos',
  dashboard: 'dashboard', alerta: 'dashboard',
  historial: 'historial', sistema: 'sistema', cuenta: 'cuenta',
}

const TITULOS = {
  login: 'Iniciar sesión', proyectos: 'Mis proyectos', nuevo: 'Registrar proyecto',
  editar: 'Editar proyecto', detalle: 'Detalle del proyecto', dashboard: 'Dashboard',
  alerta: 'Detalle de alerta', historial: 'Historial', sistema: 'Sistema visual',
  cuenta: 'Cambiar contraseña',
}

/** La ruta vive en el hash de la URL; esta es la única lectura de esa fuente. */
const rutaDeHash = () => window.location.hash.slice(1) || 'login'

// Correo de la sesión abierta, para retomarla tras recargar (el token lo guarda api.js).
const CLAVE_CORREO = 'sesion.correo'
const sesionGuardada = () => (API_ACTIVA && hayTokenGuardado() ? sessionStorage.getItem(CLAVE_CORREO) : null)

export default function App() {
  const [ruta, setRuta] = useState(rutaDeHash)
  const [sesion, setSesion] = useState(sesionGuardada)
  // TA-039 · Con API activa los proyectos salen del servidor; si no, de la demostración.
  const [proyectos, setProyectos] = useState(API_ACTIVA ? [] : PROYECTOS_INICIALES)
  const [cargandoProyectos, setCargandoProyectos] = useState(false)
  const [errorProyectos, setErrorProyectos] = useState(false)
  const [actual, setActual] = useState(1)
  const [notionFallo, setNotionFallo] = useState(false)
  const [corridas, setCorridas] = useState([])
  const [ultimaCorrida, setUltimaCorrida] = useState('Sin ejecución en esta sesión')
  const [aviso, setAviso] = useState('')
  const [alertaActual, setAlertaActual] = useState(null)
  const [listaAlertas, setListaAlertas] = useState([])
  const [pestanaDetalle, setPestanaDetalle] = useState('resumen')

  // El hash manda: cualquier cambio (navegación, atrás/adelante, enlace
  // directo) entra por aquí.
  useEffect(() => {
    const alCambiar = () => setRuta(rutaDeHash())
    window.addEventListener('hashchange', alCambiar)
    return () => window.removeEventListener('hashchange', alCambiar)
  }, [])

  useEffect(() => { window.scrollTo(0, 0) }, [ruta])

  // TA-031 · Cada vista tiene su propio título de documento (pestaña, historial, lectores de pantalla).
  useEffect(() => {
    document.title = `${TITULOS[ruta] ?? 'Mis proyectos'} · Seguimiento de proyectos académicos`
  }, [ruta])

  /**
   * Navega cambiando el hash, que a su vez actualiza el estado.
   *
   * Antes el estado se escribía primero y un efecto reescribía el hash para
   * igualarlo. Eso abría una carrera: si el hash cambiaba por fuera (abrir
   * una URL directa) antes de que ese efecto corriera, el efecto lo devolvía
   * al valor anterior y la navegación se perdía. Lo detectó la prueba CP-L6.
   */
  function navegar(destino) {
    if (rutaDeHash() === destino) setRuta(destino)
    else window.location.hash = destino
  }

  // El aviso flotante se oculta solo.
  useEffect(() => {
    if (!aviso) return
    const id = setTimeout(() => setAviso(''), 4000)
    return () => clearTimeout(id)
  }, [aviso])

  // TA-040 · Si el token vence (o el servidor cambió de JWT_SECRET), se vuelve al login.
  useEffect(() => {
    alExpirarSesion(() => {
      establecerToken(null)
      sessionStorage.removeItem(CLAVE_CORREO)
      setProyectos([])
      setSesion(null)
      setAviso('Tu sesión venció. Vuelve a iniciar sesión.')
      window.location.hash = 'login'
    })
  }, [])

  const proyecto = proyectos.find(p => p.id === actual) ?? proyectos[0]
  const requiereSesion = RUTAS_PRIVADAS.includes(ruta)

  function salir() {
    if (API_ACTIVA) {
      cerrarSesionApi().catch(() => {}) // la petición sale con el token antes de borrarlo
      establecerToken(null)
      sessionStorage.removeItem(CLAVE_CORREO)
      setProyectos([])
    }
    setSesion(null)
    navegar('login')
  }

  // Tras recargar con la sesión guardada, se vuelven a pedir los proyectos.
  useEffect(() => {
    if (sesion && API_ACTIVA) cargarProyectos()
  }, [])

  async function cargarProyectos() {
    setCargandoProyectos(true)
    setErrorProyectos(false)
    try {
      const lista = (await obtenerProyectos()).map(deApi)
      setProyectos(lista)
      setActual(lista[0]?.id ?? 0)
    } catch {
      setAviso('No se pudieron cargar los proyectos desde el servidor.')
      setErrorProyectos(true)
    } finally {
      setCargandoProyectos(false)
    }
  }

  async function guardarProyecto(datos) {
    if (API_ACTIVA) {
      try {
        if (ruta === 'editar') {
          const p = deApi(await editarProyecto(actual, aApi(datos)))
          setProyectos(ps => ps.map(x => (x.id === p.id ? p : x)))
        } else {
          const p = deApi(await crearProyecto(aApi(datos)))
          setProyectos(ps => [...ps, p])
          if (!proyecto) setActual(p.id)
        }
      } catch (e) {
        setAviso(e.estado === 422
          ? 'El servidor rechazó los datos del proyecto. Revísalos e inténtalo de nuevo.'
          : 'No se pudo guardar el proyecto en el servidor.')
        return
      }
      navegar('proyectos')
      setAviso('Proyecto guardado en el servidor.')
      return
    }
    if (ruta === 'editar') {
      setProyectos(ps => ps.map(p => (p.id === actual ? { ...p, ...datos } : p)))
    } else {
      setProyectos(ps => [...ps, { ...datos, id: Date.now(), activo: true }])
    }
    navegar('proyectos')
    setAviso('Proyecto guardado en memoria. Se reinicia al recargar la página.')
  }

  async function alternarProyecto(id) {
    if (API_ACTIVA) {
      const activo = !proyectos.find(p => p.id === id)?.activo
      try {
        await (activo ? reactivarProyecto(id) : desactivarProyecto(id))
        setProyectos(ps => ps.map(p => (p.id === id ? { ...p, activo } : p)))
        setAviso(activo ? 'Proyecto reactivado en el servidor.' : 'Proyecto desactivado en el servidor.')
      } catch {
        setAviso(activo
          ? 'No se pudo reactivar el proyecto en el servidor.'
          : 'No se pudo desactivar el proyecto en el servidor.')
      }
      return
    }
    let activo = false
    setProyectos(ps =>
      ps.map(p => {
        if (p.id !== id) return p
        activo = !p.activo
        return { ...p, activo }
      }),
    )
    setAviso(activo
      ? 'Proyecto reactivado en la demostración.'
      : 'Proyecto desactivado en la demostración.')
  }

  function registrarCorrida(fecha) {
    setUltimaCorrida(fecha)
    setCorridas(cs => [
      { fecha, estado: notionFallo ? 'Parcial: Notion falló' : 'Completado (simulado)' },
      ...cs,
    ])
    setAviso('Simulación registrada en el historial de esta sesión.')
  }

  const bandaDemo = API_ACTIVA ? (
    <div className="demo" data-modo="api" role="status">
      <span className="demo-punto" aria-hidden="true" />
      <strong>Conectado al servidor.</strong>{' '}
      <span className="demo-detalle">
        Sesión, proyectos, evidencias, indicadores, alertas, historial y validación se leen de la API y
        de PostgreSQL.
      </span>
    </div>
  ) : (
    <div className="demo" data-modo="demo" role="status">
      <span className="demo-punto" aria-hidden="true" />
      <strong>Prototipo navegable · Datos simulados.</strong>{' '}
      <span className="demo-detalle">Acceso exclusivo del docente. Sin conexión a servicios reales.</span>
    </div>
  )

  // --- Sin sesión: solo el login -----------------------------------------
  if (!sesion) {
    return (
      <>
        {bandaDemo}
        <Login
          bloqueado={requiereSesion}
          onEntrar={correo => {
            setSesion(correo)
            if (API_ACTIVA) {
              sessionStorage.setItem(CLAVE_CORREO, correo)
              cargarProyectos()
            }
            navegar('proyectos')
          }}
        />
      </>
    )
  }

  // --- Con sesión: marco + vista -----------------------------------------
  const sinProyecto = (
    <>
      <Encabezado antetitulo="Mis proyectos" titulo="Todavía no hay un proyecto seleccionado" />
      <Aviso>
        {cargandoProyectos
          ? 'Cargando tus proyectos…'
          : 'Esta vista necesita un proyecto. Registra el primero para empezar a supervisarlo.'}
      </Aviso>
      <Boton icono={Plus} onClick={() => navegar('nuevo')}>Registrar proyecto</Boton>
    </>
  )

  const vistas = {
    proyectos: cargandoProyectos ? (
      <Esqueleto etiqueta="Cargando tus proyectos…" lineas={4} />
    ) : (
      <>
      {errorProyectos && (
        <ErrorReintentar
          titulo="No se pudieron cargar los proyectos desde el servidor"
          mensaje="Si el servidor está en el plan gratuito, puede tardar hasta un minuto en despertar."
          onReintentar={cargarProyectos}
        />
      )}
      <Proyectos
        proyectos={proyectos}
        onAbrir={id => { setActual(id); setAlertaActual(null); setPestanaDetalle('resumen'); navegar('detalle') }}
        onEditar={id => { setActual(id); navegar('editar') }}
        onNuevo={() => navegar('nuevo')}
        onAlternar={alternarProyecto}
        onDashboard={id => { setActual(id); navegar('dashboard') }}
      />
      </>
    ),
    nuevo: <Formulario onGuardar={guardarProyecto} onCancelar={() => navegar('proyectos')} />,
    editar: (
      <Formulario
        proyecto={proyecto}
        onGuardar={guardarProyecto}
        onCancelar={() => navegar('proyectos')}
      />
    ),
    detalle: (
      <Detalle
        key={`${proyecto?.id}-${pestanaDetalle}`}
        pestanaInicial={pestanaDetalle}
        proyecto={proyecto}
        notionFallo={notionFallo}
        onNotionFallo={setNotionFallo}
        onVolver={() => navegar('proyectos')}
        onDashboard={() => navegar('dashboard')}
      />
    ),
    dashboard: (
      <Dashboard
        proyecto={proyecto}
        notionFallo={notionFallo}
        ultimaCorrida={ultimaCorrida}
        onSimular={registrarCorrida}
        onAlerta={(a, lista = []) => { setAlertaActual(a); setListaAlertas(lista); navegar('alerta') }}
        onValidacion={() => { setPestanaDetalle('validacion'); navegar('detalle') }}
        onHistorial={() => navegar('historial')}
      />
    ),
    alerta: <Alerta proyecto={proyecto} alerta={alertaActual} alertas={listaAlertas} onCambiar={setAlertaActual} onVolver={() => navegar('dashboard')} />,
    historial: <Historial proyecto={proyecto} corridas={corridas} onDashboard={() => navegar('dashboard')} />,
    sistema: <SistemaVisual onEjemplo={() => setAviso('Ejemplo del componente botón')} />,
    cuenta: <Cuenta correo={sesion} />,
  }

  return (
    <>
      <Shell ruta={SECCION[ruta] ?? 'proyectos'} email={sesion} estado={bandaDemo} onNavegar={navegar} onSalir={salir}>
        {API_ACTIVA && proyectos.length > 1 && ['dashboard', 'historial'].includes(ruta) && (
          <label className="campo-corte selector-proyecto no-imprimir">
            Proyecto
            <select
              value={proyecto?.id ?? ''}
              onChange={e => { setActual(Number(e.target.value)); setAlertaActual(null) }}
            >
              {proyectos.map(p => (
                <option key={p.id} value={p.id}>{p.nombre}{p.activo ? '' : ' (desactivado)'}</option>
              ))}
            </select>
          </label>
        )}
        {!proyecto && ['editar', 'detalle', 'dashboard', 'alerta'].includes(ruta)
          ? sinProyecto
          : vistas[ruta] ?? vistas.proyectos}
      </Shell>
      {aviso && (
        <div className="toast" role="status" aria-live="polite">
          {aviso}
        </div>
      )}
    </>
  )
}
