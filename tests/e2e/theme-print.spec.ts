import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { expect, test, type Locator, type Page } from '@playwright/test'

/*
 * Theme print defaults (docs/themes/default.md#print). Under `@media print`:
 * - a theme host with no data-ghost-mode prints the light palette even when
 *   the system prefers dark, including nested theme hosts that inherit it;
 * - an explicit data-ghost-mode is the opt-out and keeps its palette;
 * - the toast viewport and open overlays are hidden;
 * - shadow tokens flatten, so elevation paints no shadow.
 *
 * The fixture loads the shipped source sheets in default.css order (tokens,
 * one extra palette for nested hosts, base, recipes) around static part
 * markup, so the assertions cover the theme CSS rather than component logic.
 */

const themesSrc = resolve(process.cwd(), 'packages/themes/src')
const sheets = [
  'generated/tokens.css',
  'generated/calm.css',
  'recipes.css',
  'base.css',
  'ghost-toast.css',
  'ghost-dialog.css',
  // Popover before breadcrumb: the opt-in order where the breadcrumb menu's
  // display: flex would otherwise override the popover's print hide.
  'ghost-popover.css',
  'ghost-breadcrumb.css',
]

const fixture = `<!doctype html>
<html class="ghost-theme">
  <body>
    <main>
      <div data-testid="card" data-elevation="3">Invoice</div>
      <div data-testid="nested-calm" data-ghost-theme="calm">Nested host</div>
      <section data-testid="explicit-dark" data-ghost-mode="dark">
        <div data-testid="dark-card" data-elevation="3">Dark card</div>
        <div data-testid="dark-nested-calm" data-ghost-theme="calm">
          Nested host under an explicit mode
        </div>
      </section>
    </main>
    <section
      class="ghost-toast-viewport"
      data-testid="toast-viewport"
      role="region"
      aria-label="Notifications"
    >
      <div class="ghost-toast" role="status">Saved</div>
    </section>
    <div class="ghost-dialog-overlay" data-testid="dialog-overlay" data-state="open"></div>
    <div
      class="ghost-dialog-content"
      data-testid="dialog-content"
      data-state="open"
      role="dialog"
      aria-label="Edit invoice"
    >
      Dialog
    </div>
    <div
      class="ghost-popover-content ghost-breadcrumb-ellipsis-content"
      data-testid="breadcrumb-menu"
      data-state="open"
    >
      <a class="ghost-breadcrumb-link" href="#">Projects</a>
    </div>
  </body>
</html>`

async function loadFixture(page: Page) {
  await page.setContent(fixture)
  for (const sheet of sheets) {
    // Inline <style> cannot resolve base.css's relative @import; recipes.css
    // is loaded explicitly in its place.
    const css = (await readFile(resolve(themesSrc, sheet), 'utf8')).replace(
      /^@import [^;]+;$/gm,
      '',
    )
    await page.addStyleTag({ content: css })
  }
}

function surfaceBg(locator: Locator) {
  return locator.evaluate((element) =>
    getComputedStyle(element).getPropertyValue('--ghost-surface-bg').trim(),
  )
}

/** True when every layer of a computed box-shadow paints nothing. */
function paintsNoShadow(boxShadow: string) {
  if (boxShadow === 'none') return true
  return boxShadow
    .split(/,(?![^(]*\))/)
    .every((layer) => layer.trim().startsWith('rgba(0, 0, 0, 0)'))
}

async function boxShadow(locator: Locator) {
  return locator.evaluate((element) => getComputedStyle(element).boxShadow)
}

test.describe('theme print defaults', () => {
  test('unset mode prints light while an explicit data-ghost-mode stays dark', async ({
    page,
  }) => {
    await loadFixture(page)
    const html = page.locator('html')
    const nestedCalm = page.getByTestId('nested-calm')
    const explicitDark = page.getByTestId('explicit-dark')
    const darkNestedCalm = page.getByTestId('dark-nested-calm')

    // Reference palettes on screen, read from the same elements.
    await page.emulateMedia({ media: 'screen', colorScheme: 'light' })
    const lightPage = await html.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    )
    const lightCalm = await surfaceBg(nestedCalm)
    await page.emulateMedia({ media: 'screen', colorScheme: 'dark' })
    const darkPage = await html.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    )
    const darkCalm = await surfaceBg(nestedCalm)
    const explicitDarkBg = await surfaceBg(explicitDark)
    expect(darkPage).not.toBe(lightPage)
    expect(darkCalm).not.toBe(lightCalm)
    expect(paintsNoShadow(await boxShadow(page.getByTestId('card')))).toBe(
      false,
    )
    await expect(page.getByTestId('toast-viewport')).toBeVisible()
    await expect(page.getByTestId('breadcrumb-menu')).toBeVisible()

    await page.emulateMedia({ media: 'print', colorScheme: 'dark' })

    await expect(html).toHaveCSS('background-color', lightPage)
    await expect(html).toHaveCSS('color-scheme', 'light')
    expect(await surfaceBg(nestedCalm)).toBe(lightCalm)

    // The documented opt-out: explicit modes, and nested hosts under them,
    // keep their palette in print.
    await expect(explicitDark).toHaveCSS('color-scheme', 'dark')
    expect(await surfaceBg(explicitDark)).toBe(explicitDarkBg)
    expect(await surfaceBg(darkNestedCalm)).toBe(darkCalm)

    await expect(page.getByTestId('toast-viewport')).toBeHidden()
    await expect(page.getByTestId('dialog-overlay')).toBeHidden()
    await expect(page.getByTestId('dialog-content')).toBeHidden()
    await expect(page.getByTestId('breadcrumb-menu')).toBeHidden()
    expect(paintsNoShadow(await boxShadow(page.getByTestId('card')))).toBe(true)
    expect(paintsNoShadow(await boxShadow(page.getByTestId('dark-card')))).toBe(
      true,
    )
  })

  test('explicit data-ghost-mode="dark" on the root prints dark', async ({
    page,
  }) => {
    await loadFixture(page)
    const html = page.locator('html')
    await html.evaluate((element) => {
      element.setAttribute('data-ghost-mode', 'dark')
    })

    await page.emulateMedia({ media: 'screen', colorScheme: 'light' })
    const darkPage = await html.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    )

    await page.emulateMedia({ media: 'print', colorScheme: 'light' })
    await expect(html).toHaveCSS('background-color', darkPage)
    await expect(html).toHaveCSS('color-scheme', 'dark')

    // Hiding and shadow removal do not depend on the mode.
    await expect(page.getByTestId('toast-viewport')).toBeHidden()
    await expect(page.getByTestId('dialog-content')).toBeHidden()
    expect(paintsNoShadow(await boxShadow(page.getByTestId('card')))).toBe(true)
  })
})
