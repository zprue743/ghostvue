import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect, waitForHydration } from '../support/docs'

/*
 * The billing screen's action rows are GhostToolbars. Both builds share the
 * markup, so the keyboard path runs against each; layout checks cover the
 * themed recipe only.
 */
const builds = [
  { name: 'themed', path: '/examples/billing', gallery: '.billing-gallery' },
  {
    name: 'headless',
    path: '/examples/billing-headless',
    gallery: '.ledger-gallery',
  },
] as const

async function openBilling(page: Page, docsUrl: string, path: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${docsUrl}${path}`)
  const table = page.getByRole('table', { name: 'Invoices', exact: true })
  await expect(table).toBeVisible()
  await waitForHydration(page)
  return table
}

test.describe('Billing & Invoices action rows', () => {
  for (const build of builds) {
    test(`each action row is one Tab stop, ${build.name} build @cross-browser`, async ({
      page,
      docsUrl,
    }) => {
      const table = await openBilling(page, docsUrl, build.path)
      const tools = page.getByRole('toolbar', { name: 'Invoice tools' })
      const shortcuts = tools.getByRole('switch', {
        name: 'Single-key shortcuts',
      })
      const exportCsv = tools.getByRole('button', { name: 'Export CSV' })
      await shortcuts.focus()
      await page.keyboard.press('End')
      await expect(exportCsv).toBeFocused()
      await page.keyboard.press('Home')
      await expect(shortcuts).toBeFocused()
      await page.keyboard.press('Space')
      await expect(shortcuts).not.toBeChecked()
      await page.keyboard.press('Space')
      await expect(shortcuts).toBeChecked()
      await page.keyboard.press('Tab')
      await expect(tools.locator(':focus')).toHaveCount(0)

      // A paid invoice alone leaves Mark paid disabled, so the row's one stop
      // is Clear selection.
      await table.getByRole('checkbox', { name: 'Select row INV-1050' }).check()
      const bulk = page.getByRole('toolbar', {
        name: 'Selected invoice actions',
      })
      const markPaid = bulk.getByRole('button', { name: 'Mark paid' })
      const clear = bulk.getByRole('button', { name: 'Clear selection' })
      await expect(markPaid).toHaveAttribute('aria-disabled', 'true')
      const issued = page.getByRole('button', { name: 'Issued Any date' })
      await issued.focus()
      await page.keyboard.press('Tab')
      await expect(clear).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(clear).toBeFocused()

      // A draft joins the selection, and Mark paid joins the arrow keys.
      await table.getByRole('checkbox', { name: 'Select row INV-1049' }).check()
      await expect(markPaid).not.toHaveAttribute('aria-disabled', 'true')
      await clear.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(markPaid).toBeFocused()
      await expectNoAxeViolations(page, { include: build.gallery })

      // Enter pays the draft. The button turns off but keeps focus, and the
      // arrows still lead to the action that is left.
      await page.keyboard.press('Enter')
      await expect(markPaid).toHaveAttribute('aria-disabled', 'true')
      await expect(markPaid).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(clear).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(bulk).toHaveCount(0)
      await expect(
        table.getByRole('checkbox', { name: 'Select all rows' }),
      ).toBeFocused()
    })
  }

  test('mirrors the arrow keys with the layout in RTL @cross-browser', async ({
    page,
    docsUrl,
  }) => {
    const table = await openBilling(page, docsUrl, builds[0].path)
    await table.getByRole('checkbox', { name: 'Select row INV-1049' }).check()
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    const bulk = page.getByRole('toolbar', { name: 'Selected invoice actions' })
    const markPaid = bulk.getByRole('button', { name: 'Mark paid' })
    const clear = bulk.getByRole('button', { name: 'Clear selection' })
    const [first, second] = [
      await markPaid.boundingBox(),
      await clear.boundingBox(),
    ]
    expect(first && second && second.x < first.x).toBe(true)
    await markPaid.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(clear).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(markPaid).toBeFocused()
  })

  for (const width of [320, 390, 768] as const) {
    test(`keeps every action inside the frame at ${String(width)}px`, async ({
      page,
      docsUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      const table = await openBilling(page, docsUrl, builds[0].path)
      await table.getByRole('checkbox', { name: 'Select row INV-1049' }).check()
      const outside = await page
        .locator('.billing-workspace')
        .evaluate((frame) => {
          const { left, right } = frame.getBoundingClientRect()
          return [
            ...frame.querySelectorAll('[role="toolbar"] :is(button, label)'),
          ]
            .filter((node) => {
              const rect = node.getBoundingClientRect()
              return rect.left < left || rect.right > right || !rect.width
            })
            .map((node) => node.textContent)
        })
      expect(outside).toEqual([])
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    })
  }
})
