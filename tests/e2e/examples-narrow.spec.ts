import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectFocus, waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/**
 * Examples whose content is wider than a 320px screen unless the example
 * itself wraps, stacks, or scrolls in a named region. A reader who copies one
 * should not get a page that pans sideways (WCAG 1.4.10 Reflow).
 */
const narrowExamples = [
  'data-table/expand-indicator',
  'data-table/full-invoices',
  'data-table/server-invoices-router',
  'input-group/address',
  'input-group/headless',
  'password-input/headless',
  'scheduler/resize-events',
  'scroll-spy/composable',
  'sparkline/table',
  'stepper/booking-wizard',
  'stepper/custom-indicator',
  'table/team-directory',
] as const satisfies readonly GhostExampleId[]

test.describe('Examples on a 320px screen', () => {
  test.use({ viewport: { width: 320, height: 800 } })

  for (const id of narrowExamples) {
    test(`${id} fits without sideways scrolling`, async ({
      page,
      playgroundUrl,
    }) => {
      for (const dir of ['ltr', 'rtl'] as const) {
        const preview = await waitForExamplePreview(page, playgroundUrl, id)
        // The canvas pads and scrolls by itself, which hides the overflow a
        // copied example would cause, so measure the canvas, not the page.
        const stage = preview.getByTestId('ghost-example-stage')
        await expect(stage.locator(':scope > *').first()).toBeVisible()
        await page.evaluate((value) => {
          document.documentElement.dir = value
        }, dir)

        await expect
          .poll(() => stage.evaluate((el) => el.scrollWidth - el.clientWidth))
          .toBe(0)
      }
    })
  }

  test('the team directory still scrolls to its last column', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'table/team-directory',
    )
    const region = preview.getByRole('region', { name: 'Team members' })
    const lastAction = preview.getByRole('button', {
      name: 'Actions for Edsger Dijkstra',
    })

    await expect(lastAction).not.toBeInViewport()
    await region.evaluate((el) => {
      el.scrollLeft = el.scrollWidth
    })
    await expect(lastAction).toBeInViewport()
  })

  /* A fixed layout squeezes columns; the region has to scroll instead. */
  for (const id of [
    'data-table/virtual-audit-log',
    'data-table/virtual-ledger',
    'data-table/virtual-preset-invoices',
    'data-table/virtual-server-page',
  ] as const) {
    test(`${id} cuts none of its headers`, async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      const headers = preview.locator('thead th')
      await expect(headers.first()).toBeVisible()
      const cut = await headers.evaluateAll((cells) =>
        cells
          .filter((cell) => cell.scrollWidth > cell.clientWidth)
          .map((cell) => cell.textContent.trim()),
      )
      expect(cut).toEqual([])
    })
  }

  /*
   * Visually hidden text is absolutely positioned. Unless the scroll region is
   * positioned, the text is laid out against the page and stretches it. The
   * team directory above covers a hidden header; this covers virtual rows,
   * which sit up to 400,000px down their region.
   */
  test('hidden text in virtual rows does not stretch the page @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/virtual-ledger',
    )
    const viewport = preview.locator('[data-part="viewport"]')
    const rows = viewport.locator('tbody tr')
    await expect(rows.first()).toBeVisible()
    // What a column with a GhostVisuallyHidden label renders in every row.
    await rows.evaluateAll((elements) => {
      for (const row of elements) {
        const label = document.createElement('span')
        label.textContent = 'Actions'
        label.style.cssText =
          'position:absolute;inline-size:1px;block-size:1px;overflow:hidden;white-space:nowrap'
        row.lastElementChild?.append(label)
      }
    })
    const screens = await page.evaluate(
      () =>
        document.documentElement.scrollHeight /
        document.documentElement.clientHeight,
    )
    expect(screens).toBeLessThan(10)
  })
})

/**
 * Forms and cards that have to get narrower with their container instead of
 * keeping the width of their widest field or button.
 */
const largeTextExamples = [
  'card/stats',
  'config-provider/nested-region',
  'config-provider/shared-locale',
  'data-table/column-chooser',
  'data-table/header-filter-choices',
  'date-picker/basic',
  'date-picker/controlled',
  'date-picker/form',
  'date-picker/full-width',
  'date-picker/range',
  'date-picker/validation',
  'empty-state/search-results',
  'field/billing-address-headless',
  'field/short-form',
  'fieldset/headless',
  'form/formkit',
  'form/vee-validate',
  'input-group/address',
  'input-group/headless',
  'input-group/unit',
  'input/character-count',
  'line-chart/zoom',
  'line-chart/value-links',
  'line-chart/page-table',
  'password-input/headless',
  'password-input/new-password',
  'password-input/sign-in',
  'query-builder/themed-saved-filters',
  'radio-group/scoped-styles',
  'select/optional-choice',
  'slider/input-level-meter',
  'slider/price-filter',
  'slider/value-bubble',
  'sparkline/tiles',
  'tool-call/headless',
  'tool-call/statuses',
  'tree-select/category-field',
  'tree/roadmap-milestones',
] as const satisfies readonly GhostExampleId[]

const PHONE_MARGIN = `
  .examples-host { padding-inline: 0 !important; }
  .examples-host__preview {
    border-inline-width: 0 !important;
    padding: 16px !important;
  }
  .examples-host__stage { margin: 0 !important; padding: 0 !important; }
`

/** WCAG 1.4.4 Resize Text: a phone at twice the browser's text size. */
test.describe('Examples at double text size on a phone', () => {
  test.use({
    viewport: { width: 375, height: 740 },
    // A touch screen has the larger buttons.
    hasTouch: true,
    contextOptions: { reducedMotion: 'reduce' },
  })

  async function enlargeText(page: Page) {
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
  }

  async function boxOf(target: Locator) {
    const box = await target.boundingBox()
    if (!box) throw new Error('The element is not rendered.')
    return { ...box, right: box.x + box.width, bottom: box.y + box.height }
  }

  for (const id of largeTextExamples) {
    test(`${id} fits without sideways scrolling`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      const stage = preview.getByTestId('ghost-example-stage')
      await expect(stage.locator(':scope > *').first()).toBeVisible()
      await enlargeText(page)
      // The gallery's own padding grows with the text; give it a phone's margin.
      await page.addStyleTag({ content: PHONE_MARGIN })

      await expect
        .poll(() => stage.evaluate((el) => el.scrollWidth - el.clientWidth))
        .toBe(0)
    })
  }

  for (const id of [
    'date-picker/controlled',
    'date-picker/form',
    'date-picker/full-width',
    'date-picker/validation',
  ] as const) {
    test(`${id} keeps its calendar buttons in view`, async ({
      page,
      playgroundUrl,
    }) => {
      for (const dir of ['ltr', 'rtl'] as const) {
        const preview = await waitForExamplePreview(page, playgroundUrl, id)
        await enlargeText(page)
        await page.evaluate((value) => {
          document.documentElement.dir = value
        }, dir)
        // With the gallery's own padding too: a card with less room than a date.
        for (const margin of ['gallery', 'phone']) {
          if (margin === 'phone')
            await page.addStyleTag({ content: PHONE_MARGIN })
          const stage = await boxOf(preview.getByTestId('ghost-example-stage'))
          const fields = preview.locator('.ghost-input-group')
          const triggers = preview.locator('.ghost-date-picker-trigger')
          expect(await triggers.count()).toBeGreaterThan(0)
          for (const part of [
            ...(await fields.all()),
            ...(await triggers.all()),
          ]) {
            const box = await boxOf(part)
            expect(box.x, `${dir} ${margin}`).toBeGreaterThan(stage.x - 1)
            expect(box.right, `${dir} ${margin}`).toBeLessThan(stage.right + 1)
          }
        }
      }
    })
  }

  for (const id of ['date-picker/range', 'date-picker/full-width'] as const) {
    test(`${id} wraps before it cuts a date off`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      await enlargeText(page)
      await page.addStyleTag({ content: PHONE_MARGIN })
      const inputs = preview.locator('input[type="text"]')
      const start = inputs.nth(-2)
      const end = inputs.nth(-1)
      for (const input of [start, end]) {
        await expect(input).toHaveValue(/^\d{4}-\d\d-\d\d$/)
        expect(
          await input.evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThanOrEqual(0)
      }
      expect((await boxOf(end)).y).toBeGreaterThan((await boxOf(start)).bottom)
    })
  }

  test('a submenu with no room beside its menu stays on the screen', async ({
    page,
    playgroundUrl,
  }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'dropdown-menu/nested-export',
      )
      await enlargeText(page)
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      const trigger = preview.getByRole('button', { name: 'Report actions' })
      await trigger.focus()
      await page.keyboard.press('Enter')
      const parent = page.getByRole('menuitem', { name: 'Export' })
      await parent.focus()
      await page.keyboard.press('Enter')
      const first = page.getByRole('menuitemcheckbox', {
        name: 'Include notes',
      })
      await expectFocus(first)

      const submenu = await boxOf(page.getByRole('menu', { name: 'Export' }))
      expect(submenu.x, dir).toBeGreaterThanOrEqual(0)
      expect(submenu.right, dir).toBeLessThanOrEqual(375)

      // It covers its parent item, which has to come back with its focus.
      await page.keyboard.press(dir === 'ltr' ? 'ArrowLeft' : 'ArrowRight')
      await expectFocus(parent)
    }
  })

  test('a filter with counted choices fits the screen', async ({
    page,
    playgroundUrl,
  }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'data-table/header-filter-choices',
      )
      await enlargeText(page)
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      await preview.getByRole('button', { name: 'Filter Status' }).click()
      const dialog = page.getByRole('dialog', { name: 'Filter Status' })
      await expect(dialog).toBeVisible()
      await expect
        .poll(async () => (await boxOf(dialog)).x, dir)
        .toBeGreaterThan(-1)
      await expect
        .poll(async () => (await boxOf(dialog)).right, dir)
        .toBeLessThan(376)
      // Nothing is cut off inside either.
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
        dir,
      ).toBeLessThanOrEqual(0)
    }
  })

  test('a date filter fits the screen', async ({ page, playgroundUrl }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/header-date-range',
    )
    await enlargeText(page)
    await preview.getByRole('button', { name: 'Filter Issued' }).click()
    const dialog = page.getByRole('dialog', { name: 'Filter Issued' })
    await expect(dialog).toBeVisible()
    await expect.poll(async () => (await boxOf(dialog)).x).toBeGreaterThan(-1)
    await expect.poll(async () => (await boxOf(dialog)).right).toBeLessThan(376)
  })

  test('a toast moves its action below the text when both do not fit', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'toast/themed',
    )
    await enlargeText(page)
    await preview.getByRole('button', { name: 'Sync files' }).click()
    const toast = page.locator('.ghost-toast')
    await expect(toast).toBeVisible()
    const box = await boxOf(toast)
    const title = await boxOf(toast.locator('[data-part="title"]'))
    expect(title.width).toBeGreaterThan(box.width / 3)
    for (const part of ['action', 'close']) {
      const button = await boxOf(toast.locator(`[data-part="${part}"]`))
      expect(button.right, part).toBeLessThanOrEqual(box.right)
    }
  })

  test('the reviewer list keeps names, status and button apart', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'hover-card/touch',
    )
    await enlargeText(page)
    const row = preview.locator('.reviewers__row').first()
    const link = row.locator('.reviewers__link')
    expect(
      await link.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(0)
    const name = await boxOf(link)
    const status = await boxOf(row.locator('.reviewers__status'))
    expect(name.right <= status.x || name.bottom <= status.y).toBe(true)
  })

  test('the activity feed cuts no words', async ({ page, playgroundUrl }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'scroll-area/activity-feed',
    )
    await enlargeText(page)
    await page.addStyleTag({ content: PHONE_MARGIN })
    const list = preview.locator('.activity-feed__list')
    await expect(list).toBeVisible()
    expect(
      await list.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(0)
  })

  test('the move dialog of a board scrolls to its last button', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'board/move-to',
    )
    await enlargeText(page)
    await preview
      .getByRole('button', { name: /^move /i })
      .first()
      .click()
    const dialog = page.getByRole('dialog')
    const surface = await boxOf(dialog)
    expect(surface.y).toBeGreaterThanOrEqual(0)
    expect(surface.bottom).toBeLessThanOrEqual(740)
    const cancel = dialog.getByRole('button', { name: 'Cancel' })
    await cancel.scrollIntoViewIfNeeded()
    await expect(cancel).toBeInViewport({ ratio: 1 })
  })

  test('the date picker keeps its month buttons beside the close button', async ({
    page,
    playgroundUrl,
  }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'date-picker/themed',
      )
      await enlargeText(page)
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      await preview.getByRole('button', { name: /trip dates/i }).click()
      const dialog = page.getByRole('dialog')
      const previous = await boxOf(
        dialog.getByRole('button', { name: 'Previous month' }),
      )
      const next = await boxOf(
        dialog.getByRole('button', { name: 'Next month' }),
      )
      const close = await boxOf(
        dialog.getByRole('button', { name: 'Close date picker' }),
      )
      expect(next.y).toBe(previous.y)
      if (dir === 'ltr') expect(next.right).toBeLessThan(close.x)
      else expect(next.x).toBeGreaterThan(close.right)
    }
  })

  test('the theme leaves the header of a headless date picker alone', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'date-picker/basic',
    )
    await preview.getByRole('button', { name: /choose date/i }).click()
    const dialog = page.getByRole('dialog')
    for (const name of ['Previous month', 'Next month']) {
      await expect(dialog.getByRole('button', { name })).toHaveCSS(
        'margin-inline',
        '0px',
      )
    }
  })

  test('the command palette ends on the screen and keeps its words whole', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'command-palette/themed',
    )
    await enlargeText(page)
    await preview.getByRole('button', { name: /search commands/i }).click()
    const dialog = page.getByRole('dialog')
    const surface = await boxOf(dialog)
    expect(surface.bottom).toBeLessThan(740)
    // The last hint is below the list, so the list gave up the room.
    const lastHint = await boxOf(dialog.getByText('to close'))
    expect(lastHint.bottom).toBeLessThan(surface.bottom)

    const option = dialog.getByRole('option', { name: /search documents/i })
    const lines = await option
      .getByText('Search documents')
      .evaluate((label) => {
        const range = document.createRange()
        range.selectNodeContents(label)
        return new Set([...range.getClientRects()].map((rect) => rect.top)).size
      })
    expect(lines).toBeLessThanOrEqual(2)
  })

  test('the hover card example fits its card', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'hover-card/themed',
    )
    await enlargeText(page)
    await preview.getByRole('button', { name: '@ghostvue/themes' }).hover()
    const card = page.locator('.package-preview')
    await expect(card).toBeVisible()
    expect(
      await card.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(0)
  })
})
