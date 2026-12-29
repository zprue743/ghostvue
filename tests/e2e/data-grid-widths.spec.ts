import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Column widths and pins of the data grid (data grid spec "Column widths and
 * pins", evidence table) on apps/playground/data-grid-widths.html. The handle
 * itself is tested in ghost-data-table-widths.spec.ts.
 */

interface GridWidthsFixture {
  log: string[]
  widths: (widths: Record<string, number>) => Promise<void>
  pin: (id: string, side?: 'start' | 'end') => Promise<void>
  move: (id: string, index: number) => Promise<void>
  reset: () => Promise<void>
  disable: (value: boolean) => Promise<void>
}

declare global {
  interface Window {
    gridWidths: GridWidthsFixture
  }
}

async function open(page: Page, url: string, query = ''): Promise<void> {
  await page.goto(`${url}/data-grid-widths.html?${query}`)
  await expect(page.getByRole('grid', { name: 'Tasks' })).toBeVisible()
}

const header = (page: Page, name: string): Locator =>
  page.getByRole('columnheader', { name, exact: true })

const handleOf = (page: Page, label: string): Locator =>
  page.getByRole('separator', { name: `Width of ${label}` })

const pin = (page: Page, id: string, side?: 'start' | 'end'): Promise<void> =>
  page.evaluate(([column, edge]) => window.gridWidths.pin(column, edge), [
    id,
    side,
  ] as const)

const readLog = (page: Page): Promise<string[]> =>
  page.evaluate(() => window.gridWidths.log)

/** The drawn width of every column, by column id. */
const readWidths = (page: Page): Promise<Record<string, number>> =>
  page
    .locator('thead th')
    .evaluateAll((headers) =>
      Object.fromEntries(
        headers.map((element) => [
          element.getAttribute('data-column-id') ?? '',
          Math.round(element.getBoundingClientRect().width),
        ]),
      ),
    )

/**
 * What hides a part of the cell or header around the focused element: the
 * pinned cells of its row, the scroll container, or a sticky header.
 */
const hiddenBy = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const cell = document.activeElement?.closest('[data-column-id]')
    const grid = cell?.closest('table')
    const scroller = grid?.parentElement
    if (!cell || !grid || !scroller) return ['no active cell']
    const box = cell.getBoundingClientRect()
    const outer = scroller.getBoundingClientRect()
    const found: string[] = []
    const start = outer.left + scroller.clientLeft
    if (box.left < start - 1 || box.right > start + scroller.clientWidth + 1) {
      found.push('scroll container')
    }
    if (!cell.hasAttribute('data-pinned')) {
      for (const other of cell.parentElement?.children ?? []) {
        if (!other.hasAttribute('data-pinned')) continue
        const edge = other.getBoundingClientRect()
        const overlap =
          Math.min(box.right, edge.right) - Math.max(box.left, edge.left)
        if (overlap > 1) {
          found.push(other.getAttribute('data-column-id') ?? 'pinned')
        }
      }
    }
    const head = grid.querySelector('th')
    if (
      head &&
      cell.getAttribute('data-part') === 'cell' &&
      getComputedStyle(head).insetBlockStart === '0px' &&
      head.getBoundingClientRect().bottom > box.top + 1
    ) {
      found.push('header')
    }
    return found
  })

test.describe('Data grid widths and pins @component:GhostDataGrid', () => {
  test.use({ viewport: { width: 900, height: 700 } })

  for (const query of ['', 'rtl']) {
    test(`the handle is a header control that the keys reach${query && ` on ?${query}`} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      const before = await readWidths(page)
      const [wider, next] =
        query === 'rtl'
          ? ['ArrowLeft', 'ArrowLeft']
          : ['ArrowRight', 'ArrowRight']

      await page.getByRole('button', { name: 'Before grid' }).focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(
        page.getByRole('rowheader', { name: 'Task 1', exact: true }),
      ).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await page.keyboard.press(next)
      await expect(header(page, 'Owner')).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(handleOf(page, 'Owner')).toBeFocused()
      await page.keyboard.press(wider)
      await page.keyboard.press(wider)
      const owner = (before['owner'] ?? 0) + 32
      await expect
        .poll(async () => (await readWidths(page))['owner'])
        .toBeGreaterThanOrEqual(owner - 1)
      const after = await readWidths(page)
      for (const [id, width] of Object.entries(before)) {
        const wanted = id === 'owner' ? owner : width
        expect(Math.abs((after[id] ?? 0) - wanted), id).toBeLessThanOrEqual(1)
      }

      await page.keyboard.press('Escape')
      await expect(header(page, 'Owner')).toBeFocused()
      // One stop for the whole grid.
      await page.keyboard.press('Tab')
      await expect(
        page.getByRole('button', { name: 'After grid' }),
      ).toBeFocused()
    })
  }

  test('Escape during a drag puts the width back and stays on the handle @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const before = await readWidths(page)
    const handle = handleOf(page, 'Task')
    const box = await handle.boundingBox()
    if (!box) throw new Error('The handle is not drawn')
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + box.width / 2, y)
    await page.mouse.down()
    await page.mouse.move(box.x + 60, y)
    await page.mouse.move(box.x + 80, y)
    await expect
      .poll(async () => (await readWidths(page))['title'])
      .toBeGreaterThan((before['title'] ?? 0) + 40)

    await page.keyboard.press('Escape')
    await page.mouse.up()
    expect(await readWidths(page)).toEqual(before)
    expect((await readLog(page)).filter((entry) => entry !== 'widths')).toEqual(
      [],
    )
    await expect(handle).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(header(page, 'Task')).toBeFocused()
  })

  test('a disabled handle is no stop in its header', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await header(page, 'Owner').focus()
    await page.evaluate(() => window.gridWidths.disable(true))
    await expect(handleOf(page, 'Owner')).not.toHaveAttribute('tabindex', /.*/)
    await page.keyboard.press('Enter')
    await expect(header(page, 'Owner')).toBeFocused()
  })

  test('an open draft survives a resize, a pin and a move of its column @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const cell = page
      .getByRole('row', { name: 'Task 2 ' })
      .locator('[data-column-id=owner]')
    await cell.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.type('Linus')
    const editor = page.getByRole('textbox')
    await editor.evaluate((input: HTMLInputElement) => {
      input.setSelectionRange(2, 4)
    })

    const steps = [
      () => window.gridWidths.widths({ owner: 240 }),
      () => window.gridWidths.pin('owner', 'start'),
      () => window.gridWidths.pin('owner', 'end'),
      () => window.gridWidths.pin('owner'),
      () => window.gridWidths.move('owner', 3),
      () => window.gridWidths.reset(),
    ]
    for (const step of steps) {
      await page.evaluate(step)
      await expect(editor).toBeFocused()
      await expect(editor).toHaveValue('Linus')
      await expect(cell.getByRole('textbox')).toHaveCount(1)
      expect(
        await editor.evaluate((input: HTMLInputElement) => [
          input.selectionStart,
          input.selectionEnd,
        ]),
      ).toEqual([2, 4])
    }
    expect(await readLog(page)).toEqual([])

    await page.keyboard.press('Enter')
    await expect(cell).toHaveText('Linus')
    expect(await readLog(page)).toEqual(['edit 2 owner Linus'])
  })

  for (const query of ['', 'rtl', 'sticky', 'sticky&rtl', 'headless']) {
    test(`the active cell is never under a pinned one${query && ` on ?${query}`} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      await page.evaluate(() =>
        window.gridWidths.widths({
          title: 130,
          owner: 210,
          estimate: 170,
          notes: 230,
          actions: 190,
          total: 120,
        }),
      )
      await pin(page, 'title', 'start')
      await pin(page, 'total', 'end')
      await expect(page.locator('thead [data-pinned]')).toHaveCount(2)

      const right = query.includes('rtl') ? 'ArrowLeft' : 'ArrowRight'
      const left = query.includes('rtl') ? 'ArrowRight' : 'ArrowLeft'
      const pass = [
        ...Array.from({ length: 5 }, () => right),
        ...Array.from({ length: 5 }, () => left),
      ]
      const keys = [
        ...pass,
        // Rows, while the grid is scrolled to its middle.
        ...[right, right, right, 'ArrowDown', 'ArrowDown', 'PageDown'],
        ...['PageUp', 'ArrowUp', 'Control+End', 'Control+Home'],
        ...[right, right, 'End', left, 'Home', right],
        // The same in the header row.
        ...['Control+Home', 'ArrowUp', ...pass, 'End', left],
      ]
      await page.getByRole('rowheader', { name: 'Task 1', exact: true }).focus()
      for (const [index, key] of keys.entries()) {
        await page.keyboard.press(key)
        // WebKit scrolls to the focused element after the key returns.
        await expect
          .poll(() => hiddenBy(page), `${String(index)}: ${key}`)
          .toEqual([])
      }
    })
  }

  test('focus that comes back by Tab, or moves on in a cell, is not left under a pinned one @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await page.evaluate(() =>
      window.gridWidths.widths({ title: 200, actions: 220, total: 500 }),
    )
    await pin(page, 'title', 'start')
    const scrollBy = (distance: number) =>
      page
        .getByRole('region', { name: 'Tasks, scrollable' })
        .evaluate((element, by) => {
          element.scrollLeft += by
        }, distance)

    const cell = page
      .getByRole('row', { name: /^Task 1 / })
      .locator('[data-column-id=actions]')
    await cell.focus()
    await page.keyboard.press('Tab')
    // Cover a part of the cell, as a wheel would.
    const cover = async () => {
      const [cellBox, pinBox] = await Promise.all([
        cell.boundingBox(),
        header(page, 'Task').boundingBox(),
      ])
      const edge = (pinBox?.x ?? 0) + (pinBox?.width ?? 0)
      await scrollBy((cellBox?.x ?? 0) - edge + 40)
      const covered = await cell.boundingBox()
      expect(covered?.x).toBeCloseTo(edge - 40, 0)
    }
    await cover()
    await page.keyboard.press('Shift+Tab')
    await expect(cell).toBeFocused()
    await expect.poll(() => hiddenBy(page)).toEqual([])

    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('button', { name: 'Copy Task 1', exact: true }),
    ).toBeFocused()
    await cover()
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('button', { name: 'Archive Task 1', exact: true }),
    ).toBeFocused()
    await expect.poll(() => hiddenBy(page)).toEqual([])
  })

  test('the recipe draws a line where cells go under the pinned ones', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const ids = Object.keys(await readWidths(page))
    const [first = '', second = ''] = ids
    const last = ids.at(-1) ?? ''
    // Narrow enough that the pins stay on.
    await page.evaluate(
      (widths) => window.gridWidths.widths(widths),
      Object.fromEntries([first, second, last].map((id) => [id, 60])),
    )
    await pin(page, first, 'start')
    await pin(page, second, 'start')
    await pin(page, last, 'end')
    await expect(page.locator('thead [data-pinned]')).toHaveCount(3)

    const lines = await page
      .locator('tbody tr')
      .first()
      .locator('[data-pinned]')
      .evaluateAll((cells) =>
        cells.map((cell) => {
          const style = getComputedStyle(cell)
          return [style.borderInlineStartWidth, style.borderInlineEndWidth]
        }),
      )
    expect(lines).toEqual([
      ['0px', '0px'],
      ['0px', '1px'],
      ['1px', '0px'],
    ])
  })

  test('at 320 px every cell can be reached and read @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await page.evaluate(() => window.gridWidths.widths({ title: 140 }))
    await pin(page, 'title', 'start')
    await pin(page, 'total', 'end')
    const pinned = page.locator('thead [data-pinned]')
    await expect(pinned).toHaveCount(2)

    await page.setViewportSize({ width: 320, height: 700 })
    await expect(pinned).toHaveCount(0)
    await page.getByRole('rowheader', { name: 'Task 1', exact: true }).focus()
    for (let index = 0; index < 5; index += 1) {
      await expect.poll(() => hiddenBy(page)).toEqual([])
      await page.keyboard.press('ArrowRight')
    }
    await expect.poll(() => hiddenBy(page)).toEqual([])

    await page.setViewportSize({ width: 900, height: 700 })
    await expect(pinned).toHaveCount(2)
  })

  for (const query of ['', 'headless']) {
    test(`has no axe violations with widths and pins${query && ` on ?${query}`}`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      await pin(page, 'title', 'start')
      await pin(page, 'total', 'end')
      await handleOf(page, 'Owner').focus()
      await expectNoAxeViolations(page)
    })
  }
})
