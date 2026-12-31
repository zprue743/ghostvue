import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * The x tick labels of a line chart are centered on their points. The points
 * leave room for half a label at both ends of the axis, so a frame around the
 * chart cuts none of them off.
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
        plot.querySelectorAll('[data-part="axis-x"] > [data-part="tick"]'),
        (label) => {
          const { left, right } = label.getBoundingClientRect()
          return Math.min(left - box.left, box.right - right)
        },
      ),
    )
  })

test.describe('Line chart axis labels @component:GhostLineChart', () => {
  for (const chart of ['weeks', 'months']) {
    for (const width of [375, 1280]) {
      for (const dir of ['ltr', 'rtl']) {
        test(`${chart} stay inside at ${String(width)}px, ${dir} @cross-browser`, async ({
          page,
          playgroundUrl,
        }) => {
          await open(page, playgroundUrl, chart, width, dir)
          await expect.poll(() => inset(page)).toBeGreaterThanOrEqual(TOLERANCE)

          // Thinned labels could end earlier and pass without testing anything.
          await expect(
            page.locator('[data-part="axis-x"] > [data-part="tick"]').last(),
          ).toHaveText(chart === 'weeks' ? 'Week 13' : 'December 2027')

          // The box of the last value, and a pointer on it, follow its marker.
          const cell = page.locator('[data-part="cell"]').last()
          const marker = page.locator('[data-part="marker"]').last()
          const box = await cell.boundingBox()
          const mark = await marker.boundingBox()
          if (!box || !mark) throw new Error('Not rendered')
          const x = mark.x + mark.width / 2
          const y = mark.y + mark.height / 2
          expect(box.x + box.width / 2).toBeCloseTo(x, 0)
          await page.mouse.move(x, y)
          const last = chart === 'weeks' ? 'Week 13' : 'December 2027'
          const readout = page.locator('[data-part="readout"]')
          await expect(readout).toContainText(last)
          await page.mouse.click(x, y)
          await expect(cell).toBeFocused()
          await page.keyboard.press(dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft')
          await expect(page.locator('[data-part="cell"]').nth(-2)).toBeFocused()
        })
      }
    }
  }

  test('new data in a hidden chart fits when the chart shows again', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'months', 375, 'ltr')
    await expect.poll(() => inset(page)).toBeGreaterThanOrEqual(TOLERANCE)
    const hide = (hidden: boolean) =>
      page.locator('#app').evaluate((app, value) => {
        app.style.display = value ? 'none' : ''
      }, hidden)
    await hide(true)
    await page.evaluate(() => {
      window.location.hash = '3'
    })
    await expect(
      page.locator('[data-part="axis-y"] > [data-part="tick"]').last(),
    ).toHaveText('15')
    await hide(false)
    await expect.poll(() => inset(page)).toBeGreaterThanOrEqual(TOLERANCE)
  })

  test('the plot settles at every width', async ({ page, playgroundUrl }) => {
    await open(page, playgroundUrl, 'weeks', 375, 'ltr')
    for (let width = 280; width <= 520; width += 12) {
      await page.setViewportSize({ width, height: 800 })
      const layouts = await page.evaluate(async () => {
        const frames = async () => {
          for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
        }
        await frames()
        const drawing = document.querySelector('[data-part="axis-x"]')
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
      expect(await inset(page), String(width)).toBeGreaterThanOrEqual(TOLERANCE)
    }
  })
})
