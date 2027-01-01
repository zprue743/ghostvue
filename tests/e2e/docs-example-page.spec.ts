import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/*
 * The shared example page layout (`ExamplePage.vue`): Built with links, the
 * preview toolbar kept in sync with the site-wide controls, and the source
 * panel beside (wide) or below (narrow) the app. The billing app itself is
 * covered in `docs-showcases.spec.ts`.
 */

async function openExamples(page: Page, docsUrl: string) {
  await page.goto(`${docsUrl}/examples/billing`)
  await expect(
    page.getByRole('table', { name: 'Invoices', exact: true }),
  ).toBeVisible()
  const toolbar = page.getByRole('group', { name: 'Example preview' })
  // Wait for hydration: the theme group reads the live theme on mount.
  await expect(
    toolbar
      .getByRole('radiogroup', { name: 'Theme' })
      .getByRole('radio', { checked: true }),
  ).toHaveCount(1)
  return toolbar
}

function navThemes(page: Page): Locator {
  return page
    .locator('.VPNavBar')
    .getByRole('radiogroup', { name: 'Documentation theme' })
}

async function expectFocusVisible(locator: Locator): Promise<void> {
  await expect(locator).toBeFocused()
  const outline = await locator.evaluate((node) => {
    const style = getComputedStyle(node)
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) }
  })
  expect(outline.style).not.toBe('none')
  expect(outline.width).toBeGreaterThan(0)
}

test.describe('example page layout', () => {
  test('links every Built with component to a page that exists', async ({
    page,
    docsUrl,
  }) => {
    await openExamples(page, docsUrl)
    const builtWith = page.getByRole('region', { name: 'Built with' })
    const links = builtWith.getByRole('link')
    const entries = await links.evaluateAll((anchors) =>
      anchors.map((anchor) => ({
        name: anchor.textContent.trim(),
        href: anchor.getAttribute('href') ?? '',
      })),
    )
    expect(entries.length).toBeGreaterThan(5)
    expect(entries.map((entry) => entry.name)).toContain('GhostDataTable')
    for (const { name, href } of entries) {
      expect(href).toMatch(/^\/components\/[a-z-]+$/)
      const response = await page.request.get(`${docsUrl}${href}`)
      expect(response.status(), href).toBe(200)
      // Not just any 200: the page is that component's page. A long name has
      // places to break in its title.
      const html = (await response.text()).replaceAll('<wbr>', '')
      expect(html, href).toMatch(new RegExp(`<h1[^>]*>${name}\\b`))
    }

    await links.filter({ hasText: /^GhostDataTable$/ }).click()
    await expect(page).toHaveURL(/\/components\/data-table$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'GhostDataTable' }),
    ).toBeVisible()
  })

  test('keeps the toolbar theme and appearance in sync with the site-wide controls', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.emulateMedia({ colorScheme: 'light' })
    const toolbar = await openExamples(page, docsUrl)
    const html = page.locator('html')
    const theme = toolbar.getByRole('radiogroup', { name: 'Theme' })
    const nav = navThemes(page)

    // Toolbar to site-wide.
    await theme.getByRole('radio', { name: 'Calm', exact: true }).click()
    await expect(html).toHaveAttribute('data-ghost-theme', 'calm')
    await expect(
      nav.getByRole('radio', { name: 'Calm', exact: true }),
    ).toBeChecked()

    // Site-wide to toolbar.
    await nav.getByRole('radio', { name: 'Vibrant', exact: true }).click()
    await expect(html).toHaveAttribute('data-ghost-theme', 'vibrant')
    await expect(
      theme.getByRole('radio', { name: 'Vibrant', exact: true }),
    ).toBeChecked()

    const appearance = toolbar.getByRole('radiogroup', { name: 'Appearance' })
    const navAppearance = page
      .locator('.VPNavBar')
      .getByRole('switch', { name: /Switch to (light|dark) theme/i })
    await expect(
      appearance.getByRole('radio', { name: 'Light', exact: true }),
    ).toBeChecked()
    await appearance.getByRole('radio', { name: 'Dark', exact: true }).click()
    await expect(html).toHaveAttribute('data-ghost-mode', 'dark')
    await expect(navAppearance).toHaveAttribute('aria-checked', 'true')

    await navAppearance.click()
    await expect(html).toHaveAttribute('data-ghost-mode', 'light')
    await expect(
      appearance.getByRole('radio', { name: 'Light', exact: true }),
    ).toBeChecked()
  })

  test('scopes density to the example page', async ({ page, docsUrl }) => {
    const toolbar = await openExamples(page, docsUrl)
    const html = page.locator('html')
    const density = toolbar.getByRole('radiogroup', { name: 'Density' })
    await expect(html).not.toHaveAttribute('data-ghost-density', /.*/)

    await density.getByRole('radio', { name: 'Spacious', exact: true }).click()
    await expect(html).toHaveAttribute('data-ghost-density', 'spacious')
    await density.getByRole('radio', { name: 'Theme', exact: true }).click()
    await expect(html).not.toHaveAttribute('data-ghost-density', /.*/)

    // Leaving the page hands density back to the other pages' defaults.
    await density.getByRole('radio', { name: 'Compact', exact: true }).click()
    await expect(html).toHaveAttribute('data-ghost-density', 'compact')
    await page
      .getByRole('region', { name: 'Built with' })
      .getByRole('link', { name: 'GhostButton', exact: true })
      .click()
    await expect(page).toHaveURL(/\/components\/button$/)
    await expect(html).not.toHaveAttribute('data-ghost-density', /.*/)
  })

  test('operates every toolbar control from the keyboard with visible focus', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.emulateMedia({ colorScheme: 'light' })
    const toolbar = await openExamples(page, docsUrl)
    const html = page.locator('html')

    const theme = toolbar.getByRole('radiogroup', { name: 'Theme' })
    const current = theme.getByRole('radio', { checked: true })
    await current.focus()
    await expectFocusVisible(current)
    await page.keyboard.press('End')
    const mono = theme.getByRole('radio', { name: 'Mono', exact: true })
    await expectFocusVisible(mono)
    await expect(mono).toBeChecked()
    await expect(html).toHaveAttribute('data-ghost-theme', 'mono')
    await page.keyboard.press('ArrowRight')
    const first = theme.getByRole('radio', { name: 'Default', exact: true })
    await expect(first).toBeFocused()
    await expect(html).toHaveAttribute('data-ghost-theme', 'default')

    // Each group is a single Tab stop.
    await page.keyboard.press('Tab')
    const appearance = toolbar.getByRole('radiogroup', { name: 'Appearance' })
    const light = appearance.getByRole('radio', { name: 'Light', exact: true })
    await expectFocusVisible(light)
    await page.keyboard.press('ArrowRight')
    await expect(
      appearance.getByRole('radio', { name: 'Dark', exact: true }),
    ).toBeFocused()
    await expect(html).toHaveAttribute('data-ghost-mode', 'dark')

    await page.keyboard.press('Tab')
    const density = toolbar.getByRole('radiogroup', { name: 'Density' })
    await expectFocusVisible(
      density.getByRole('radio', { name: 'Theme', exact: true }),
    )
    await page.keyboard.press('ArrowDown')
    await expect(
      density.getByRole('radio', { name: 'Compact', exact: true }),
    ).toBeChecked()
    await expect(html).toHaveAttribute('data-ghost-density', 'compact')

    // X-ray is a toggle button between the radio groups and View source.
    await page.keyboard.press('Tab')
    const xray = toolbar.getByRole('button', { name: 'X-ray' })
    await expectFocusVisible(xray)
    await expect(xray).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Enter')
    await expect(xray).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Space')
    await expect(xray).toHaveAttribute('aria-pressed', 'false')

    await page.keyboard.press('Tab')
    const toggle = toolbar.getByRole('button', { name: 'View source' })
    await expectFocusVisible(toggle)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    const source = page.getByRole('region', { name: 'Source' })
    await expect(source).toBeHidden()
    await page.keyboard.press('Enter')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(source).toBeVisible()
    await expectNoAxeViolations(page, { include: '.ghost-example-page' })
    await page.keyboard.press('Space')
    await expect(source).toBeHidden()
  })

  for (const { width, placement } of [
    { width: 1280, placement: 'beside' },
    { width: 390, placement: 'below' },
  ] as const) {
    test(`opens the source ${placement} the app at ${String(width)}px with file tabs`, async ({
      page,
      docsUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      const toolbar = await openExamples(page, docsUrl)
      await toolbar.getByRole('button', { name: 'View source' }).click()
      const source = page.getByRole('region', { name: 'Source' })
      await expect(source).toBeVisible()

      const app = page.locator('.ghost-example-page__app')
      const appBox = await app.boundingBox()
      const sourceBox = await source.boundingBox()
      if (!appBox || !sourceBox) throw new Error('Expected layout boxes')
      if (placement === 'beside') {
        expect(sourceBox.x).toBeGreaterThanOrEqual(appBox.x + appBox.width)
        expect(Math.abs(sourceBox.y - appBox.y)).toBeLessThanOrEqual(1)
      } else {
        expect(sourceBox.y).toBeGreaterThanOrEqual(appBox.y + appBox.height)
        expect(Math.abs(sourceBox.x - appBox.x)).toBeLessThanOrEqual(1)
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width)

      const workspace = source.getByRole('radio', {
        name: 'BillingWorkspace.vue',
        exact: true,
      })
      await expect(workspace).toBeChecked()
      await workspace.focus()
      await page.keyboard.press('ArrowRight')
      const inspector = source.getByRole('radio', {
        name: 'InvoiceInspector.vue',
        exact: true,
      })
      await expect(inspector).toBeFocused()
      await expect(inspector).toBeChecked()
      await expect(source.getByText('GhostDrawerContent').first()).toBeVisible()
    })
  }
})
