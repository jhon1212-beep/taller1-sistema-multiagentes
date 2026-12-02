/**
 * Accesibilidad automática con axe-core (WCAG 2.1 A y AA) en las vistas
 * principales, y confirmación antes de desactivar un proyecto.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const NORMAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

async function sinViolaciones(page, vista) {
  const { violations } = await new AxeBuilder({ page }).withTags(NORMAS).analyze()
  const resumen = violations.map(v => `${v.id} (${v.impact}): ${v.nodes.map(n => n.target.join(' ')).join(' | ')}`)
  expect(resumen, `Violaciones de accesibilidad en ${vista}`).toEqual([])
}

async function entrar(page) {
  await page.goto('/')
  await page.getByLabel('Correo del docente').fill('docente1@demo.test')
  await page.getByLabel('Contraseña', { exact: true }).fill('DemoDocente2026!')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByRole('heading', { name: 'Mis proyectos' })).toBeVisible()
}

test('A11Y-1 · inicio de sesión, proyectos, detalle, dashboard e historial sin violaciones WCAG A/AA', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Ingresar' })).toBeVisible()
  await sinViolaciones(page, 'inicio de sesión')

  await entrar(page)
  await sinViolaciones(page, 'Mis proyectos')

  await page.getByRole('button', { name: 'Ver proyecto' }).first().click()
  await expect(page.getByRole('tablist')).toBeVisible()
  await sinViolaciones(page, 'detalle del proyecto')

  await page.getByRole('button', { name: 'Ver Dashboard' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible()
  await sinViolaciones(page, 'Dashboard')

  await page.getByRole('navigation', { name: 'Navegación docente' }).getByRole('button', { name: 'Historial' }).click()
  await expect(page.getByRole('heading', { name: /Historial/ }).first()).toBeVisible()
  await sinViolaciones(page, 'Historial')
})

test('CONF-1 · «Desactivar» pide confirmación y «Cancelar» deja el proyecto activo', async ({ page }) => {
  await entrar(page)
  const tarjeta = page.locator('article.card', { has: page.getByRole('button', { name: 'Desactivar' }) }).first()
  const nombre = (await tarjeta.getByRole('heading', { level: 2 }).textContent()).trim()

  await tarjeta.getByRole('button', { name: 'Desactivar' }).click()
  const confirmar = page.getByRole('group', { name: `Confirmar desactivación de ${nombre}` })
  await expect(confirmar).toBeVisible()
  await expect(confirmar.getByRole('button', { name: 'Cancelar' })).toBeFocused()
  await sinViolaciones(page, 'confirmación de desactivar')

  await confirmar.getByRole('button', { name: 'Cancelar' }).click()
  await expect(confirmar).toBeHidden()
  await expect(page.getByRole('heading', { name: nombre, level: 2 })).toBeVisible()

  await tarjeta.getByRole('button', { name: 'Desactivar' }).click()
  await page.getByRole('button', { name: 'Sí, desactivar' }).click()
  await expect(page.getByRole('heading', { name: nombre, level: 2 })).toBeHidden()
})
