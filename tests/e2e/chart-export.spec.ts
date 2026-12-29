import { readFile } from 'node:fs/promises'

import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

import type {
  chartToPng as ChartToPng,
  chartToSvg as ChartToSvg,
} from '../../packages/vue/src/chart-export'

/*
 * Image export evidence
 * (docs/components/line-chart-spec.md#line-chart-additions-export): the file is
 * opened on its own and compared with the chart on the page. The fixture page
 * (apps/playground/chart-recipe.html) puts the two functions on `window`.
 */

declare global {
  interface Window {
    chartToPng: typeof ChartToPng
    chartToSvg: typeof ChartToSvg
  }
}

type Options = Parameters<typeof ChartToSvg>[1]

async function openChart(
  page: Page,
  playgroundUrl: string,
  search: string,
): Promise<Locator> {
  await page.goto(new URL(`/chart-recipe.html?${search}`, playgroundUrl).href)
  const root = page.locator('.my-chart')
  await expect(root.getByRole('grid')).toBeVisible()
  // Whole pixels, to compare pictures, and an app's own transition.
  await page.addStyleTag({
    content: `.my-chart {
      line-height: 20px;
      --ghost-combo-chart-plot-height: 320px;
      --ghost-scatter-chart-plot-height: 320px;
      & [data-dimmed] { transition: opacity 150ms; }
    }`,
  })
  await page.evaluate(() => document.fonts.ready)
  // Until then the drawing has the size for server rendering.
  await expect
    .poll(() =>
      root.locator('[data-part="plot"]').evaluate((plot) => {
        const drawing = plot.querySelector<SVGSVGElement>(
          '[data-part="drawing"]',
        )
        return (drawing?.viewBox.baseVal.width ?? 0) - plot.clientWidth
      }),
    )
    .toBeCloseTo(0, 0)
  return root
}

const toSvg = (root: Locator, options?: Options) =>
  root.evaluate((element, given) => window.chartToSvg(element, given), options)

/** The share of pixels that clearly differ between two screenshots. */
const difference = (page: Page, images: readonly Buffer[]) =>
  page.evaluate(
    async (sources) => {
      const [a, b] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image()
          image.src = `data:image/png;base64,${source}`
          await image.decode()
          const canvas = document.createElement('canvas')
          canvas.width = image.width
          canvas.height = image.height
          const context = canvas.getContext('2d')
          context?.drawImage(image, 0, 0)
          return context?.getImageData(0, 0, image.width, image.height)
        }),
      )
      if (!a || a.width !== b?.width || a.height !== b.height) return 1
      let changed = 0
      for (let i = 0; i < a.data.length; i += 4) {
        const far = [0, 1, 2].some(
          (channel) =>
            Math.abs((a.data[i + channel] ?? 0) - (b.data[i + channel] ?? 0)) >
            64,
        )
        if (far) changed += 1
      }
      return changed / (a.width * a.height)
    },
    images.map((image) => image.toString('base64')),
  )

test.describe('chart image export @component:GhostLineChart @component:GhostBarChart @component:GhostComboChart @component:GhostScatterChart', () => {
  for (const chart of ['line', 'bar', 'rows', 'combo', 'scatter']) {
    for (const mode of ['light', 'dark']) {
      test(`the SVG of a ${chart} chart looks like the chart and needs nothing from the page, ${mode}${chart === 'bar' ? ' @cross-browser' : ''}`, async ({
        page,
        context,
        playgroundUrl,
      }) => {
        const root = await openChart(
          page,
          playgroundUrl,
          `chart=${chart}&mode=${mode}`,
        )
        const svg = await toSvg(root, { title: 'Requests' })

        const [, ...rest] = svg.split('xmlns="http://www.w3.org/2000/svg"')
        const body = rest.join('')
        expect(rest).toHaveLength(1)
        expect(
          /var\(|currentcolor|canvas|https?:| class=| style=| data-|<style|<script|<foreignObject/i.exec(
            body,
          ),
        ).toBeNull()
        // Every pattern that a shape uses is in the file.
        for (const [, id = ''] of body.matchAll(/url\(#([^)]+)\)/g)) {
          expect(body).toContain(`id="${id}"`)
        }

        const plot = root.locator('[data-part="plot"]')
        // The ring of the opened value is not part of the drawing.
        await root.getByRole('grid').evaluate((grid) => {
          grid.style.opacity = '0'
        })
        await plot.scrollIntoViewIfNeeded()
        const box = await plot.boundingBox()
        if (!box) throw new Error('Nothing is drawn')
        const shown = await plot.screenshot()

        const alone = await context.newPage()
        await alone.setViewportSize({ width: 1280, height: 900 })
        await alone.route('**/alone.svg', (route) =>
          route.fulfill({ contentType: 'image/svg+xml', body: svg }),
        )
        await alone.goto(new URL('/alone.svg', playgroundUrl).href)
        const size = await alone.evaluate(() => ({
          width: Number(document.documentElement.getAttribute('width')),
          height: Number(document.documentElement.getAttribute('height')),
        }))
        expect(size.width).toBeCloseTo(box.width, 0)
        const exported = await alone.screenshot({
          clip: {
            x: 0,
            y: size.height - box.height,
            width: box.width,
            height: box.height,
          },
        })
        expect(await difference(page, [shown, exported])).toBeLessThan(0.001)
      })
    }
  }

  test('keeps the outline of the reference labels', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openChart(page, playgroundUrl, 'chart=crossed&mode=dark')
    const svg = await toSvg(root)
    for (const label of ['Usual', 'Limit', 'Release']) {
      const text = new RegExp(`<text[^>]*>${label}</text>`).exec(svg)?.[0]
      expect(text).toContain(' stroke="rgb(13, 18, 25)"')
      expect(text).toContain(' stroke-width="3px"')
      expect(text).toContain(' paint-order="stroke"')
    }
  })

  test('leaves out the guide, the readout and the dimming, and changes nothing on the page', async ({
    page,
    playgroundUrl,
  }) => {
    for (const chart of ['line', 'bar', 'combo', 'scatter']) {
      const root = await openChart(page, playgroundUrl, `chart=${chart}`)
      const atRest = await toSvg(root)

      await root.getByRole('gridcell').first().focus()
      await page.keyboard.press('ArrowRight')
      await expect(root.locator('[data-part="guide"]')).toHaveCount(1)
      expect(await toSvg(root)).toBe(atRest)

      await page.keyboard.press('Escape')
      await root.locator('button[data-part="legend-item"]').first().hover()
      const dimmed = root.locator('[data-part="drawing"] [data-dimmed]').first()
      await expect(dimmed).toHaveCSS('opacity', '0.25')
      const before = await root.innerHTML()
      // Read at once, so a transition back to full opacity would show.
      const [svg, after, opacity] = await root.evaluate((element) => {
        const text = window.chartToSvg(element)
        const mark = element.querySelector(
          '[data-part="drawing"] [data-dimmed]',
        )
        return [
          text,
          element.innerHTML,
          mark && getComputedStyle(mark).opacity,
        ] as const
      })
      expect(svg).toBe(atRest)
      expect(after).toBe(before)
      expect(opacity).toBe('0.25')
    }
  })

  test('draws the shown series only, wraps a long title and mirrors the legend', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 420, height: 900 })
    const root = await openChart(page, playgroundUrl, 'chart=line&dir=rtl')
    const all = await toSvg(root)
    expect(all).toContain('>Chat</text>')
    await root.getByRole('button', { name: 'Chat', exact: true }).click()
    await page.mouse.move(0, 0)
    const svg = await toSvg(root, {
      title: 'Requests by day in <b>every</b> channel & region of the company',
      background: 'rebeccapurple',
    })
    expect(svg).not.toContain('>Chat</text>')
    expect(svg).toContain('fill="rebeccapurple"')

    const drawn = await page.evaluate((source) => {
      const holder = document.createElement('div')
      holder.innerHTML = source
      document.body.append(holder)
      const texts = Array.from(
        holder.querySelectorAll<SVGTextElement>('svg > text'),
        (text) => {
          const box = text.getBBox()
          return {
            text: text.textContent,
            left: Math.round(box.x),
            right: Math.round(box.x + box.width),
            top: Math.round(box.y),
          }
        },
      )
      const width = holder.querySelector('svg')?.viewBox.baseVal.width ?? 0
      const bold = holder.querySelector('b') !== null
      const name = holder.querySelector('title')?.textContent
      holder.remove()
      return { texts, width, name, bold }
    }, svg)
    expect(drawn.name).toContain('<b>every</b> channel & region')
    expect(drawn.bold).toBe(false)
    const title = drawn.texts.filter(({ text }) => drawn.name?.includes(text))
    expect(title.length).toBeGreaterThan(1)
    expect(title.map(({ text }) => text).join(' ')).toBe(drawn.name)
    for (const line of drawn.texts) {
      // A letter can reach a pixel past its line's start or end.
      expect(line.left).toBeGreaterThanOrEqual(-1)
      expect(line.right).toBeLessThanOrEqual(Math.ceil(drawn.width) + 1)
    }
    // The first series is the rightmost one, and its row is under the title.
    const names = drawn.texts.slice(title.length)
    expect(names[0]?.text).toBe('Mail')
    expect(names[0]?.left).toBeGreaterThan(names[1]?.left ?? Infinity)
    expect(names[0]?.top).toBeGreaterThan(title.at(-1)?.top ?? Infinity)
  })

  test('the PNG has the size of the chart times the scale @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openChart(page, playgroundUrl, 'chart=bar&mode=dark')
    const result = await root.evaluate(async (element) => {
      const measure = async (scale?: number) => {
        const blob = await window.chartToPng(element, {
          legend: false,
          ...(scale && { scale }),
        })
        const bitmap = await createImageBitmap(blob)
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')
        context?.drawImage(bitmap, 0, 0)
        return {
          type: blob.type,
          width: bitmap.width,
          height: bitmap.height,
          corner: Array.from(context?.getImageData(1, 1, 1, 1).data ?? []),
        }
      }
      const plot = element
        .querySelector('[data-part="plot"]')
        ?.getBoundingClientRect()
      return {
        plot: { width: plot?.width ?? 0, height: plot?.height ?? 0 },
        page: getComputedStyle(document.body).backgroundColor,
        usual: await measure(),
        small: await measure(0.5),
        impossible: await window
          .chartToPng(element, { scale: 1000 })
          .then(() => 'an image', String),
      }
    })
    expect(result.usual).toMatchObject({
      type: 'image/png',
      width: Math.round(result.plot.width * 2),
      height: Math.round(result.plot.height * 2),
    })
    expect(result.small.width).toBe(Math.round(result.plot.width / 2))
    expect(`rgb(${result.usual.corner.slice(0, 3).join(', ')})`).toBe(
      result.page,
    )
    expect(result.impossible).toContain('Error')
  })

  test('the example saves an SVG, a PNG and the numbers', async ({
    page,
    playgroundUrl,
  }) => {
    const example = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/export',
    )
    const save = async (name: string) => {
      const waiting = page.waitForEvent('download')
      await page.getByRole('button', { name }).click()
      const download = await waiting
      return {
        name: download.suggestedFilename(),
        bytes: await readFile(await download.path()),
      }
    }
    const svg = await save('Save as SVG')
    expect(svg.name).toBe('tickets.svg')
    expect(svg.bytes.toString()).toContain(
      '<title>Support tickets by week</title>',
    )
    await expect(page.getByText('Saved tickets.svg.')).toBeVisible()
    const png = await save('Save as PNG')
    expect(png.bytes.subarray(1, 4).toString()).toBe('PNG')
    const csv = await save('Save numbers as CSV')
    expect(csv.bytes.toString()).toMatch(
      /^\uFEFFWeek,Opened,"Closed, all teams"\r\nWeek 1,34,28\r\n[\s\S]*Week 5,,\r\n/,
    )

    for (const name of ['Opened', 'Closed, all teams']) {
      await page.getByRole('button', { name, exact: true }).click()
    }
    await page.getByRole('button', { name: 'Save as PNG' }).click()
    await expect(page.getByText('There is no chart to save.')).toBeVisible()
    await expectNoAxeViolations(page)
    expect(example).toBeDefined()
  })
})
