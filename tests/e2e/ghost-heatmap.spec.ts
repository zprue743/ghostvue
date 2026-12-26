import type { Locator, Page } from '@playwright/test'

import { axeScan } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostHeatmap browser evidence (docs/components/heatmap-spec.md, "Test plan"):
 * names, keys in both directions, a focused cell clear of the row names, the
 * pointer, touch, large text and forced colors.
 */

const part = (scope: Page | Locator, name: string) =>
  scope.locator(`[data-part='${name}']`)

const cell = (page: Page, name: string) =>
  page.getByRole('gridcell', { name: new RegExp(`^${name}:`) })

async function centerOf(target: Locator) {
  await target.scrollIntoViewIfNeeded()
  const box = await target.boundingBox()
  if (!box) throw new Error('Nothing is drawn')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** What covers the focused cell: an element at its corners and its center. */
const coveredBy = (page: Page) =>
  page.locator(':focus').evaluate((target) => {
    const box = target.getBoundingClientRect()
    return [
      [box.left + 2, box.top + 2],
      [box.right - 2, box.bottom - 2],
      [box.left + box.width / 2, box.top + box.height / 2],
    ].flatMap(([x = 0, y = 0]) => {
      const hit = document.elementFromPoint(x, y)
      return hit && target.contains(hit)
        ? []
        : [hit?.getAttribute('data-part') ?? hit?.tagName ?? 'off screen']
    })
  })

test.describe('GhostHeatmap @component:GhostHeatmap', () => {
  test('navigation keys: Tab, arrows, Home, End, Ctrl+Home and Ctrl+End @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'heatmap/own-levels')
    const press = async (key: string, name: string) => {
      await page.keyboard.press(key)
      await expect(cell(page, name)).toBeFocused()
    }
    await cell(page, 'Checkout, Mon').focus()
    await press('ArrowRight', 'Checkout, Tue')
    await press('ArrowDown', 'Search, Tue')
    await press('ArrowDown', 'Profile, Tue')
    // Over the value that nobody measured.
    await press('End', 'Profile, Fri')
    await press('ArrowLeft', 'Profile, Thu')
    await press('ArrowLeft', 'Profile, Wed')
    await press('ArrowUp', 'Search, Wed')
    await press('Home', 'Search, Mon')
    await press('ArrowLeft', 'Search, Mon')
    await press('Control+End', 'Reports, Fri')
    await press('ArrowDown', 'Reports, Fri')
    await press('Control+Home', 'Checkout, Mon')
    await press('ArrowRight', 'Checkout, Tue')
    // One Tab stop: the next one is the checkbox after the heatmap.
    const after = page.getByRole('checkbox', { name: 'Show the numbers' })
    await after.focus()
    await press('Shift+Tab', 'Checkout, Tue')
  })

  test('every cell says its row, its column and its number, also with the numbers off @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'heatmap/own-levels')
    const grid = page.getByRole('grid', {
      name: 'Response time by service and day',
    })
    const check = async () => {
      await expect(grid.getByRole('gridcell', { name: /./ })).toHaveCount(20)
      for (const name of [
        'Checkout, Wed: 1,240 ms',
        'Profile, Thu: No data',
        'Reports, Fri: 1,000 ms',
      ])
        await expect(
          grid.getByRole('gridcell', { name, exact: true }),
        ).toHaveCount(1)
      await expect(grid.getByRole('columnheader')).toHaveCount(6)
      await expect(grid.getByRole('rowheader')).toHaveCount(4)
    }
    await check()
    await expect(part(grid, 'value')).toHaveCount(20)
    await page.getByRole('checkbox', { name: 'Show the numbers' }).uncheck()
    await expect(part(grid, 'value')).toHaveCount(0)
    await check()
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`a focused cell is clear of the row names on a phone in ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      await waitForExamplePreview(
        page,
        playgroundUrl,
        'heatmap/weekdays-by-hours',
      )
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      const start = cell(page, 'Wednesday, 00:00')
      await start.focus()
      const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
      const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
      for (let hour = 1; hour < 24; hour++) {
        await page.keyboard.press(forward)
        expect(await coveredBy(page)).toEqual([])
      }
      await expect(cell(page, 'Wednesday, 23:00')).toBeFocused()
      for (let hour = 22; hour >= 0; hour--) {
        await page.keyboard.press(back)
        expect(await coveredBy(page)).toEqual([])
      }
      await expect(start).toBeFocused()
      // The names stay in view, and only the region has scrolled.
      await page.keyboard.press('End')
      await expect(
        page.getByRole('rowheader', { name: 'Wednesday' }),
      ).toBeInViewport({ ratio: 0.9 })
      expect(
        await page.evaluate(() => [
          window.scrollX,
          document.documentElement.scrollWidth,
        ]),
      ).toEqual([0, 375])
    })
  }

  test('Enter and a click open a value, and closing the dialog returns focus', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'heatmap/own-levels')
    const target = cell(page, 'Checkout, Wed')
    const dialog = page.getByRole('dialog', { name: 'Checkout on Wed' })
    await target.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toContainText('1240 ms. The Payments team')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(target).toBeFocused()

    const other = cell(page, 'Reports, Fri')
    const { x, y } = await centerOf(other)
    await page.mouse.click(x, y)
    await expect(
      page.getByRole('dialog', { name: 'Reports on Fri' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(other).toBeFocused()

    // Nothing to open: the status says so, and focus stays.
    const missing = cell(page, 'Profile, Thu')
    await missing.focus()
    await page.keyboard.press('Enter')
    await expect(part(page, 'status')).toHaveText(
      'No data for Profile, Thu. There is nothing to open.',
    )
    await expect(missing).toBeFocused()
  })

  test('touch: with the numbers off, a first tap shows the number and a second one opens it', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'heatmap/own-levels')
    await page.getByRole('checkbox', { name: 'Show the numbers' }).uncheck()
    const target = cell(page, 'Reports, Tue')
    const at = await centerOf(target)
    const cdp = await page.context().newCDPSession(page)
    const tap = async () => {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ ...at, id: 1 }],
      })
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      })
    }
    await tap()
    await expect(target).toBeFocused()
    await expect(part(page, 'readout')).toHaveText('Reports, Tue: 905 ms')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await tap()
    await expect(
      page.getByRole('dialog', { name: 'Reports on Tue' }),
    ).toBeVisible()
  })

  test('hover: the line above the grid follows the cell, the band keeps it, Escape hides it', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'heatmap/year-of-days')
    const readout = part(page, 'readout')
    const lower = await centerOf(cell(page, 'Sunday, January 28, 2024'))
    await page.mouse.move(lower.x, lower.y)
    await expect(readout).toHaveText('Sunday, January 28, 2024: 0')
    // From the first row up over the header.
    const first = await centerOf(cell(page, 'Monday, January 22, 2024'))
    await page.mouse.move(first.x, first.y, { steps: 6 })
    await expect(readout).toContainText('Monday, January 22, 2024')
    const band = await part(page, 'readout-band').boundingBox()
    if (!band) throw new Error('No band')
    await page.mouse.move(first.x, band.y + band.height / 2, { steps: 12 })
    await expect(readout).toContainText('Monday, January 22, 2024')
    await page.keyboard.press('Escape')
    await expect(readout).toHaveCount(0)
    await page.mouse.move(lower.x, lower.y)
    await expect(readout).toHaveCount(1)
    await page.mouse.move(lower.x, band.y - 30)
    await expect(readout).toHaveCount(0)

    // Focus holds its cell while the pointer passes others on the way up.
    await cell(page, 'Sunday, January 28, 2024').focus()
    await expect(readout).toContainText('January 28')
    await page.keyboard.press('Escape')
    await expect(readout).toHaveCount(0)
  })

  test('a cell has the shade that the legend shows for its number', async ({
    page,
    playgroundUrl,
  }) => {
    for (const [id, levels] of [
      ['weekdays-by-hours', 4],
      ['year-of-days', 5],
      ['own-levels', 4],
    ] as const) {
      await waitForExamplePreview(page, playgroundUrl, `heatmap/${id}`)
      const shades = await part(page, 'root').evaluate((root) =>
        [...root.querySelectorAll('[data-part=legend-item]')].map((item) => {
          const level = item.getAttribute('data-level') ?? ''
          const sample = item.querySelector('[data-part=legend-sample]')
          const cells = root.querySelectorAll(
            `[data-part=cell][data-level='${level}']`,
          )
          return {
            sample: sample && getComputedStyle(sample).backgroundColor,
            cells: [
              ...new Set(
                [...cells].map((entry) =>
                  getComputedStyle(entry).getPropertyValue('background-color'),
                ),
              ),
            ],
          }
        }),
      )
      expect(new Set(shades.map(({ sample }) => sample)).size).toBe(levels)
      for (const { sample, cells } of shades) expect(cells).toEqual([sample])
    }
  })

  test('a range in the legend reads from its lower end in RTL @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'heatmap/weekdays-by-hours',
    )
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    const range = part(page, 'legend-item').filter({ hasText: / to / }).first()
    await expect(range).toBeVisible()
    // The words as they stand on the screen, from left to right.
    const shown = await range.evaluate((element) => {
      const words: { readonly text: string; readonly left: number }[] = []
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const node = walker.currentNode
        for (const match of (node.textContent ?? '').matchAll(/\S+/g)) {
          const place = document.createRange()
          place.setStart(node, match.index)
          place.setEnd(node, match.index + match[0].length)
          words.push({
            text: match[0],
            left: place.getBoundingClientRect().left,
          })
        }
      }
      return words
        .sort((a, b) => a.left - b.left)
        .map(({ text }) => text)
        .join(' ')
    })
    expect(shown).toBe((await range.innerText()).trim())
  })

  test('small cells are at least 24 pixels in both directions', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'heatmap/year-of-days')
    const least = await part(page, 'cell').evaluateAll((cells) => {
      const boxes = cells.map((entry) => entry.getBoundingClientRect())
      return [
        boxes.length,
        Math.min(...boxes.map(({ width }) => width)),
        Math.min(...boxes.map(({ height }) => height)),
      ]
    })
    expect(least[0]).toBe(371)
    expect(least[1]).toBeGreaterThanOrEqual(24)
    expect(least[2]).toBeGreaterThanOrEqual(24)
  })

  for (const id of ['weekdays-by-hours', 'year-of-days'] as const) {
    test(`${id} fits a phone with text at 200%`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 375, height: 900 })
      await waitForExamplePreview(page, playgroundUrl, `heatmap/${id}`)
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%'
      })
      await part(page, 'cell').first().focus()
      await page.keyboard.press('End')
      expect(await coveredBy(page)).toEqual([])
      const ends = await part(page, 'root').evaluate((root) => ({
        page: document.documentElement.scrollWidth,
        readout:
          root.querySelector("[data-part='readout']")?.getBoundingClientRect()
            .right ?? 0,
      }))
      expect(ends.page).toBeLessThanOrEqual(375)
      expect(ends.readout).toBeLessThanOrEqual(375)
    })
  }

  test('forced colors: numbers, borders and a focus outline remain', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'heatmap/weekdays-by-hours',
    )
    await cell(page, 'Monday, 00:00').focus()
    await page.keyboard.press('ArrowRight')
    const focused = cell(page, 'Monday, 01:00')
    await expect(focused).toBeFocused()
    await expect(focused).toHaveCSS('outline-style', 'solid')
    await expect(cell(page, 'Monday, 10:00')).toHaveCSS(
      'border-top-style',
      'solid',
    )
    await expect(cell(page, 'Tuesday, 02:00')).toHaveCSS(
      'border-top-style',
      'dashed',
    )
    await expect(cell(page, 'Monday, 10:00')).toHaveText('288')
  })

  for (const id of [
    'weekdays-by-hours',
    'year-of-days',
    'own-levels',
  ] as const) {
    for (const mode of ['light', 'dark'] as const) {
      test(`${id} passes axe in ${mode}`, async ({ page, playgroundUrl }) => {
        await axeScan(page, playgroundUrl, `heatmap/${id}`, { mode })
      })
    }
  }
})
