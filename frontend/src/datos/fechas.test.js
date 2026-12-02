/** Pruebas unitarias de las fechas en hora de Lima (node --test). */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { diaLima, fechaHoraLima, haceCuanto } from './fechas.js'

test('fechaHoraLima convierte UTC a la hora de Lima (UTC-5)', () => {
  assert.equal(fechaHoraLima('2026-10-12T15:30:00Z'), '12/10/2026 10:30')
  assert.equal(fechaHoraLima('2026-10-13T04:59:59Z'), '12/10/2026 23:59')
})

test('fechaHoraLima devuelve el texto original si la fecha no es válida', () => {
  assert.equal(fechaHoraLima('sin fecha'), 'sin fecha')
  assert.equal(fechaHoraLima(null), '')
})

test('diaLima usa el día de calendario de Lima', () => {
  assert.equal(diaLima('2026-10-13T03:00:00Z'), '2026-10-12')
})

test('haceCuanto cuenta días de calendario de Lima', () => {
  const ahora = new Date('2026-10-20T15:00:00Z')
  assert.equal(haceCuanto('2026-10-20', ahora), 'hoy')
  assert.equal(haceCuanto('2026-10-19', ahora), 'ayer')
  assert.equal(haceCuanto('2026-10-13T04:59:59Z', ahora), 'hace 8 días')
  assert.equal(haceCuanto('2026-08-20', ahora), 'hace 2 meses')
  assert.equal(haceCuanto('2025-10-01', ahora), 'hace 1 año')
  assert.equal(haceCuanto('2026-10-25', ahora), 'fecha futura')
  assert.equal(haceCuanto('x', ahora), '')
})
