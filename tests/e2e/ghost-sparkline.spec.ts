import type { Locator, Page } from '@playwright/test'

import { axeScan } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostSparkline browser evidence (docs/components/sparkline-spec.md, "Test
 * plan"). The fixture page (apps/playground/sparkline.html) draws in black on
 * white, so the tests can read what is painted: an SVG box says nothing about a
 * stroke that does not scale with its drawing.
 */

async function openFixture(
  page: Page,
  playgroundUrl: string,
  size?: { width: number; height: number },
  dir: 'ltr' | 'rtl' = 'ltr',
): Promise<(name: string) => Locator> {
  await page.goto(new URL(`/sparkline.html?dir=${dir}`, playgroundUrl).href)
  if (size) {
    await page.addStyleTag({
      content: `[data-part='drawing'] { inline-size: ${String(size.width)}px; block-size: ${String(size.height)}px; }`,
    })
  }
  const image = (name: string) => page.getByRole('img', { name })
  await expect(image('Lone')).toBeVisible()
  return image
}

interface Ink {
  left: number
  top: number
  width: number
  height: number
  /** Width and height of the picture. */
  total: [number, number]
}

/** The box of everything painted at least half black, in CSS pixels. */
async function inkOf(target: Locator): Promise<Ink> {
  const picture = await target.screenshot({ scale: 'css' })
  return target.evaluate(async (_element, source) => {
    const image = new Image()
    image.src = `data:image/png;base64,${source}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No 2D canvas context')
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    let [left, top, right, bottom] = [image.width, image.height, -1, -1]
    for (let y = 0; y < image.height; y += 1) {
      for (let x = 0; x < image.width; x += 1) {
        if ((data[(y * image.width + x) * 4] ?? 255) > 127) continue
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
    return {
      left,
      top,
      width: right - left + 1,
      height: bottom - top + 1,
      total: [image.width, image.height],
    }
  }, picture.toString('base64'))
}

test.describe('GhostSparkline', () => {
  test('is not a Tab stop', async ({ page, playgroundUrl }) => {
    const image = await openFixture(page, playgroundUrl)
    await expect(image('Flat')).toHaveAccessibleName(
      'Flat: from 5 to 5, lowest 5, highest 5.',
    )
    await page.getByRole('button', { name: 'Before' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByRole('button', { name: 'Before' })).toBeFocused()
  })

  for (const width of [48, 480]) {
    test(`paints a lone value as a round dot and keeps the line thin at ${String(width)}px @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const image = await openFixture(page, playgroundUrl, {
        width,
        height: 48,
      })
      const dot = await inkOf(image('Lone'))
      // Four pixels in both directions, whatever the drawing is stretched to.
      expect(Math.abs(dot.width - 4)).toBeLessThanOrEqual(1)
      expect(Math.abs(dot.height - 4)).toBeLessThanOrEqual(1)
      // In the middle of three positions.
      expect(
        Math.abs(dot.left + dot.width / 2 - dot.total[0] / 2),
      ).toBeLessThanOrEqual(1)

      const line = await inkOf(image('Flat'))
      expect(Math.abs(line.height - 2)).toBeLessThanOrEqual(1)
      expect(Math.abs(line.width - width)).toBeLessThanOrEqual(3)
    })
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`starts at the ${dir === 'ltr' ? 'left' : 'right'} on a ${dir} page`, async ({
      page,
      playgroundUrl,
    }) => {
      const image = await openFixture(page, playgroundUrl, undefined, dir)
      // The rise from 0 to 9 is at the end: only that side has a high point.
      const high = image('Rising').locator('path')
      await expect(high).toHaveAttribute(
        'd',
        dir === 'ltr' ? /L 96 0$/ : /L 0 0$/,
      )
    })
  }

  test('follows the text color in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await waitForExamplePreview(page, playgroundUrl, 'sparkline/tiles')
    const root = page.locator('[data-ghost-sparkline]').first()
    const colors = await root.evaluate((element) => {
      const probe = document.createElement('span')
      probe.style.color = 'CanvasText'
      element.after(probe)
      const path = element.querySelector('path')
      if (!path) throw new Error('No line is drawn')
      return [getComputedStyle(path).stroke, getComputedStyle(probe).color]
    })
    expect(colors[0]).toBe(colors[1])
  })

  for (const id of ['sparkline/tiles', 'sparkline/table'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      test(`${id} passes axe in ${mode}`, async ({ page, playgroundUrl }) => {
        await axeScan(page, playgroundUrl, id, { mode })
      })
    }
  }
})
