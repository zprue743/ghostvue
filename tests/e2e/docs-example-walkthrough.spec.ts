import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/*
 * The "Try it with the keyboard" steps on each example page. The walkthrough
 * test presses every key in the order the steps list them and checks real
 * focus after each one, so the steps cannot drift from what the app does.
 * The guard tests pin the shortcut scope: the app's S and M never take keys
 * from text fields, docs controls, the docs search, or browser shortcuts.
 */

/*
 * The billing screen is built twice: from `@ghostvue/themes` recipes and from
 * `@ghostvue/vue` with its own stylesheet. Both builds must behave the same
 * for the keyboard, so every step and guard below runs against each page.
 */
const builds = [
  { name: 'themed', path: '/examples/billing' },
  { name: 'headless', path: '/examples/billing-headless' },
] as const

async function openExamples(
  page: Page,
  docsUrl: string,
  path: string,
): Promise<Locator> {
  await page.goto(`${docsUrl}${path}`)
  const table = page.getByRole('table', { name: 'Invoices', exact: true })
  await expect(table).toBeVisible()
  // Wait for hydration: the theme group reads the live theme on mount, after
  // the app has registered its shortcut listener.
  await expect(
    page
      .getByRole('group', { name: 'Example preview' })
      .getByRole('radiogroup', { name: 'Theme' })
      .getByRole('radio', { checked: true }),
  ).toHaveCount(1)
  return table
}

function walkthroughSteps(page: Page): Locator {
  return page
    .getByRole('region', { name: 'Try it with the keyboard' })
    .getByRole('listitem')
}

/** Records whether the next press of `key` reached the window unclaimed. */
async function watchDefault(page: Page, key: string): Promise<void> {
  await page.evaluate((watched) => {
    const record = window as Window & { lastPrevented?: boolean }
    delete record.lastPrevented
    window.addEventListener('keydown', function listener(event) {
      if (event.key.toLowerCase() !== watched) return
      record.lastPrevented = event.defaultPrevented
      window.removeEventListener('keydown', listener)
    })
  }, key)
}

function lastPrevented(page: Page): Promise<boolean | undefined> {
  return page.evaluate(
    () => (window as Window & { lastPrevented?: boolean }).lastPrevented,
  )
}

for (const build of builds) {
  test.describe(`example keyboard walkthrough, ${build.name} build`, () => {
    test('works exactly as the billing steps say, in order', async ({
      page,
      docsUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const table = await openExamples(page, docsUrl, build.path)
      const steps = walkthroughSteps(page)
      await expect(steps).toHaveCount(5)
      // Every step names its keys with GhostKbd keycaps.
      for (const step of await steps.all()) {
        await expect(step.locator('kbd').first()).toBeVisible()
      }
      await expect(steps.nth(0)).toHaveText(
        'Make sure the Single-key shortcuts switch in the app header is on (it turns S and M off, and remembers your choice). Then press S to focus Search invoices.',
      )
      await expectNoAxeViolations(page, {
        include: '.ghost-example-page__walkthrough',
      })

      // A reader who just arrived has nothing focused.
      await expect(page.locator('body')).toBeFocused()

      // 1. S focuses search.
      const search = page.getByRole('searchbox', { name: 'Search invoices' })
      await page.keyboard.press('s')
      await expect(search).toBeFocused()
      await expect(search).toHaveValue('')

      // 2. Type 1031, then Enter jumps to the matching invoice ID.
      await page.keyboard.type('1031')
      await expect(search).toHaveValue('1031')
      // The heading row plus INV-1031.
      await expect(table.getByRole('row')).toHaveCount(2)
      await page.keyboard.press('Enter')
      const invoice = table.getByRole('button', {
        name: 'INV-1031',
        exact: true,
      })
      await expect(invoice).toBeFocused()

      // 3. Enter opens the drawer; Escape closes it and focus returns.
      const drawer = page.getByRole('dialog', { name: 'Invoice INV-1031' })
      await page.keyboard.press('Enter')
      await expect(drawer).toBeVisible()
      await expect(
        drawer.getByRole('button', { name: 'Close', exact: true }),
      ).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
      await expect(invoice).toBeFocused()

      // 4. Shift+Tab reaches the row's checkbox; Space selects it.
      const checkbox = table.getByRole('checkbox', {
        name: 'Select row INV-1031',
      })
      await page.keyboard.press('Shift+Tab')
      await expect(checkbox).toBeFocused()
      await page.keyboard.press('Space')
      await expect(checkbox).toBeChecked()
      await expect(checkbox).toBeFocused()
      await expect(page.getByText('1 selected', { exact: true })).toBeVisible()

      // 5. M marks the selected invoice paid and focus stays on the row.
      const row = table.getByRole('row', { name: /INV-1031/ })
      await expect(row.getByText('Past due', { exact: true })).toBeVisible()
      await page.keyboard.press('m')
      await expect(row.getByText('Paid', { exact: true })).toBeVisible()
      await expect(
        page
          .getByRole('region', { name: 'Notifications' })
          .getByText('Invoice marked paid', { exact: true }),
      ).toBeVisible()
      await expect(checkbox).toBeFocused()
    })

    test('lists the shortcuts on the controls they operate', async ({
      page,
      docsUrl,
    }) => {
      const table = await openExamples(page, docsUrl, build.path)
      await expect(
        page.getByRole('searchbox', { name: 'Search invoices' }),
      ).toHaveAttribute('aria-keyshortcuts', 'S')
      await table.getByRole('checkbox', { name: 'Select row INV-1049' }).check()
      await expect(
        page.getByRole('button', { name: 'Mark paid' }),
      ).toHaveAttribute('aria-keyshortcuts', 'M')
    })

    test('shows PC key labels off Apple platforms', async ({
      page,
      docsUrl,
    }) => {
      await openExamples(page, docsUrl, build.path)
      const steps = walkthroughSteps(page)
      await expect(steps.nth(1).locator('kbd kbd')).toHaveText('Enter')
      await expect(steps.nth(3).locator('kbd kbd').first()).toHaveText('Shift')
    })

    test.describe('on Apple platforms', () => {
      test.use({
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      })

      test('shows Apple key symbols with their names', async ({
        page,
        docsUrl,
      }) => {
        await openExamples(page, docsUrl, build.path)
        const steps = walkthroughSteps(page)
        const enter = steps.nth(1).locator('kbd kbd')
        await expect(enter).toHaveText('⏎')
        await expect(enter.locator('abbr')).toHaveAttribute('title', 'Return')
        const shift = steps.nth(3).locator('kbd kbd').first()
        await expect(shift).toHaveText('⇧')
        await expect(shift.locator('abbr')).toHaveAttribute('title', 'Shift')
      })
    })

    test('keeps letters typed in text fields as text', async ({
      page,
      docsUrl,
    }) => {
      const table = await openExamples(page, docsUrl, build.path)
      await table.getByRole('checkbox', { name: 'Select row INV-1049' }).check()
      const search = page.getByRole('searchbox', { name: 'Search invoices' })
      await search.focus()
      await page.keyboard.type('sm')
      await expect(search).toHaveValue('sm')
      await expect(search).toBeFocused()
      // M did not mark the selected Draft invoice paid.
      await search.fill('')
      await expect(
        table
          .getByRole('row', { name: /INV-1049/ })
          .getByText('Draft', { exact: true }),
      ).toBeVisible()
    })

    test('leaves docs controls, docs search and browser shortcuts alone', async ({
      page,
      docsUrl,
    }) => {
      const table = await openExamples(page, docsUrl, build.path)
      const search = page.getByRole('searchbox', { name: 'Search invoices' })

      // A docs control outside the app keeps S.
      const viewSource = page.getByRole('button', { name: 'View source' })
      await viewSource.focus()
      await watchDefault(page, 's')
      await page.keyboard.press('s')
      expect(await lastPrevented(page)).toBe(false)
      await expect(viewSource).toBeFocused()

      // Ctrl+S inside the app stays with the browser.
      const checkbox = table.getByRole('checkbox', {
        name: 'Select row INV-1049',
      })
      await checkbox.focus()
      await watchDefault(page, 's')
      await page.keyboard.press('Control+s')
      expect(await lastPrevented(page)).toBe(false)
      await expect(checkbox).toBeFocused()
      await expect(search).not.toBeFocused()

      // M with nothing payable selected leaves the key unclaimed.
      await watchDefault(page, 'm')
      await page.keyboard.press('m')
      expect(await lastPrevented(page)).toBe(false)

      // The docs search shortcut still opens site search from inside the app.
      // (VitePress skips / in any input, checkboxes included, so start from a
      // button.)
      await table.getByRole('button', { name: 'INV-1049', exact: true }).focus()
      await page.keyboard.press('/')
      const siteSearch = page.locator('.VPLocalSearchBox')
      await expect(siteSearch).toBeVisible()
      await page.keyboard.press('s')
      await expect(siteSearch.getByRole('searchbox')).toHaveValue('s')
      await page.keyboard.press('Escape')
      await expect(siteSearch).toBeHidden()
    })

    test('turns S and M off with the Single-key shortcuts switch and remembers it', async ({
      page,
      docsUrl,
    }) => {
      const table = await openExamples(page, docsUrl, build.path)
      const search = page.getByRole('searchbox', { name: 'Search invoices' })
      const toggle = page.getByRole('switch', { name: 'Single-key shortcuts' })
      await expect(toggle).toBeChecked()
      await toggle.focus()
      await page.keyboard.press('Space')
      await expect(toggle).not.toBeChecked()
      await expect(toggle).toBeFocused()
      await expect(search).not.toHaveAttribute('aria-keyshortcuts', /.*/)

      // S does nothing, from inside the app or with nothing focused.
      await watchDefault(page, 's')
      await page.keyboard.press('s')
      expect(await lastPrevented(page)).toBe(false)
      await expect(toggle).toBeFocused()
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement)
          document.activeElement.blur()
      })
      await expect(page.locator('body')).toBeFocused()
      await page.keyboard.press('s')
      await expect(search).not.toBeFocused()
      await expect(page.locator('body')).toBeFocused()

      // M does nothing with a payable invoice selected.
      const checkbox = table.getByRole('checkbox', {
        name: 'Select row INV-1049',
      })
      await checkbox.focus()
      await page.keyboard.press('Space')
      await expect(checkbox).toBeChecked()
      await expect(
        page.getByRole('button', { name: 'Mark paid' }),
      ).not.toHaveAttribute('aria-keyshortcuts', /.*/)
      await watchDefault(page, 'm')
      await page.keyboard.press('m')
      expect(await lastPrevented(page)).toBe(false)
      const row = table.getByRole('row', { name: /INV-1049/ })
      await expect(row.getByText('Draft', { exact: true })).toBeVisible()
      await expect(checkbox).toBeFocused()

      // The choice survives a reload. Step 1 tells a returning reader to turn
      // the switch back on first; following it restores S, and the rest of the
      // walkthrough starts from search as written.
      await page.reload()
      await openExamples(page, docsUrl, build.path)
      await expect(toggle).not.toBeChecked()
      await expect(walkthroughSteps(page).nth(0)).toContainText(
        'Make sure the Single-key shortcuts switch in the app header is on',
      )
      await page.keyboard.press('s')
      await expect(search).not.toBeFocused()
      await toggle.focus()
      await page.keyboard.press('Space')
      await expect(toggle).toBeChecked()
      await page.keyboard.press('s')
      await expect(search).toBeFocused()
      await page.keyboard.type('1031')
      await page.keyboard.press('Enter')
      await expect(
        table.getByRole('button', { name: 'INV-1031', exact: true }),
      ).toBeFocused()
    })

    test('moves focus to search when M marks a filtered row out of view', async ({
      page,
      docsUrl,
    }) => {
      const table = await openExamples(page, docsUrl, build.path)
      await page
        .getByRole('group', { name: 'Invoice status' })
        .getByRole('button', { name: 'Past due', exact: true })
        .click()
      const checkbox = table.getByRole('checkbox', {
        name: 'Select row INV-1031',
      })
      await checkbox.focus()
      await page.keyboard.press('Space')
      await expect(checkbox).toBeChecked()
      await page.keyboard.press('m')
      await expect(checkbox).toHaveCount(0)
      await expect(
        page.getByRole('searchbox', { name: 'Search invoices' }),
      ).toBeFocused()
    })
  })
}
