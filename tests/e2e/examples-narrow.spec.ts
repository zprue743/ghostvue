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
