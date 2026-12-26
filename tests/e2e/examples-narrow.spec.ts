import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/**
 * Examples whose content is wider than a 320px screen unless the example
 * itself wraps, stacks, or scrolls in a named region. A reader who copies one
 * should not get a page that pans sideways (WCAG 1.4.10 Reflow).
 */
const narrowExamples = [
  'data-table/expand-indicator',
  'scroll-spy/composable',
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
