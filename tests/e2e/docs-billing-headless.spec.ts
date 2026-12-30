import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'
import { countOverlaps } from '../support/overlaps'

/*
 * The headless build of the billing screen: the same app from `@ghostvue/vue`
 * with one consumer stylesheet. Keyboard, focus and ARIA steps shared with the
 * themed build live in docs-showcases.spec.ts and
 * docs-example-walkthrough.spec.ts, which run against both pages. This file
 * covers what only the pair has: the Build links between them, and that the
 * headless page renders no themed component.
 */

test.describe('Billing & Invoices, headless build', () => {
  test('links the themed and headless builds from the example toolbar', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/examples/billing`)
    const build = page
      .getByRole('group', { name: 'Example preview' })
      .getByRole('navigation', { name: 'Build' })
    await expect(build.getByRole('link')).toHaveText(['Themed', 'Headless'])
    await expect(
      build.getByRole('link', { name: 'Themed', exact: true }),
    ).toHaveAttribute('aria-current', 'page')
    await expect(
      build.getByRole('link', { name: 'Headless', exact: true }),
    ).not.toHaveAttribute('aria-current', /.*/)

    // Keyboard only: the link is a Tab stop and Enter follows it.
    await build.getByRole('link', { name: 'Headless', exact: true }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/examples\/billing-headless$/)
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Billing & Invoices, headless',
      }),
    ).toBeVisible()
    await expect(
      page.getByRole('table', { name: 'Invoices', exact: true }),
    ).toBeVisible()
    await expect(
      build.getByRole('link', { name: 'Headless', exact: true }),
    ).toHaveAttribute('aria-current', 'page')

    await build.getByRole('link', { name: 'Themed', exact: true }).click()
    await expect(page).toHaveURL(/\/examples\/billing$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Billing & Invoices' }),
    ).toBeVisible()
  })

  test('renders no themed component, overlays and toasts included', async ({
    page,
    docsUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${docsUrl}/examples/billing-headless`)
    const table = page.getByRole('table', { name: 'Invoices', exact: true })
    await expect(table).toBeVisible()

    // Themed wrappers mark their roots `data-themed`; none may appear.
    const themed = page.locator(
      '.ledger [data-themed], .ledger[data-themed], .ledger-scrim[data-themed]',
    )
    await expect(themed).toHaveCount(0)
    await table.getByRole('button', { name: 'Actions for INV-1050' }).click()
    await expect(page.getByRole('menu')).toBeVisible()
    await expect(themed).toHaveCount(0)
    await page.keyboard.press('Escape')
    await table.getByRole('button', { name: 'INV-1050', exact: true }).click()
    const drawer = page.getByRole('dialog', { name: 'Invoice INV-1050' })
    await expect(drawer).toBeVisible()
    await expect(themed).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await page.getByRole('button', { name: 'Export CSV' }).click()
    await expect(
      page
        .getByRole('region', { name: 'Notifications' })
        .getByText('Invoices exported', { exact: true }),
    ).toBeVisible()
    await expect(themed).toHaveCount(0)
  })

  test('opens the source on the stylesheet, beside the app', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${docsUrl}/examples/billing-headless`)
    await page.getByRole('button', { name: 'View source' }).click()
    const source = page.getByRole('region', { name: 'Source' })
    await expect(source).toBeVisible()
    const tabs = source.locator('.vp-code-group .tabs label')
    await expect(tabs.first()).toHaveText('billing-headless.css')
    const stylesheet = source.locator('.vp-code-group .blocks > .active')
    await expect(stylesheet).toBeVisible()
    await expect(stylesheet).toContainText("[data-part='track']")

    const app = await page.locator('.ghost-example-page__app').boundingBox()
    const panel = await source.boundingBox()
    expect(app && panel && panel.x >= app.x + app.width).toBe(true)
  })

  test('keeps a long toast inside a 390px phone', async ({ page, docsUrl }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${docsUrl}/examples/billing-headless`)
    const table = page.getByRole('table', { name: 'Invoices', exact: true })
    await expect(table).toBeVisible()
    await page
      .getByRole('searchbox', { name: 'Search invoices' })
      .fill('INV-1038')
    await table.getByRole('button', { name: 'Actions for INV-1038' }).click()
    await page.getByRole('menuitem', { name: 'Send reminder' }).click()
    // The longest toast in the app: a title, a contact email and Dismiss.
    const toast = page
      .getByRole('region', { name: 'Notifications' })
      .locator('[data-part="root"]')
      .filter({ hasText: 'Reminder sent' })
    await expect(toast).toContainText('To billing@arcade.example')
    const box = await toast.boundingBox()
    expect(box).not.toBeNull()
    if (!box) return
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
    // No part of the text is clipped inside the toast either.
    expect(
      await toast.evaluate((node) =>
        [node, ...node.querySelectorAll('*')].every(
          (part) => part.scrollWidth <= part.clientWidth + 1,
        ),
      ),
    ).toBe(true)
  })

  for (const scheme of ['light', 'dark'] as const) {
    test(`passes axe and fits a 390px phone in ${scheme}`, async ({
      page,
      docsUrl,
    }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(`${docsUrl}/examples/billing-headless`)
      await expect(
        page.getByRole('table', { name: 'Invoices', exact: true }),
      ).toBeVisible()
      // The status segments give way to a select on a narrow app.
      await expect(page.getByRole('combobox', { name: 'Status' })).toBeVisible()
      await expect(
        page.getByRole('group', { name: 'Invoice status' }),
      ).toBeHidden()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
      await expectNoAxeViolations(page, { include: '.ledger-gallery' })
    })
  }

  test('keeps the metrics apart on a phone with large text', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${docsUrl}/examples/billing-headless`)
    const amounts = page.locator('.ledger-metrics__amount')
    await expect(amounts).toHaveCount(3)
    for (const size of ['100%', '140%', '200%']) {
      await page.addStyleTag({
        content: `html { font-size: ${size} !important }`,
      })
      expect(await countOverlaps(amounts), size).toBe(0)
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`renders the ${mode} headless showcase @visual`, async ({
      page,
      docsUrl,
    }) => {
      await page.setViewportSize(
        mode === 'light'
          ? { width: 1280, height: 1200 }
          : { width: 390, height: 1440 },
      )
      await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
      await page.goto(`${docsUrl}/examples/billing-headless`)
      await expect(
        page.getByRole('table', { name: 'Invoices', exact: true }),
      ).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute(
        'data-ghost-mode',
        mode,
      )
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => {
        window.scrollTo(0, 0)
      })
      await expect(page.locator('.ledger-gallery')).toHaveScreenshot(
        `billing-headless-${mode}.png`,
      )
    })
  }
})
