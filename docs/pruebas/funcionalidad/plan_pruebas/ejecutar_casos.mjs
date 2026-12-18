// Ejecuta los casos del plan de pruebas funcionales contra el sistema local
// (frontend conectado a la API, con el dataset TA-017 cargado en PostgreSQL).
// Cada paso guarda lo que la aplicación mostró realmente y si coincide con lo esperado.
//
// Uso (desde frontend/, con backend y frontend levantados; ver README.md):
//   PLAN_CORREO_A=... PLAN_CLAVE_A=... PLAN_CORREO_B=... PLAN_CLAVE_B=... \
//   node ../docs/pruebas/funcionalidad/plan_pruebas/ejecutar_casos.mjs ../docs/pruebas/funcionalidad/plan_pruebas
import fs from 'node:fs'
import { createRequire } from 'node:module'

// Playwright se toma de la carpeta desde donde se ejecuta (frontend/).
const { chromium } = createRequire(`${process.cwd()}/`)('@playwright/test')

const FRONT = process.env.PLAN_FRONT || 'http://localhost:4174/'
const API = process.env.PLAN_API || 'http://localhost:8000'
const SALIDA = process.argv[2] || '.'
fs.mkdirSync(`${SALIDA}/capturas`, { recursive: true })
const requerida = n => { if (!process.env[n]) { console.error(`Falta la variable ${n}`); process.exit(2) } return process.env[n] }
const A = { correo: requerida('PLAN_CORREO_A'), clave: requerida('PLAN_CLAVE_A') }
const B = { correo: requerida('PLAN_CORREO_B'), clave: requerida('PLAN_CLAVE_B') }
const SELLO = Date.now().toString().slice(-6)

const resultados = []
const b = await chromium.launch({ args: ['--lang=es-PE'], env: { ...process.env, LANG: 'es_PE.UTF-8', LANGUAGE: 'es_PE' } })
let ctx, p

async function nuevaPagina(vista = { width: 1440, height: 900 }) {
  if (ctx) await ctx.close()
  ctx = await b.newContext({ viewport: vista, locale: 'es-PE', timezoneId: 'America/Lima' })
  p = await ctx.newPage()
  p.setDefaultTimeout(15000)
}
const espera = ms => p.waitForTimeout(ms)
const texto = async (loc, max = 220) => ((await loc.first().innerText({ timeout: 8000 })) || '').replace(/\s+/g, ' ').trim().slice(0, max)
const visible = async loc => { try { await loc.first().waitFor({ state: 'visible', timeout: 8000 }); return true } catch { return false } }
const avisoError = async () => (await visible(p.locator('.error, [role=alert]'))) ? texto(p.locator('.error, [role=alert]')) : '(sin mensaje de error)'

async function ingresar(cuenta = A) {
  await p.goto(FRONT)
  await p.getByText('Conectado al servidor.').waitFor({ timeout: 30000 })
  await p.getByLabel('Correo del docente').fill(cuenta.correo)
  await p.getByLabel('Contraseña', { exact: true }).fill(cuenta.clave)
  await p.getByRole('button', { name: 'Ingresar' }).click()
  await p.getByRole('heading', { name: 'Mis proyectos' }).waitFor()
}
const tarjeta = nombre => p.locator('article.tarjeta-proyecto', { hasText: nombre })
async function abrirProyecto(nombre) {
  await irA('proyectos')
  await tarjeta(nombre).getByRole('button', { name: 'Ver proyecto' }).click()
  await p.getByRole('tab', { name: 'Resumen' }).waitFor()
}
async function irA(hash) { await p.evaluate(h => { window.location.hash = h }, hash); await espera(700) }
async function dashboard(nombre) {
  await abrirProyecto(nombre)
  await p.getByRole('button', { name: 'Ver Dashboard' }).click()
  await p.getByRole('heading', { name: 'Dashboard', exact: true }).waitFor()
}
async function ejecutarCorte(dia) {
  await p.getByLabel('Fecha de corte').fill(dia)
  await p.getByRole('button', { name: 'Ejecutar supervisión' }).click()
  await p.locator('.traza').filter({ hasText: `corte ${dia}` }).waitFor({ timeout: 60000 })
}
const stat = etiqueta => p.locator('.stat', { hasText: etiqueta })

async function token(cuenta = A) {
  const r = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ correo: cuenta.correo, password: cuenta.clave }) })
  return (await r.json()).token
}
async function apiProyecto(nombre, extra = {}) {
  const t = await token()
  const cuerpo = {
    nombre, curso: 'Taller Integrador 1', fecha_inicio: '2026-09-21', fecha_fin: '2026-12-04',
    url_publica: 'http://localhost:4174/', elemento_verificar: 'text=Iniciar sesión',
    integrantes: [{ nombre: 'Integrante Uno' }],
    fuentes: { github: 'dataset:1', notion: 'dataset:1' }, ...extra,
  }
  const r = await fetch(`${API}/proyectos`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` }, body: JSON.stringify(cuerpo) })
  if (r.status !== 201) throw new Error(`No se pudo crear el proyecto de apoyo: HTTP ${r.status} ${await r.text()}`)
  return r.json()
}
async function apiDesactivar(id) {
  const t = await token()
  await fetch(`${API}/proyectos/${id}/desactivar`, { method: 'PATCH', headers: { authorization: `Bearer ${t}` } })
}

// Registra un caso. `pasos` es una lista de [datos, esperado, accion]; la acción devuelve
// { obtenido, ok }. Si un paso falla por excepción, los siguientes quedan sin ejecutar.
async function caso(id, grupo, grupoNombre, area, nombre, severidad, rol, acceso, pasos, opciones = {}) {
  const c = { id, grupo, grupoNombre, area, nombre, severidad, rol, acceso, pasos: [], problemas: '', comentarios: opciones.comentarios || '' }
  let cortado = false
  for (const [datos, esperado, accion] of pasos) {
    if (cortado) { c.pasos.push({ datos, esperado, obtenido: 'No ejecutado (falló un paso anterior)', ok: false }); continue }
    try {
      const r = accion ? await accion() : { obtenido: 'Hecho', ok: true }
      c.pasos.push({ datos, esperado, obtenido: r.obtenido, ok: r.ok })
    } catch (e) {
      cortado = true
      c.pasos.push({ datos, esperado, obtenido: `Error al ejecutar: ${String(e.message || e).split('\n')[0].slice(0, 200)}`, ok: false })
    }
  }
  try { await p.screenshot({ path: `${SALIDA}/capturas/${id}.jpg`, type: 'jpeg', quality: 70 }); c.captura = `capturas/${id}.jpg` } catch { c.captura = '' }
  c.estado = c.pasos.every(s => s.ok) ? 'PASE' : 'OBSERVADO'
  resultados.push(c)
  console.log(c.estado, id, nombre)
}
const ok = (obtenido, cond) => ({ obtenido, ok: Boolean(cond) })

// ───────────────────────── 1. Autenticación ─────────────────────────
const G1 = ['1', 'Autenticación', 'Seguridad']
await nuevaPagina()
await caso('1.1', ...G1, 'Inicio de sesión con credenciales válidas', 4, 'Docente', A.correo, [
  ['Abrir la aplicación', 'Se muestra el formulario de ingreso y el aviso «Conectado al servidor.»', async () => {
    await p.goto(FRONT); const v = await visible(p.getByText('Conectado al servidor.'))
    return ok(v ? 'Formulario visible con «Conectado al servidor.»' : 'No apareció el aviso de conexión', v)
  }],
  [`Correo «${A.correo}» y su contraseña`, null, async () => {
    await p.getByLabel('Correo del docente').fill(A.correo); await p.getByLabel('Contraseña', { exact: true }).fill(A.clave); return ok('Datos ingresados', true)
  }],
  ['Clic en «Ingresar»', 'Se abre «Mis proyectos» con los proyectos del docente', async () => {
    await p.getByRole('button', { name: 'Ingresar' }).click()
    const v = await visible(p.getByRole('heading', { name: 'Mis proyectos' }))
    const n = await tarjeta('').count()
    return ok(v ? `Se abrió «Mis proyectos» con ${n} proyectos` : 'No se abrió Mis proyectos', v && n > 0)
  }],
])
await nuevaPagina()
await caso('1.2', ...G1, 'Inicio de sesión con contraseña incorrecta', 4, 'Docente', A.correo, [
  ['Abrir la aplicación', null, async () => { await p.goto(FRONT); await p.getByText('Conectado al servidor.').waitFor({ timeout: 30000 }); return ok('Formulario visible', true) }],
  [`Correo «${A.correo}» y contraseña «Incorrecta-2026»`, null, async () => {
    await p.getByLabel('Correo del docente').fill(A.correo); await p.getByLabel('Contraseña', { exact: true }).fill('Incorrecta-2026'); return ok('Datos ingresados', true)
  }],
  ['Clic en «Ingresar»', 'Mensaje «Correo o contraseña incorrectos.» y no inicia sesión', async () => {
    await p.getByRole('button', { name: 'Ingresar' }).click(); await espera(1500)
    const m = await avisoError(); const dentro = await p.getByRole('heading', { name: 'Mis proyectos' }).count()
    return ok(`Mensaje: «${m}»; ${dentro ? 'inició sesión' : 'sigue en el ingreso'}`, m.includes('Correo o contraseña incorrectos.') && !dentro)
  }],
])
await caso('1.3', ...G1, 'Inicio de sesión con un correo no registrado', 3, 'Sin sesión', 'noexiste@upao.edu.pe', [
  ['Correo «noexiste@upao.edu.pe» y contraseña «Cualquiera-2026»; clic en «Ingresar»', 'El mismo mensaje genérico, sin revelar si el correo existe', async () => {
    await p.getByLabel('Correo del docente').fill('noexiste@upao.edu.pe'); await p.getByLabel('Contraseña', { exact: true }).fill('Cualquiera-2026')
    await p.getByRole('button', { name: 'Ingresar' }).click(); await espera(1500)
    const m = await avisoError(); return ok(`Mensaje: «${m}»`, m.includes('Correo o contraseña incorrectos.'))
  }],
])
await nuevaPagina()
await caso('1.4', ...G1, 'Campos obligatorios en el formulario de ingreso', 2, 'Sin sesión', '—', [
  ['Abrir la aplicación y pulsar «Ingresar» con los dos campos vacíos', 'No envía el formulario y pide completar los campos', async () => {
    await p.goto(FRONT); await p.getByText('Conectado al servidor.').waitFor({ timeout: 30000 })
    await p.getByRole('button', { name: 'Ingresar' }).click(); await espera(800)
    const m = await avisoError()
    const nativo = await p.getByLabel('Correo del docente').evaluate(e => e.validationMessage)
    const dentro = await p.getByRole('heading', { name: 'Mis proyectos' }).count()
    return ok(`Mensaje: «${m !== '(sin mensaje de error)' ? m : nativo || 'ninguno'}»; ${dentro ? 'inició sesión' : 'no se envió'}`, !dentro && (m.includes('Completa') || nativo))
  }],
])
await nuevaPagina()
await caso('1.5', ...G1, 'Cierre de sesión', 3, 'Docente', A.correo, [
  ['Iniciar sesión con la cuenta del docente', null, async () => { await ingresar(); return ok('Sesión iniciada', true) }],
  ['Clic en «Cerrar sesión» en la barra lateral', 'Vuelve al formulario de ingreso', async () => {
    await p.getByRole('button', { name: 'Cerrar sesión' }).first().click()
    const v = await visible(p.getByLabel('Correo del docente')); return ok(v ? 'Se mostró el formulario de ingreso' : 'No volvió al ingreso', v)
  }],
  ['Escribir en la barra de direcciones la ruta #proyectos', 'No muestra los proyectos sin una nueva sesión', async () => {
    await irA('proyectos'); await espera(800)
    const n = await tarjeta('').count(); const login = await p.getByLabel('Correo del docente').count()
    return ok(n ? `Se mostraron ${n} proyectos` : `No se muestran proyectos${login ? '; sigue el formulario de ingreso' : ''}`, n === 0)
  }],
])
await nuevaPagina()
await caso('1.6', ...G1, 'La sesión se mantiene al recargar la página', 2, 'Docente', A.correo, [
  ['Iniciar sesión', null, async () => { await ingresar(); return ok('Sesión iniciada', true) }],
  ['Recargar la página (F5)', 'Sigue en «Mis proyectos» con los mismos proyectos', async () => {
    await p.reload(); const v = await visible(p.getByRole('heading', { name: 'Mis proyectos' })); await espera(1500)
    const n = await tarjeta('').count(); return ok(v ? `Sigue en «Mis proyectos» con ${n} proyectos` : 'Volvió al ingreso', v && n > 0)
  }],
])
await caso('1.7', ...G1, 'La API rechaza solicitudes sin sesión', 4, 'Sin sesión', '—', [
  ['GET /proyectos sin el encabezado Authorization', 'HTTP 401', async () => {
    const r = await fetch(`${API}/proyectos`); return ok(`HTTP ${r.status}`, r.status === 401)
  }],
  ['GET /proyectos con un token alterado («Bearer abc.def.ghi»)', 'HTTP 401', async () => {
    const r = await fetch(`${API}/proyectos`, { headers: { authorization: 'Bearer abc.def.ghi' } }); return ok(`HTTP ${r.status}`, r.status === 401)
  }],
])

// ───────────────────────── 2. Cuenta del docente ─────────────────────────
const G2 = ['2', 'Cuenta del docente', 'Seguridad']
await nuevaPagina(); await ingresar()
const abrirCuenta = async () => { await p.getByRole('button', { name: 'Cambiar contraseña' }).first().click(); await p.getByLabel('Contraseña actual').waitFor() }
const llenarCuenta = async (a, n, r) => { await p.getByLabel('Contraseña actual').fill(a); await p.getByLabel('Contraseña nueva', { exact: true }).fill(n); await p.getByLabel('Repite la contraseña nueva').fill(r) }
const enviarCuenta = async () => { await p.locator('form').getByRole('button', { name: /Cambiar contraseña|Guardar/ }).last().click(); await espera(1200); return avisoError() }
await caso('2.1', ...G2, 'Campos incompletos al cambiar la contraseña', 2, 'Docente', A.correo, [
  ['Abrir «Cambiar contraseña» y enviar con los tres campos vacíos', 'Pide completar los tres campos', async () => {
    await abrirCuenta(); const m = await enviarCuenta()
    const nativo = await p.getByLabel('Contraseña actual').evaluate(e => e.validationMessage)
    return ok(`Mensaje: «${m !== '(sin mensaje de error)' ? m : nativo}»`, m.includes('Completa los tres campos.') || nativo)
  }],
])
await caso('2.2', ...G2, 'Contraseña nueva con menos de 8 caracteres', 2, 'Docente', A.correo, [
  ['Actual: la vigente; nueva y repetición: «Corta1»', 'Rechaza: debe tener al menos 8 caracteres', async () => {
    await llenarCuenta(A.clave, 'Corta1', 'Corta1'); const m = await enviarCuenta(); return ok(`Mensaje: «${m}»`, m.includes('al menos 8 caracteres'))
  }],
])
await caso('2.3', ...G2, 'La repetición no coincide con la contraseña nueva', 2, 'Docente', A.correo, [
  ['Nueva «Nueva-Clave-2026», repetición «Otra-Clave-2026»', 'Rechaza: no coinciden', async () => {
    await llenarCuenta(A.clave, 'Nueva-Clave-2026', 'Otra-Clave-2026'); const m = await enviarCuenta(); return ok(`Mensaje: «${m}»`, m.includes('no coinciden'))
  }],
])
await caso('2.4', ...G2, 'La contraseña nueva es igual a la actual', 2, 'Docente', A.correo, [
  ['Nueva y repetición iguales a la contraseña vigente', 'Rechaza: debe ser distinta de la actual', async () => {
    await llenarCuenta(A.clave, A.clave, A.clave); const m = await enviarCuenta(); return ok(`Mensaje: «${m}»`, m.includes('distinta de la actual'))
  }],
])
await caso('2.5', ...G2, 'Contraseña actual incorrecta', 3, 'Docente', A.correo, [
  ['Actual «Equivocada-2026», nueva y repetición «Nueva-Clave-2026»', 'El servidor rechaza el cambio y la contraseña no cambia', async () => {
    await llenarCuenta('Equivocada-2026', 'Nueva-Clave-2026', 'Nueva-Clave-2026'); const m = await enviarCuenta()
    const r = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ correo: A.correo, password: A.clave }) })
    return ok(`Mensaje: «${m}»; la contraseña vigente sigue funcionando (HTTP ${r.status})`, m !== '(sin mensaje de error)' && r.status === 200)
  }],
])
await caso('2.6', ...G2, 'Cambio de contraseña correcto', 4, 'Docente', A.correo, [
  ['Actual: la vigente; nueva y repetición «Nueva-Clave-2026»', 'Confirma el cambio', async () => {
    await llenarCuenta(A.clave, 'Nueva-Clave-2026', 'Nueva-Clave-2026')
    await p.locator('form').getByRole('button', { name: /Cambiar contraseña|Guardar/ }).last().click(); await espera(1500)
    const t = await texto(p.locator('main'), 400); const listo = /actualiz|cambi(ó|ada)|lista/i.test(t)
    return ok(listo ? 'Se mostró la confirmación del cambio' : `Sin confirmación visible: «${t.slice(0, 120)}»`, listo)
  }],
  ['Iniciar sesión por la API con la contraseña anterior y con la nueva', 'La anterior se rechaza (401) y la nueva entra (200)', async () => {
    const pr = async c => (await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ correo: A.correo, password: c }) })).status
    const vieja = await pr(A.clave), nueva = await pr('Nueva-Clave-2026')
    return ok(`Anterior: HTTP ${vieja}; nueva: HTTP ${nueva}`, vieja === 401 && nueva === 200)
  }],
  ['Restaurar la contraseña original desde la misma pantalla', 'Confirma el cambio', async () => {
    await irA('cuenta'); await p.getByLabel('Contraseña actual').waitFor()
    await llenarCuenta('Nueva-Clave-2026', A.clave, A.clave)
    await p.locator('form').getByRole('button', { name: /Cambiar contraseña|Guardar/ }).last().click(); await espera(1500)
    const s = (await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ correo: A.correo, password: A.clave }) })).status
    return ok(`Contraseña original restaurada (HTTP ${s})`, s === 200)
  }],
])

// ───────────────────────── 3. Mis proyectos ─────────────────────────
const G3 = ['3', 'Mis proyectos', 'Proyectos']
await nuevaPagina(); await ingresar()
await caso('3.1', ...G3, 'Lista de proyectos con su resumen', 3, 'Docente', A.correo, [
  ['Abrir «Mis proyectos»', 'Cada proyecto activo aparece en una tarjeta y arriba hay un resumen', async () => {
    const n = await tarjeta('').count(); const res = await visible(p.getByLabel('Resumen de los proyectos'))
    const nombres = (await p.locator('article.tarjeta-proyecto h3, article.tarjeta-proyecto h2').allInnerTexts()).join(', ')
    return ok(`${n} tarjetas (${nombres}); resumen ${res ? 'visible' : 'no visible'}`, n >= 3 && res)
  }],
])
const buscar = async q => { const c = p.getByPlaceholder('Buscar proyecto, integrante o curso…'); await c.fill(q); await espera(500); return tarjeta('').count() }
await caso('3.2', ...G3, 'Búsqueda por nombre del proyecto', 2, 'Docente', A.correo, [
  ['Escribir «Biblioteca» en el buscador', 'Solo queda «Biblioteca digital»', async () => {
    const n = await buscar('Biblioteca'); const t = n ? await texto(tarjeta('').locator('h2, h3')) : ''; return ok(`${n} tarjeta: ${t}`, n === 1 && t.includes('Biblioteca'))
  }],
])
await caso('3.3', ...G3, 'Búsqueda por nombre de un integrante', 2, 'Docente', A.correo, [
  ['Escribir «Ana Torres» en el buscador', 'Solo queda el proyecto donde participa', async () => {
    const n = await buscar('Ana Torres'); const t = n ? await texto(tarjeta('').locator('h2, h3')) : ''; return ok(`${n} tarjeta: ${t}`, n === 1 && t.includes('Seguimiento'))
  }],
])
await caso('3.4', ...G3, 'Búsqueda sin coincidencias', 1, 'Docente', A.correo, [
  ['Escribir «zzzz» en el buscador', 'Mensaje «Ningún proyecto coincide con la búsqueda»', async () => {
    const n = await buscar('zzzz'); const v = await visible(p.getByText('Ningún proyecto coincide con la búsqueda'))
    await buscar(''); return ok(`${n} tarjetas; mensaje ${v ? 'visible' : 'no visible'}`, n === 0 && v)
  }],
])
await caso('3.5', ...G3, 'Cambio entre vista de tarjetas y de lista', 1, 'Docente', A.correo, [
  ['Clic en «Ver como lista»', 'Los proyectos se muestran en una tabla', async () => {
    await p.getByRole('button', { name: 'Ver como lista' }).click(); const v = await visible(p.getByRole('region', { name: 'Lista de proyectos' }))
    const filas = v ? await p.getByRole('region', { name: 'Lista de proyectos' }).locator('tbody tr').count() : 0
    return ok(v ? `Tabla con ${filas} filas` : 'No apareció la tabla', v && filas >= 3)
  }],
  ['Clic en «Ver como tarjetas»', 'Vuelven las tarjetas', async () => {
    await p.getByRole('button', { name: 'Ver como tarjetas' }).click(); const n = await tarjeta('').count(); return ok(`${n} tarjetas`, n >= 3)
  }],
])
await caso('3.6', ...G3, 'Proyecto sin cortes de supervisión', 2, 'Docente', A.correo, [
  ['Revisar la tarjeta de «G12 · Agentes de seguimiento», que no tiene cortes', 'Indica que aún no tiene supervisión', async () => {
    const t = await texto(tarjeta('G12'), 400); return ok(`Tarjeta: «${t.slice(0, 160)}»`, /Sin supervisión todavía/i.test(t))
  }],
])
let apoyo = await apiProyecto(`Proyecto de prueba ${SELLO}`)
await p.reload(); await p.getByRole('heading', { name: 'Mis proyectos' }).waitFor(); await espera(1200)
await caso('3.7', ...G3, 'Desactivar y reactivar un proyecto', 4, 'Docente', A.correo, [
  [`En la tarjeta «${apoyo.nombre}», clic en «Desactivar» y confirmar con «Sí, desactivar»`, 'El proyecto deja de aparecer entre los activos', async () => {
    await tarjeta(apoyo.nombre).getByRole('button', { name: 'Desactivar' }).click()
    await p.getByRole('button', { name: 'Sí, desactivar' }).click(); await espera(1200)
    const n = await tarjeta(apoyo.nombre).count(); return ok(n ? 'Sigue visible entre los activos' : 'Ya no aparece entre los activos', n === 0)
  }],
  ['En «Mostrar», elegir «Todos los proyectos»', 'Aparece el proyecto marcado como desactivado', async () => {
    await p.locator('select').filter({ hasText: 'Todos los proyectos' }).selectOption({ label: 'Todos los proyectos' }); await espera(700)
    const t = (await tarjeta(apoyo.nombre).count()) ? await texto(tarjeta(apoyo.nombre), 300) : ''
    return ok(t ? `Tarjeta visible: «${t.slice(0, 120)}»` : 'No aparece', t && /desactiv|inactiv/i.test(t))
  }],
  ['Clic en «Reactivar»', 'El proyecto vuelve a estar activo', async () => {
    await tarjeta(apoyo.nombre).getByRole('button', { name: 'Reactivar' }).click(); await espera(1200)
    await p.locator('select').filter({ hasText: 'Todos los proyectos' }).selectOption({ label: 'Proyectos activos' }); await espera(700)
    const n = await tarjeta(apoyo.nombre).count(); return ok(n ? 'Aparece de nuevo entre los activos' : 'No aparece entre los activos', n === 1)
  }],
])

// ───────────────────────── 4. Registro y edición de proyectos ─────────────────────────
const G4 = ['4', 'Registro y edición de proyectos', 'Proyectos']
const abrirRegistro = async () => { await irA('proyectos'); await p.getByRole('button', { name: 'Registrar proyecto', exact: true }).click(); await p.getByLabel('Nombre del proyecto').waitFor() }
const guardar = async () => { await p.getByRole('button', { name: 'Guardar proyecto' }).click(); await espera(1000); return avisoError() }
await caso('4.1', ...G4, 'Guardar el formulario vacío', 3, 'Docente', A.correo, [
  ['Clic en «Registrar proyecto» y luego en «Guardar proyecto» sin llenar nada', 'Indica los campos obligatorios y no guarda', async () => {
    await abrirRegistro(); const m = await guardar()
    return ok(`Mensaje: «${m}»`, m.includes('El nombre del proyecto es obligatorio.') && m.includes('Completa todos los campos obligatorios.'))
  }],
])
const llenarBase = async (nombre = `Registro ${SELLO}`) => {
  await p.getByLabel('Nombre del proyecto').fill(nombre); await p.getByLabel('Curso').fill('Taller Integrador 1')
  await p.getByLabel('Fecha de inicio').fill('2026-09-21'); await p.getByLabel('Fecha de fin').fill('2026-12-04')
  await p.getByLabel('Integrante 1', { exact: true }).fill('Integrante Uno')
  await p.getByLabel('Repositorio de GitHub').fill('https://github.com/jhon1212-beep/taller1-sistema-multiagentes')
  await p.getByLabel(/Notion del proyecto/).fill('https://www.notion.so/base-demo-0123456789abcdef0123456789abcdef')
  await p.getByLabel('URL pública de la aplicación').fill('http://localhost:4174/')
  await p.getByLabel('Elemento a verificar (selector CSS)').fill('text=Iniciar sesión')
}
await caso('4.2', ...G4, 'Fecha de fin anterior a la fecha de inicio', 2, 'Docente', A.correo, [
  ['Datos válidos, pero inicio 2026-12-04 y fin 2026-09-21; clic en «Guardar proyecto»', 'Rechaza: la fecha de fin debe ser igual o posterior a la de inicio', async () => {
    await abrirRegistro(); await llenarBase(); await p.getByLabel('Fecha de inicio').fill('2026-12-04'); await p.getByLabel('Fecha de fin').fill('2026-09-21')
    const m = await guardar(); return ok(`Mensaje: «${m}»`, m.includes('La fecha de fin debe ser igual o posterior a la fecha de inicio.'))
  }],
])
await caso('4.3', ...G4, 'Enlace con formato no válido', 2, 'Docente', A.correo, [
  ['Repositorio de GitHub «repositorio-sin-url»; clic en «Guardar proyecto»', 'Rechaza: deben ser direcciones HTTP o HTTPS válidas', async () => {
    await abrirRegistro(); await llenarBase(); await p.getByLabel('Repositorio de GitHub').fill('repositorio-sin-url')
    const m = await guardar(); return ok(`Mensaje: «${m}»`, m.includes('HTTP o HTTPS válidas'))
  }],
])
await caso('4.4', ...G4, 'Enlace de otro servicio en el campo de GitHub', 2, 'Docente', A.correo, [
  ['Repositorio de GitHub «https://drive.google.com/drive/folders/abc»; clic en «Guardar proyecto»', 'Rechaza: cada fuente debe ser un enlace de su servicio', async () => {
    await abrirRegistro(); await llenarBase(); await p.getByLabel('Repositorio de GitHub').fill('https://drive.google.com/drive/folders/abc')
    const m = await guardar(); return ok(`Mensaje: «${m}»`, m.includes('Cada fuente debe ser un enlace de su servicio'))
  }],
])
await caso('4.5', ...G4, 'Proyecto sin integrantes', 3, 'Docente', A.correo, [
  ['Datos válidos con la fila del integrante vacía; clic en «Guardar proyecto»', 'Rechaza: registra al menos un integrante', async () => {
    await abrirRegistro(); await llenarBase(); await p.getByLabel('Integrante 1', { exact: true }).fill('')
    const m = await guardar(); return ok(`Mensaje: «${m}»`, m.includes('Registra al menos un integrante.'))
  }],
])
await caso('4.6', ...G4, 'Verificar acceso a un repositorio de GitHub público', 3, 'Docente', A.correo, [
  ['Repositorio «https://github.com/jhon1212-beep/taller1-sistema-multiagentes»; clic en «Verificar acceso a GitHub»', 'Confirma que el repositorio existe y se puede leer', async () => {
    await abrirRegistro(); await p.getByLabel('Repositorio de GitHub').fill('https://github.com/jhon1212-beep/taller1-sistema-multiagentes')
    await p.getByRole('button', { name: 'Verificar acceso a GitHub' }).click()
    const r = p.locator('.campo, fieldset, section').filter({ has: p.getByLabel('Repositorio de GitHub') }).locator('.ok, .exito, .error, [role=status], [role=alert]')
    await espera(6000); const t = (await r.count()) ? await texto(r) : await texto(p.getByText(/Repositorio encontrado|no encontró|limit/i))
    return ok(`Resultado: «${t}»`, /encontrado|público|accesible|commits/i.test(t) && !/no encontr/i.test(t))
  }],
])
await caso('4.7', ...G4, 'Verificar acceso a un repositorio inexistente', 2, 'Docente', A.correo, [
  ['Repositorio «https://github.com/jhon1212-beep/repositorio-que-no-existe-2026»; clic en «Verificar acceso a GitHub»', 'Avisa que no encuentra el repositorio', async () => {
    await p.getByLabel('Repositorio de GitHub').fill('https://github.com/jhon1212-beep/repositorio-que-no-existe-2026')
    await p.getByRole('button', { name: 'Verificar acceso a GitHub' }).click(); await espera(6000)
    const t = await avisoError(); return ok(`Resultado: «${t}»`, /no (se )?encontr|no existe|privado/i.test(t))
  }],
])
await caso('4.8', ...G4, 'Verificar GitHub sin escribir el enlace', 1, 'Docente', A.correo, [
  ['Campo de GitHub vacío; clic en «Verificar acceso a GitHub»', 'Pide pegar primero el enlace del repositorio', async () => {
    await p.getByLabel('Repositorio de GitHub').fill(''); await p.getByRole('button', { name: 'Verificar acceso a GitHub' }).click(); await espera(600)
    const t = await avisoError(); return ok(`Resultado: «${t}»`, t.includes('Pega primero el enlace del repositorio'))
  }],
])
let registrado = `Registro ${SELLO}`
await caso('4.9', ...G4, 'Registro de un proyecto válido', 4, 'Docente', A.correo, [
  [`Nombre «${registrado}», curso, fechas 21/09–04/12/2026, un integrante, GitHub, Notion, URL pública y elemento; sin carpeta de Drive`, null, async () => {
    await abrirRegistro(); await llenarBase(registrado); return ok('Formulario completo', true)
  }],
  ['Clic en «Guardar proyecto» (y en «Guardar de todos modos» si el sistema no puede leer el Notion de ejemplo)', 'Vuelve a «Mis proyectos» y el proyecto aparece en la lista', async () => {
    await p.getByRole('button', { name: 'Guardar proyecto' }).click(); await espera(2500)
    const aviso = (await p.getByRole('button', { name: 'Guardar de todos modos' }).count()) ? await avisoError() : ''
    if (aviso) { await p.getByRole('button', { name: 'Guardar de todos modos' }).click(); await espera(2000) }
    const v = await visible(tarjeta(registrado))
    return ok(`${aviso ? `Aviso previo: «${aviso.slice(0, 140)}». ` : ''}${v ? 'El proyecto aparece en «Mis proyectos»' : 'No aparece en la lista'}`, v)
  }],
])
await caso('4.10', ...G4, 'Edición de un proyecto', 3, 'Docente', A.correo, [
  [`En «${registrado}», clic en «Editar» y cambiar el curso a «Taller Integrador 1 - Sección B»`, null, async () => {
    await irA('proyectos'); await tarjeta(registrado).getByRole('button', { name: 'Editar' }).click(); await p.getByLabel('Curso').fill('Taller Integrador 1 - Sección B'); return ok('Curso cambiado en el formulario', true)
  }],
  ['Clic en «Guardar proyecto»', 'El cambio se guarda y se ve en la tarjeta', async () => {
    await p.getByRole('button', { name: /Guardar (proyecto|cambios)/ }).click(); await espera(2000)
    if (await p.getByRole('button', { name: 'Guardar de todos modos' }).count()) { await p.getByRole('button', { name: 'Guardar de todos modos' }).click(); await espera(2000) }
    const t = (await tarjeta(registrado).count()) ? await texto(tarjeta(registrado), 400) : ''
    return ok(t ? `Tarjeta: «${t.slice(0, 150)}»` : 'No se encontró la tarjeta', t.includes('Sección B'))
  }],
])
await caso('4.11', ...G4, 'Cancelar el registro', 1, 'Docente', A.correo, [
  ['Abrir «Registrar proyecto», escribir el nombre «No debe guardarse» y pulsar «Cancelar»', 'Vuelve a la lista sin crear el proyecto', async () => {
    await abrirRegistro(); await p.getByLabel('Nombre del proyecto').fill('No debe guardarse'); await p.getByRole('button', { name: 'Cancelar' }).click(); await espera(1000)
    const v = await visible(p.getByRole('heading', { name: 'Mis proyectos' })); const n = await tarjeta('No debe guardarse').count()
    return ok(`${v ? 'Volvió a «Mis proyectos»' : 'No volvió a la lista'}; ${n ? 'el proyecto se creó' : 'no se creó ningún proyecto'}`, v && n === 0)
  }],
])

// ───────────────────────── 5. Fuentes de evidencia ─────────────────────────
const G5 = ['5', 'Fuentes de evidencia del proyecto', 'Evidencias']
await caso('5.1', ...G5, 'Resumen del proyecto con las cifras de la evidencia', 3, 'Docente', A.correo, [
  ['Clic en «Ver proyecto» de «Seguimiento académico»', 'Pestaña Resumen con commits, tareas terminadas, documentos y fuentes', async () => {
    await abrirProyecto('Seguimiento académico'); await espera(1500)
    const vals = []
    for (const e of ['Commits guardados', 'Tareas terminadas', 'Documentos guardados', 'Fuentes previstas']) vals.push(`${e}: ${(await texto(stat(e))).replace(e, '').trim()}`)
    return ok(vals.join('; '), vals.every(v => /\d/.test(v)))
  }],
])
await caso('5.2', ...G5, 'Commits leídos de GitHub', 4, 'Docente', A.correo, [
  ['Abrir la pestaña «GitHub»', 'Lista de commits con autor, fecha, mensaje y SHA', async () => {
    await p.getByRole('tab', { name: 'GitHub' }).click(); await espera(1500)
    const filas = await p.locator('tbody tr').count(); const primera = filas ? await texto(p.locator('tbody tr'), 160) : ''
    return ok(`${filas} commits; primera fila: «${primera}»`, filas === 20 && /\d{2}\/\d{2}\/2026/.test(primera) && /[0-9a-f]{7}/.test(primera))
  }],
  ['Escribir «Ana» en «Buscar por mensaje, autor o SHA…»', 'Solo quedan los commits que coinciden', async () => {
    const antes = await p.locator('tbody tr').count(); await p.getByPlaceholder('Buscar por mensaje, autor o SHA…').fill('Ana'); await espera(600)
    const despues = await p.locator('tbody tr').count(); const t = despues ? await texto(p.locator('tbody tr')) : ''
    return ok(`${antes} → ${despues} commits; primero: «${t.slice(0, 100)}»`, despues > 0 && despues < antes && /Ana/.test(t))
  }],
], { comentarios: 'Los commits del dataset TA-017 no traen URL, por eso la columna del enlace muestra «—». El botón para abrir el commit en GitHub se comprobó con datos que sí la traen en CP-API7 (e2e-api/conectado.spec.js).' })
await caso('5.3', ...G5, 'Tareas leídas de Notion', 4, 'Docente', A.correo, [
  ['Abrir la pestaña «Notion»', 'Lista de tareas con responsable, estado y fecha límite', async () => {
    await p.getByRole('tab', { name: 'Notion' }).click(); await espera(1500)
    const filas = await p.locator('tbody tr').count(); const enc = (await p.locator('thead').first().innerText()).replace(/\s+/g, ' ')
    return ok(`${filas} tareas; columnas: ${enc}`, filas > 0)
  }],
])
await caso('5.4', ...G5, 'Documentos leídos de Google Drive', 3, 'Docente', A.correo, [
  ['Abrir la pestaña «Google Drive»', 'Lista de documentos con tipo y fecha de modificación', async () => {
    await p.getByRole('tab', { name: 'Google Drive' }).click(); await espera(1500)
    const filas = await p.locator('tbody tr').count(); return ok(`${filas} documentos en la tabla`, filas > 0)
  }],
])
await caso('5.5', ...G5, 'Proyecto sin carpeta de Google Drive', 2, 'Docente', A.correo, [
  [`Abrir «${registrado}» (registrado sin Drive) y revisar el Resumen`, 'Drive figura como no configurada y no hay error', async () => {
    await abrirProyecto(registrado)
    const v = await visible(p.getByText('No configurada (opcional)')); const f = (await texto(stat('Fuentes previstas'))).replace('?', '')
    return ok(`${v ? '«Drive: No configurada (opcional)» visible' : 'No muestra «No configurada»'}; ${f}`, v && f.includes('2'))
  }],
])

// ───────────────────────── 6. Integrantes ─────────────────────────
const G6 = ['6', 'Aporte de los integrantes', 'Evidencias']
await caso('6.1', ...G6, 'Avance por integrante', 4, 'Docente', A.correo, [
  ['Abrir «Seguimiento académico» y la pestaña «Integrantes» (vista «Avance»)', 'Una fila por integrante con avance, tareas verificadas, puntos, horas y aporte', async () => {
    await abrirProyecto('Seguimiento académico'); await p.getByRole('tab', { name: 'Integrantes' }).click()
    await p.getByText('Avance por integrante').waitFor(); await espera(1500)
    const t = await texto(p.locator('main'), 4000); const nombres = ['Ana Torres', 'Luis Vega', 'Marta Ruiz', 'Diego Paz'].filter(n => t.includes(`GitHub: ${n}`))
    const fila = (t.match(/AT Ana Torres .{0,90}/) || [''])[0]
    return ok(`${nombres.length} integrantes (${nombres.join(', ')}); fila: «${fila}»`, nombres.length === 4)
  }],
  ['En el selector «Integrante», elegir «Ana Torres»', 'Solo se muestra el detalle de esa integrante', async () => {
    const sel = p.locator('select').filter({ hasText: 'Ana Torres' }).first(); await sel.selectOption({ label: 'Ana Torres' }); await espera(1200)
    const t = await texto(p.locator('main'), 4000); const otros = ['Luis Vega', 'Marta Ruiz', 'Diego Paz'].filter(n => t.includes(`GitHub: ${n}`))
    return ok(`Se muestra Ana Torres: ${t.includes('Ana Torres') ? 'sí' : 'no'}; otros integrantes en la vista: ${otros.length ? otros.join(', ') : 'ninguno'}`, t.includes('Ana Torres') && otros.length === 0)
  }],
])
await caso('6.2', ...G6, 'Verificación de tareas en «Listo» contra los commits', 4, 'Docente', A.correo, [
  ['Volver a «Todos» y abrir la vista «Verificación»', 'Cada tarea en «Listo» indica si la respaldan commits de su responsable', async () => {
    await p.locator('select').filter({ hasText: 'Ana Torres' }).first().selectOption({ index: 0 }); await espera(600)
    await p.getByRole('tab', { name: 'Verificación' }).click(); await espera(1500)
    const s = p.getByRole('region', { name: 'Verificación de lo declarado en Notion' }).or(p.locator('section[aria-label="Verificación de lo declarado en Notion"]'))
    const t = await texto(s, 600); const resumen = (t.match(/\d+ de \d+ tareas en «Listo»[^.]*\./) || [''])[0]
    const opciones = (await s.locator('select').first().locator('option').allInnerTexts()).join(', ')
    return ok(`«${resumen}» Clasificación: ${opciones}`, Boolean(resumen) && opciones.length > 0)
  }],
])
await caso('6.3', ...G6, 'Historia semanal por integrante', 3, 'Docente', A.correo, [
  ['Abrir la vista «Historia semanal»', 'Semana a semana: lo planificado frente a lo hecho', async () => {
    await p.getByRole('tab', { name: 'Historia semanal' }).click(); await espera(1500)
    const sec = p.locator('section[aria-label^="Historia semanal de "]'); const n = await sec.count()
    const quien = n ? (await sec.first().getAttribute('aria-label')).replace('Historia semanal de ', '') : ''
    const t = n ? await texto(sec.first(), 260) : ''
    return ok(`Historia semanal de ${quien || '—'}: «${t.slice(0, 200)}»`, n > 0 && /semana/i.test(t))
  }],
])
await caso('6.4', ...G6, 'Pull requests frente a su código', 3, 'Docente', A.correo, [
  ['Abrir «G12 · Agentes de seguimiento» → «Integrantes» → «Pull requests»', 'Cada pull request indica si el código es de quien lo abrió y si menciona una tarea', async () => {
    await abrirProyecto('G12'); await p.getByRole('tab', { name: 'Integrantes' }).click(); await espera(1000)
    await p.getByRole('tab', { name: 'Pull requests' }).click()
    await p.waitForFunction(() => !document.querySelector('.esqueleto'), null, { timeout: 60000 }); await espera(1000)
    const s = p.locator('section[aria-label="Pull requests frente a su código"]'); const t = await texto(s, 800)
    const resumen = (t.match(/\d+ de \d+ pull requests[^.]*\./) || [''])[0]
    const opciones = (await s.locator('select').first().locator('option').allInnerTexts()).join(', ')
    return ok(`«${resumen}» Clasificación: ${opciones}`, Boolean(resumen))
  }],
])

// ───────────────────────── 7. Supervisión (Dashboard) ─────────────────────────
const G7 = ['7', 'Supervisión y cálculo de indicadores', 'Supervisión']
const indicadores = async () => {
  const v = {}; for (const [k, e] of [['I1', 'Tareas completadas (I1)'], ['I2', 'Tareas pendientes (I2)'], ['I3', 'Tareas vencidas (I3)'], ['I4', 'Días sin actividad (I4)']]) {
    v[k] = ((await texto(stat(e))).replace(e, '').match(/\d+(?:[,.]\d+)?/) || ['?'])[0]
  } return v
}
await caso('7.1', ...G7, 'Ejecutar la supervisión de un proyecto con fecha de corte', 4, 'Docente', A.correo, [
  ['Abrir «Seguimiento académico» → «Ver Dashboard»; fecha de corte 12/10/2026; clic en «Ejecutar supervisión»', 'Se guarda el corte y se muestran I1–I4 con el estado de las fuentes', async () => {
    await dashboard('Seguimiento académico'); await ejecutarCorte('2026-10-12'); await espera(800)
    const tr = await texto(p.locator('.traza'), 200); return ok(`Traza: «${tr}»`, tr.includes('2026-10-12'))
  }],
  ['Comparar I1–I4 con el oráculo del dataset TA-017 (40 %, 60 %, 4 y 0)', 'I1 = 40 %, I2 = 60 %, I3 = 4, I4 = 0', async () => {
    const v = await indicadores(); return ok(`I1 = ${v.I1}, I2 = ${v.I2}, I3 = ${v.I3}, I4 = ${v.I4}`, v.I1.startsWith('40') && v.I2.startsWith('60') && v.I3 === '4' && v.I4 === '0')
  }],
])
await caso('7.2', ...G7, 'Indicadores de un proyecto estancado', 4, 'Docente', A.correo, [
  ['Abrir «Biblioteca digital» → «Ver Dashboard»; corte 12/10/2026; «Ejecutar supervisión»', 'I1 = 37,5 %, I2 = 62,5 %, I3 = 2, I4 = 7 (oráculo)', async () => {
    await dashboard('Biblioteca digital'); await ejecutarCorte('2026-10-12'); await espera(800)
    const v = await indicadores(); return ok(`I1 = ${v.I1}, I2 = ${v.I2}, I3 = ${v.I3}, I4 = ${v.I4}`, /^37[,.]5/.test(v.I1) && /^62[,.]5/.test(v.I2) && v.I3 === '2' && v.I4 === '7')
  }],
])
await caso('7.3', ...G7, 'Ayuda de un indicador', 2, 'Docente', A.correo, [
  ['Clic en el botón «?» de I1 («Cómo se calcula: I1»)', 'Muestra la fórmula y las cifras del proyecto', async () => {
    await p.getByRole('button', { name: /Cómo se calcula: I1/ }).first().click(); await espera(800)
    const t = await texto(p.locator('[role=dialog], [role=tooltip], .ayuda-contenido, .popover').first(), 300)
    await p.keyboard.press('Escape'); return ok(`«${t.slice(0, 180)}»`, /Listo|tareas|×|\//i.test(t))
  }],
])
await caso('7.4', ...G7, 'Estado de las fuentes en el corte', 3, 'Docente', A.correo, [
  ['Revisar el bloque del estado de las fuentes en el Dashboard', 'GitHub, Notion y Drive aparecen como disponibles', async () => {
    const t = await texto(p.locator('main'), 3000); const m = t.match(/(GitHub|Notion|Google Drive|Drive)[^.]{0,60}(disponible|fallida|no configurada)/gi) || []
    return ok(m.length ? m.slice(0, 3).join('; ') : 'No se identificó el estado de las fuentes', m.length >= 3 && !/fallida/i.test(m.join(' ')))
  }],
])
await caso('7.5', ...G7, 'Repetir el corte del mismo día no duplica el historial', 3, 'Docente', A.correo, [
  ['En «Biblioteca digital», ejecutar otra vez la supervisión con corte 12/10/2026', 'El historial sigue con un solo corte de esa fecha', async () => {
    await ejecutarCorte('2026-10-12'); await espera(800)
    const t = await token(); const h = await (await fetch(`${API}/proyectos/2/historial`, { headers: { authorization: `Bearer ${t}` } })).json()
    const n = h.cortes.filter(c => c.fecha_corte === '2026-10-12').length
    return ok(`Cortes del 12/10/2026 en el historial: ${n}; total de cortes: ${h.total_cortes}`, n === 1)
  }],
])
await caso('7.6', ...G7, 'Un proyecto desactivado no admite cortes', 3, 'Docente', A.correo, [
  [`Desactivar «${apoyo.nombre}» y pedir un corte por la API (POST /proyectos/{id}/consolidacion)`, 'La API rechaza el corte', async () => {
    await apiDesactivar(apoyo.id); const t = await token()
    const r = await fetch(`${API}/proyectos/${apoyo.id}/consolidacion`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` }, body: JSON.stringify({ fecha_corte: '2026-10-12' }) })
    const cuerpo = (await r.text()).slice(0, 160); return ok(`HTTP ${r.status}: ${cuerpo}`, r.status >= 400 && r.status < 500)
  }],
])

// ───────────────────────── 8. Alertas ─────────────────────────
const G8 = ['8', 'Alertas y su evidencia', 'Supervisión']
await caso('8.1', ...G8, 'Alertas del corte con su conteo por regla', 4, 'Docente', A.correo, [
  ['En el Dashboard de «Seguimiento académico» con corte 12/10/2026, revisar la sección Alertas', '6 alertas: R1 (4) y R2 (2), igual que el oráculo', async () => {
    await dashboard('Seguimiento académico'); await ejecutarCorte('2026-10-12'); await espera(800)
    const h = await texto(p.getByRole('heading', { name: /^Alertas · \d+$/ })); const botones = (await p.getByRole('group', { name: 'Filtrar alertas por regla' }).getByRole('button').allInnerTexts()).join(', ')
    return ok(`${h}; filtros: ${botones}`, h.endsWith('6') && botones.includes('R1 (4)') && botones.includes('R2 (2)'))
  }],
])
await caso('8.2', ...G8, 'Filtro de alertas por regla', 2, 'Docente', A.correo, [
  ['Clic en el filtro «R1 (4)»', 'Solo se listan las 4 alertas R1', async () => {
    await p.getByRole('button', { name: /^R1 \(/ }).click(); await espera(600)
    const n = await p.getByRole('button', { name: /Ver detalle y evidencia: R1/ }).count(); const otros = await p.getByRole('button', { name: /Ver detalle y evidencia: R2/ }).count()
    return ok(`${n} alertas R1 y ${otros} de otras reglas`, n === 4 && otros === 0)
  }],
])
await caso('8.3', ...G8, 'Detalle de una alerta con explicación y evidencia', 4, 'Docente', A.correo, [
  ['Clic en «Ver detalle y evidencia» de la primera alerta R1', 'Muestra por qué se generó, la regla, la explicación y la evidencia de origen', async () => {
    await p.getByRole('button', { name: /Ver detalle y evidencia: R1/ }).first().click()
    const porque = await visible(p.getByRole('heading', { name: '¿Por qué se generó?' })); const regla = await visible(p.getByText('Regla R1'))
    const exp = await visible(p.getByText(/Explicación: (plantilla|Gemini)/)); const ev = await visible(p.getByRole('heading', { name: 'Evidencia de origen' }))
    return ok(`¿Por qué se generó?: ${porque ? 'sí' : 'no'}; Regla R1: ${regla ? 'sí' : 'no'}; explicación: ${exp ? await texto(p.getByText(/Explicación: (plantilla|Gemini)/)) : 'no'}; evidencia de origen: ${ev ? 'sí' : 'no'}`, porque && regla && exp && ev)
  }],
  ['Leer el aviso al pie del detalle', 'Indica que la alerta no asigna notas', async () => {
    const v = await visible(p.getByText('no asigna notas')); return ok(v ? 'Aviso «… no asigna notas …» visible' : 'Sin aviso', v)
  }],
])
await caso('8.4', ...G8, 'Navegar entre las alertas del corte', 1, 'Docente', A.correo, [
  ['Clic en «Alerta siguiente»', 'Se abre otra alerta del mismo corte', async () => {
    const tarea = async () => ((await texto(p.locator('main'), 3000)).match(/Tarea:\s*[^·]{3,60}/) || ['(sin tarea)'])[0].trim()
    const antes = await tarea(); await p.getByRole('button', { name: 'Alerta siguiente' }).click(); await espera(1000)
    const despues = await tarea(); return ok(`Antes: «${antes}»; después: «${despues}»`, antes !== despues && !despues.includes('sin tarea'))
  }],
])
await caso('8.5', ...G8, 'Marcar una alerta como revisada', 2, 'Docente', A.correo, [
  ['Clic en «Marcar revisada»', 'La alerta cambia a revisada', async () => {
    await p.getByRole('button', { name: /Marcar (como )?revisada/ }).click(); await espera(600)
    const t = await texto(p.locator('.alerta-lateral'), 300); return ok(`Estado: «${t.slice(0, 120)}»`, /revisada/i.test(t))
  }],
], { comentarios: 'El estado «revisada» se guarda solo durante la sesión del navegador (declarado en el manual de usuario).' })
await caso('8.6', ...G8, 'Alertas de inactividad en GitHub y Drive (R3 y R4)', 4, 'Docente', A.correo, [
  ['Dashboard de «Biblioteca digital» con corte 12/10/2026', '7 alertas: R1 (2), R2 (3), R3 (1) y R4 (1)', async () => {
    await dashboard('Biblioteca digital'); await ejecutarCorte('2026-10-12'); await espera(800)
    const h = await texto(p.getByRole('heading', { name: /^Alertas · \d+$/ })); const botones = (await p.getByRole('group', { name: 'Filtrar alertas por regla' }).getByRole('button').allInnerTexts()).join(', ')
    return ok(`${h}; filtros: ${botones}`, h.endsWith('7') && ['R1 (2)', 'R2 (3)', 'R3 (1)', 'R4 (1)'].every(x => botones.includes(x)))
  }],
])

// ───────────────────────── 9. Historial y reporte ─────────────────────────
const G9 = ['9', 'Historial y reporte', 'Supervisión']
await caso('9.1', ...G9, 'Historial de cortes del proyecto', 3, 'Docente', A.correo, [
  ['En «Seguimiento académico», clic en «Historial» de la barra lateral', 'Lista los cortes guardados con sus indicadores', async () => {
    await abrirProyecto('Seguimiento académico'); await p.getByRole('navigation', { name: 'Navegación docente' }).getByRole('button', { name: 'Historial' }).click()
    await p.getByRole('heading', { name: 'Historial de supervisión' }).waitFor(); await espera(1200)
    const c1 = await visible(p.getByRole('cell', { name: '06/10/2026' })), c2 = await visible(p.getByRole('cell', { name: '12/10/2026' }))
    return ok(`Corte 06/10/2026: ${c1 ? 'sí' : 'no'}; corte 12/10/2026: ${c2 ? 'sí' : 'no'}`, c1 && c2)
  }],
  ['Revisar la sección «Comparación entre cortes»', 'Muestra la evolución de I1 e I2', async () => {
    const v = await visible(p.getByRole('heading', { name: 'Comparación entre cortes' })); const g = await p.locator('svg[aria-label^="Evolución de I1 e I2"]').getAttribute('aria-label').catch(() => '')
    return ok(`${v ? 'Sección visible' : 'Sin sección'}; gráfico: «${(g || 'no encontrado').slice(0, 120)}»`, v && Boolean(g))
  }],
])
await caso('9.2', ...G9, 'Reporte imprimible', 2, 'Docente', A.correo, [
  ['Clic en «Imprimir reporte»', 'Abre el diálogo de impresión del navegador (se puede guardar como PDF)', async () => {
    await p.evaluate(() => { window.__impreso = false; window.print = () => { window.__impreso = true } })
    await p.getByRole('button', { name: 'Imprimir reporte' }).click(); await espera(600)
    const i = await p.evaluate(() => window.__impreso); return ok(i ? 'Se invocó la impresión del navegador' : 'No se invocó la impresión', i)
  }],
], { comentarios: 'En la ejecución automática se interceptó window.print para no abrir el diálogo.' })

// ───────────────────────── 10. Validación funcional (CP-17) ─────────────────────────
const G10 = ['10', 'Validación de la aplicación del equipo', 'Validación']
const validar = async nombre => {
  await abrirProyecto(nombre); await p.getByRole('tab', { name: 'Validación web' }).click(); await espera(800)
  await p.getByRole('button', { name: 'Ejecutar validación' }).click()
  await p.getByRole('heading', { name: 'Último resultado' }).waitFor({ timeout: 120000 }); await espera(800)
  return texto(p.locator('.validacion-resultado'), 300)
}
await caso('10.1', ...G10, 'Validación con la aplicación disponible (PASS)', 4, 'Docente', A.correo, [
  [`En «${registrado}» (URL http://localhost:4174/, elemento «text=Iniciar sesión»): pestaña «Validación web» → «Ejecutar validación»`, 'Resultado PASS registrado con fecha y duración', async () => {
    const t = await validar(registrado); return ok(`«${t.slice(0, 160)}»`, /PASS/.test(t))
  }],
])
let fallo = await apiProyecto(`Validación FAIL ${SELLO}`, { url_publica: 'http://localhost:9/', elemento_verificar: '#no-existe' })
await caso('10.2', ...G10, 'Validación con la aplicación caída (FAIL)', 4, 'Docente', A.correo, [
  [`En «${fallo.nombre}» (URL http://localhost:9/, sin servicio): «Ejecutar validación»`, 'Resultado FAIL registrado con el motivo', async () => {
    await p.reload(); await p.getByRole('heading', { name: 'Mis proyectos' }).waitFor().catch(() => {}); const t = await validar(fallo.nombre); return ok(`«${t.slice(0, 160)}»`, /FAIL/.test(t))
  }],
])

// ───────────────────────── 11. Acceso y aislamiento ─────────────────────────
const G11 = ['11', 'Acceso y aislamiento entre docentes', 'Seguridad']
await caso('11.1', ...G11, 'Un docente no ve los proyectos de otro', 4, 'Docente B', B.correo, [
  [`Iniciar sesión con «${B.correo}»`, 'Mis proyectos no muestra los proyectos del docente A', async () => {
    await nuevaPagina(); await ingresar(B); await espera(1200)
    const n = await tarjeta('').count(); const ajeno = await tarjeta('Seguimiento académico').count()
    return ok(`${n} proyectos visibles; «Seguimiento académico»: ${ajeno ? 'visible' : 'no visible'}`, ajeno === 0)
  }],
  ['Pedir por la API el proyecto 1 del docente A con el token del docente B (GET /proyectos/1)', 'HTTP 404 sin datos', async () => {
    const t = await token(B); const r = await fetch(`${API}/proyectos/1`, { headers: { authorization: `Bearer ${t}` } })
    return ok(`HTTP ${r.status}: ${(await r.text()).slice(0, 80)}`, r.status === 404)
  }],
  ['Pedir los commits del proyecto 1 con el token del docente B (GET /proyectos/1/commits)', 'HTTP 404 sin datos', async () => {
    const t = await token(B); const r = await fetch(`${API}/proyectos/1/commits`, { headers: { authorization: `Bearer ${t}` } })
    return ok(`HTTP ${r.status}`, r.status === 404)
  }],
])
await caso('11.2', ...G11, 'Rutas privadas sin sesión', 4, 'Sin sesión', '—', [
  ['Sin iniciar sesión, abrir directamente #dashboard', 'Se muestra el formulario de ingreso', async () => {
    await nuevaPagina(); await p.goto(`${FRONT}#dashboard`); await espera(1500)
    const login = await visible(p.getByLabel('Correo del docente')); const dash = await p.getByRole('heading', { name: 'Dashboard', exact: true }).count()
    return ok(`${login ? 'Formulario de ingreso visible' : 'No aparece el ingreso'}; Dashboard ${dash ? 'visible' : 'no visible'}`, login && !dash)
  }],
])

// ───────────────────────── 12. Interfaz adaptable ─────────────────────────
const G12 = ['12', 'Interfaz en teléfono y navegación', 'Interfaz']
await caso('12.1', ...G12, 'Uso en un teléfono (390 × 844)', 3, 'Docente', A.correo, [
  ['Abrir la aplicación en una pantalla de 390 × 844 e iniciar sesión', 'Se muestran los proyectos sin desplazamiento horizontal', async () => {
    await nuevaPagina({ width: 390, height: 844 }); await ingresar(); await espera(1000)
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth); return ok(`Ancho del documento: ${ancho} px`, ancho <= 391)
  }],
  ['Clic en el botón «Menú»', 'Se abre el panel de navegación con sus secciones', async () => {
    await p.getByRole('button', { name: 'Menú' }).click(); await espera(800)
    const v = await visible(p.getByRole('navigation', { name: 'Navegación docente' }).getByRole('button', { name: 'Historial' }))
    return ok(v ? 'Panel abierto con «Mis proyectos», «Dashboard», «Historial» y «Cuenta docente»' : 'El panel no se abrió', v)
  }],
])
await caso('12.2', ...G12, 'Título de la pestaña según la pantalla', 1, 'Docente', A.correo, [
  ['Abrir «Mis proyectos» y luego «Cambiar contraseña»', 'El título del navegador cambia con cada pantalla', async () => {
    await nuevaPagina(); await ingresar(); const t1 = await p.title(); await irA('cuenta'); await espera(500); const t2 = await p.title()
    return ok(`«${t1}» → «${t2}»`, t1.startsWith('Mis proyectos') && t2.startsWith('Cambiar contraseña'))
  }],
])

// Limpieza: los proyectos de apoyo quedan desactivados.
for (const id of [fallo.id]) await apiDesactivar(id).catch(() => {})
try {
  const t = await token(); const lista = await (await fetch(`${API}/proyectos?incluir_inactivos=true`, { headers: { authorization: `Bearer ${t}` } })).json()
  for (const q of lista) if (q.nombre === registrado) await apiDesactivar(q.id)
} catch {}

fs.writeFileSync(`${SALIDA}/resultados.json`, JSON.stringify({ fecha: new Date().toISOString(), resultados }, null, 1))
console.log('TOTAL', resultados.length, 'PASE', resultados.filter(r => r.estado === 'PASE').length)
await b.close()
