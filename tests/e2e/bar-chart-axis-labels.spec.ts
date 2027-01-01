import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * The point labels of bar and combo charts are centered on their columns. The
 * plot gets narrower where a label at an end is wider than its column, so a frame
 * around the chart cuts none of them off. Line charts:
 * line-chart-axis-labels.spec.ts.
 */

async function open(
  page: Page,
  playgroundUrl: string,
  chart: string,
  width: number,
  dir: string,
): Promise<void> {
  await page.setViewportSize({ width, height: 800 })
  const url = new URL('/chart-recipe.html', playgroundUrl)
  url.search = new URLSearchParams({ chart, dir }).toString()
  await page.goto(url.href)
  await expect(page.locator('.my-chart > [data-part="plot"]')).toBeVisible()
}

/* Firefox draws the box of a text up to a pixel wider than the text itself. */
const TOLERANCE = -1

/** Distance from the chart's edges to the nearest tick label. Negative is outside. */
const inset = (page: Page) =>
  page.locator('.my-chart > [data-part="plot"]').evaluate((plot) => {
    const box = plot.getBoundingClientRect()
    return Math.min(
      ...Array.from(
        plot.querySelectorAll('[data-part="axis-point"] > [data-part="tick"]'),
        (label) => {
          const { left, right } = label.getBoundingClientRect()
          return Math.min(left - box.left, box.right - right)
        },
      ),
    )
  })

const ends = { weeks: 'Week 13', months: 'December 2027' } as const

test.describe('Bar and combo chart axis labels @component:GhostBarChart @component:GhostComboChart', () => {
  for (const kind of ['bar', 'combo']) {
    for (const labels of ['weeks', 'months'] as const) {
      for (const width of [375, 1280]) {
        for (const dir of ['ltr', 'rtl']) {
          test(`${labels} of a ${kind} chart stay inside at ${String(width)}px, ${dir} @cross-browser`, async ({
            page,
            playgroundUrl,
          }) => {
            await open(page, playgroundUrl, `${kind}-${labels}`, width, dir)
            await expect
              .poll(() => inset(page))
              .toBeGreaterThanOrEqual(TOLERANCE)
            // Thinned labels could end earlier and pass without testing anything.
            const last = page
              .locator('[data-part="axis-point"] > [data-part="tick"]')
              .last()
            await expect(last).toHaveText(ends[labels])

            // The box of the last bar, and a pointer on it, follow the bar.
            const series = page.locator('[data-part="row"]').first()
            const cell = series.locator('[data-part="cell"]').last()
            const box = await cell.boundingBox()
            const text = await last.boundingBox()
            if (!box || !text) throw new Error('Not rendered')
            const x = box.x + box.width / 2
            expect(Math.abs(x - text.x - text.width / 2)).toBeLessThan(1.5)
            const y = box.y + box.height * 0.75
            await page.mouse.move(x, y)
            await expect(page.locator('[data-part="readout"]')).toContainText(
              ends[labels],
            )
            await page.mouse.click(x, y)
            await expect(cell).toBeFocused()
            await page.keyboard.press(
              dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft',
            )
            await expect(
              series.locator('[data-part="cell"]').nth(-2),
            ).toBeFocused()
          })
        }
      }
    }

    test(`the plot of a ${kind} chart settles at every width`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, `${kind}-weeks`, 375, 'ltr')
      for (let width = 280; width <= 520; width += 12) {
        await page.setViewportSize({ width, height: 800 })
        const layouts = await page.evaluate(async () => {
          const frames = async () => {
            for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
          }
          await frames()
          const drawing = document.querySelector('[data-part="axis-point"]')
          let count = 0
          const observer = new MutationObserver(() => count++)
          if (drawing)
            observer.observe(drawing, {
              attributes: true,
              childList: true,
              subtree: true,
            })
          await frames()
          observer.disconnect()
          return count
        })
        expect(layouts, String(width)).toBe(0)
        expect(await inset(page), String(width)).toBeGreaterThanOrEqual(
          TOLERANCE,
        )
      }
    })
  }
})
