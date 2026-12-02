/**
 * Interfaz en el teléfono (390 px de ancho): menú plegable, sin desborde lateral
 * y pestañas en una sola fila.
 */
import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

const sinDesbordeLateral = page =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test('RESP-1 · en el teléfono el menú se pliega y la página no se desborda', async ({ page }) => {
  await page.goto('/')
  expect(await sinDesbordeLateral(page)).toBe(true)
  await page.getByLabel('Correo del docente').fill('docente1@demo.test')
  await page.getByLabel('Contraseña', { exact: true }).fill('DemoDocente2026!')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByRole('heading', { name: 'Mis proyectos' })).toBeVisible()

  // El menú empieza plegado: solo se ve el botón «Menú».
  const menu = page.getByRole('button', { name: 'Menú' })
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('navigation', { name: 'Navegación docente' })).toBeHidden()
  expect(await sinDesbordeLateral(page)).toBe(true)

  // Al abrirlo se ve la navegación; al elegir una sección se vuelve a plegar.
  await menu.click()
  await page.getByRole('navigation', { name: 'Navegación docente' }).getByRole('button', { name: 'Historial' }).click()
  await expect(page.getByRole('navigation', { name: 'Navegación docente' })).toBeHidden()
  expect(await sinDesbordeLateral(page)).toBe(true)
})

test('RESP-2 · las pestañas del proyecto van en una fila que se desliza', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Correo del docente').fill('docente1@demo.test')
  await page.getByLabel('Contraseña', { exact: true }).fill('DemoDocente2026!')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await page.getByRole('button', { name: 'Ver proyecto' }).first().click()
  const tabs = page.getByRole('tablist')
  const alturas = await tabs.getByRole('tab').evaluateAll(t => [...new Set(t.map(x => Math.round(x.getBoundingClientRect().top)))])
  expect(alturas.length).toBe(1)
  expect(await sinDesbordeLateral(page)).toBe(true)
})

test('RESP-3 · en el teléfono la ayuda «?» se abre al tocarla y se ve completa', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Correo del docente').fill('docente1@demo.test')
  await page.getByLabel('Contraseña', { exact: true }).fill('DemoDocente2026!')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await page.getByRole('button', { name: 'Menú' }).click()
  await page.getByRole('navigation', { name: 'Navegación docente' }).getByRole('button', { name: 'Dashboard' }).click()
  const ayuda = page.getByRole('button', { name: /Cómo se calcula/ }).first()
  await ayuda.tap()
  const texto = page.locator('.ayuda-texto.ayuda-visible').first()
  await expect(texto).toBeVisible()
  // Sigue abierta después de tocar (no depende de «pasar el cursor»).
  await page.waitForTimeout(600)
  await expect(texto).toBeVisible()
  const caja = await texto.boundingBox()
  expect(caja.x).toBeGreaterThanOrEqual(0)
  expect(caja.x + caja.width).toBeLessThanOrEqual(390)
})
