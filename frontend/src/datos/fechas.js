/**
 * Fechas en hora de Lima para las vistas conectadas a la API.
 * El backend guarda las fechas en UTC; el docente las lee en su hora local.
 */
const ZONA = 'America/Lima'

const partes = (fecha, opciones) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hourCycle: 'h23', ...opciones })
      .formatToParts(fecha)
      .map(p => [p.type, p.value]),
  )

const aFecha = valor => {
  if (valor === null || valor === undefined || valor === '') return null
  const d = valor instanceof Date ? valor : new Date(valor)
  return Number.isNaN(d.getTime()) ? null : d
}

/** «2026-10-12T15:30:00Z» → «12/10/2026 10:30» (hora de Lima). */
export function fechaHoraLima(iso) {
  const d = aFecha(iso)
  if (!d) return String(iso ?? '')
  const p = partes(d, {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`
}

/** Día del calendario de Lima como «AAAA-MM-DD». */
export function diaLima(valor) {
  const d = aFecha(valor)
  if (!d) return null
  const p = partes(d, { day: '2-digit', month: '2-digit', year: 'numeric' })
  return `${p.year}-${p.month}-${p.day}`
}

const diasEntre = (desde, hasta) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86400000)

/**
 * Tiempo transcurrido en días de calendario de Lima: «hoy», «ayer», «hace 5 días»,
 * «hace 2 meses». Acepta una fecha con hora o un día «AAAA-MM-DD».
 */
export function haceCuanto(valor, ahora = new Date()) {
  const texto = String(valor ?? '')
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(texto) ? texto : diaLima(valor)
  const hoy = diaLima(ahora)
  if (!dia || !hoy) return ''
  const n = diasEntre(dia, hoy)
  if (n < 0) return 'fecha futura'
  if (n === 0) return 'hoy'
  if (n === 1) return 'ayer'
  if (n < 30) return `hace ${n} días`
  if (n < 365) {
    const meses = Math.floor(n / 30)
    return meses === 1 ? 'hace 1 mes' : `hace ${meses} meses`
  }
  const anios = Math.floor(n / 365)
  return anios === 1 ? 'hace 1 año' : `hace ${anios} años`
}
