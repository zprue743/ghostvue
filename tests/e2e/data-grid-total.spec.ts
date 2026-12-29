import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The total row of a data grid
 * (docs/components/data-grid-spec.md#grid-total-row-amendment). The fixture page
 * is apps/playground/data-grid-total.html.
 */

interface GridTotalFixture {
  /** How often the estimates were added up since the last call. */
  takeCalls: () => number
  setTasks: (numbers: readonly number[]) => void
  hideColumn: (id: string) => void
  removeTotal: () => void
  setWidth: (width: number) => void
  setError: (rowId: string) => void
  focusCell: (rowId: string, columnId: string) => boolean | undefined
  scrollToRow: (rowId: string, align: 'nearest' | 'end') => boolean | undefined
  requests: () => number
  rejections: () => string[]
  range: () => string[] | undefined
  text: () => string
  paste: (text: string) => boolean
}

declare global {
  interface Window {
    gridTotal: GridTotalFixture
  }
}

test.use({ viewport: { width: 1100, height: 700 } })

async function open(page: Page, url: string, query = ''): Promise<void> {
  await page.goto(`${url}/data-grid-total.html?${query}`)
  await expect(page.locator('[role=grid]')).toBeVisible()
}

const total = (page: Page, column: string): Locator =>
  page.locator(`tfoot [data-column-id=${column}]`)

const cell = (page: Page, row: number, column: string): Locator =>
  page
    .locator('tbody tr')
    .filter({ has: page.getByText(`Task ${String(row)}`, { exact: true }) })
    .locator(`[data-column-id=${column}]`)

const focusCell = (page: Page, row: number, column: string) =>
  page.evaluate(([row, column]) => window.gridTotal.focusCell(row, column), [
    String(row),
    column,
  ] as const)

/** Waits for the frames that an update of the grid may need. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 0
        const next = (): void => {
          frames += 1
          if (frames > 4) resolve()
          else requestAnimationFrame(next)
        }
        next()
      }),
  )
}

/** Where focus is: `7 owner`, `total owner`, `head owner`, or a tag name. */
function readFocus(page: Page): Promise<string> {
  return page.evaluate(() => {
    const focused = document.activeElement?.closest<HTMLElement>('td, th')
    const row = focused?.parentElement
    if (!focused || !row) return document.activeElement?.tagName ?? ''
    const section = row.parentElement?.tagName
    const name =
      section === 'TFOOT'
        ? 'total'
        : section === 'THEAD'
          ? 'head'
          : (row.querySelector('th')?.textContent.replace(/\D/g, '') ?? '')
    return `${name} ${focused.dataset['columnId'] ?? ''}`
  })
}

interface View {
  top: number
  /** Numbers of the tasks that are fully between the header and the total. */
  rows: number[]
  /** Whether focus is in a body cell that is fully between the two. */
  showsFocus: boolean
}

function readView(page: Page): Promise<View> {
  return page.locator('.scroller').evaluate((element) => {
    const edge = (part: string) =>
      element.querySelector(`[data-part=${part}]`)?.getBoundingClientRect()
    const top = edge('columnheader')?.bottom ?? 0
    const bottom = edge('footer-cell')?.top ?? 0
    // Engines snap the scroll position to whole pixels.
    const isShown = (box: DOMRect | undefined) =>
      !!box && box.top >= top - 1 && box.bottom <= bottom + 1
    return {
      top: element.scrollTop,
      rows: [...element.querySelectorAll('tbody tr:not([data-virtual-spacer])')]
        .filter((row) => isShown(row.getBoundingClientRect()))
        .map((row) =>
          Number(row.querySelector('th')?.textContent.replace(/\D/g, '')),
        ),
      showsFocus: isShown(
        document.activeElement
          ?.closest('tbody tr > *')
          ?.getBoundingClientRect(),
      ),
    }
  })
}

async function scrollTo(page: Page, top: number): Promise<void> {
  await page.locator('.scroller').evaluate((element, top) => {
    element.scrollTop = top
  }, top)
  await settle(page)
}

async function centerOf(target: Locator): Promise<[number, number]> {
  const box = await target.boundingBox()
  if (!box) throw new Error('The cell has no box')
  return [box.x + box.width / 2, box.y + box.height / 2]
}

const sticky = ['sticky&pins', 'window&pins']

test.describe('Data grid total row @component:GhostDataGrid', () => {
  for (const query of ['', ...sticky, 'sticky&pins&rtl', 'window&pins&rtl']) {
    test(`every key ends on the cell it names${query && ` on ?${query}`} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      const [before, after] = query.includes('rtl')
        ? ['ArrowRight', 'ArrowLeft']
        : ['ArrowLeft', 'ArrowRight']
      await page.getByRole('button', { name: 'Before grid' }).focus()
      for (const [key, target] of [
        ['Tab', '1 task'],
        ['Control+End', '40 spent'],
        ['ArrowDown', 'total spent'],
        ['ArrowDown', 'total spent'],
        ['PageDown', 'total spent'],
        [after, 'total spent'],
        [before, 'total done'],
        ['Enter', 'total done'],
        ['F2', 'total done'],
        [before, 'total estimate'],
        ['Enter', 'total estimate'],
        ['Delete', 'total estimate'],
        ['x', 'total estimate'],
        [before, 'total owner'],
        ['ArrowUp', '40 owner'],
        ['PageDown', '40 owner'],
        ['ArrowDown', 'total owner'],
        ['Home', 'total task'],
        [before, 'total task'],
        ['End', 'total spent'],
        ['Tab', 'BUTTON'],
        ['Shift+Tab', 'total spent'],
        ['Control+End', '40 spent'],
        ['ArrowDown', 'total spent'],
        ['Control+Home', '1 task'],
      ] as const) {
        await page.keyboard.press(key)
        expect(await readFocus(page), key).toBe(target)
        await expect(page.locator('[role=grid] [tabindex="0"]')).toHaveCount(1)
      }
      await expect(page.locator('[data-part=editor]')).toHaveCount(0)
    })
  }

  for (const query of [...sticky, 'sticky&headers', 'window&headers']) {
    test(`pages skip no row under a total that sticks on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      await focusCell(page, 1, 'owner')
      for (const [key, end] of [
        ['PageDown', 40],
        ['PageUp', 1],
      ] as const) {
        let row = end === 40 ? 1 : 40
        for (let presses = 0; row !== end; presses += 1) {
          expect(presses).toBeLessThan(20)
          const { rows } = await readView(page)
          await page.keyboard.press(key)
          await settle(page)
          const next = Number.parseInt(await readFocus(page), 10)
          expect(Math.abs(next - row)).toBeGreaterThan(0)
          expect(Math.abs(next - row)).toBeLessThanOrEqual(rows.length)
          expect((await readView(page)).showsFocus, `row ${String(next)}`).toBe(
            true,
          )
          row = next
        }
      }
      // From the total, a page counts from the total itself.
      await page.keyboard.press('Control+End')
      await page.keyboard.press('ArrowDown')
      const { rows } = await readView(page)
      await page.keyboard.press('PageUp')
      const row = Number.parseInt(await readFocus(page), 10)
      expect(row).toBeLessThan(40)
      expect(row).toBeGreaterThanOrEqual(41 - rows.length)
    })

    test(`moving to and along a total that sticks keeps the rows in place on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      for (const top of [0, 333, 700]) {
        await scrollTo(page, top)
        await total(page, 'task').click()
        for (const key of ['End', 'ArrowLeft', 'ArrowLeft', 'Home']) {
          await page.keyboard.press(key)
          await settle(page)
          const focused = page.locator('tfoot :focus')
          await expect(focused).toBeInViewport({ ratio: 0.95 })
          expect((await readView(page)).top, key).toBeCloseTo(top, -0.5)
        }
      }
      // From the last row, with one press each way.
      await page.keyboard.press('ArrowUp')
      await settle(page)
      expect(await readFocus(page)).toBe('40 task')
      expect((await readView(page)).rows).toContain(40)
      const { top } = await readView(page)
      await page.keyboard.press('ArrowDown')
      await settle(page)
      expect((await readView(page)).top).toBeCloseTo(top, -0.5)
    })

    test(`cells, editors and controls come to rest above the total on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      for (const row of [7, 8, 9, 20, 15, 40]) {
        await focusCell(page, row, 'estimate')
        await settle(page)
        expect((await readView(page)).showsFocus, `row ${String(row)}`).toBe(
          true,
        )
      }
      await page.keyboard.press('Control+Home')
      for (let presses = 0; presses < 12; presses += 1) {
        await page.keyboard.press('ArrowDown')
      }
      await settle(page)
      expect((await readView(page)).showsFocus).toBe(true)

      // Scrolled so far that the total covers the active cell.
      for (const [column, field, key] of [
        ['estimate', '[data-part=editor]', 'Enter'],
        ['estimate', '[data-part=editor]', 'F2'],
        ['done', 'input[type=checkbox]', 'Enter'],
        ['done', 'input[type=checkbox]', 'F2'],
      ] as const) {
        await focusCell(page, 20, column)
        await settle(page)
        const below = await cell(page, 20, column).boundingBox()
        const totalBox = await total(page, column).boundingBox()
        if (!below || !totalBox) throw new Error('The cells have no box')
        const { top } = await readView(page)
        await scrollTo(page, top + below.y - totalBox.y + 10)
        expect((await readView(page)).showsFocus).toBe(false)
        await page.keyboard.press(key)
        await settle(page)
        const focused = cell(page, 20, column).locator(field)
        await expect(focused).toBeFocused()
        const box = await focused.boundingBox()
        expect(
          (box?.y ?? 0) + (box?.height ?? 0),
          `${key} in ${column}`,
        ).toBeLessThanOrEqual(totalBox.y + 1)
        await page.keyboard.press('Escape')
      }
    })
  }

  test('scrollToRow ends above the total @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'window')
    for (const [row, align] of [
      ['30', 'nearest'],
      ['12', 'end'],
    ] as const) {
      await page.evaluate(
        ([row, align]) => window.gridTotal.scrollToRow(row, align),
        [row, align] as const,
      )
      await settle(page)
      expect((await readView(page)).rows.at(-1)).toBe(Number(row))
    }
  })

  test('the total follows accepted edits only @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const sum = total(page, 'estimate')
    await expect(sum).toHaveText('180 days')
    await focusCell(page, 1, 'estimate')
    await page.keyboard.press('Enter')
    await page.keyboard.type('many')
    await expect(sum).toHaveText('180 days')
    await page.keyboard.press('Enter')
    await expect(cell(page, 1, 'estimate')).toContainText('whole number')
    await expect(sum).toHaveText('180 days')
    await page.keyboard.press('Enter')
    await page.keyboard.type('21')
    await page.keyboard.press('Enter')
    await expect(sum).toHaveText('200 days')
    // Nothing speaks it: the grid cannot tell whether it matters.
    await expect(page.locator('[data-part=status]')).not.toContainText('200')
  })

  test('nothing but new data adds up the rows again', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'window&count=10000')
    const takeCalls = () => page.evaluate(() => window.gridTotal.takeCalls())
    expect(await takeCalls()).toBe(1)
    await focusCell(page, 1, 'owner')
    for (const key of ['ArrowDown', 'PageDown', 'Control+End', 'ArrowDown']) {
      await page.keyboard.press(key)
    }
    await page.keyboard.press('ArrowUp')
    await focusCell(page, 5000, 'owner')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Linus')
    await page.keyboard.press('Escape')
    await scrollTo(page, 90_000)
    await page.evaluate(() => {
      window.gridTotal.setWidth(200)
      window.gridTotal.setError('5000')
    })
    await settle(page)
    expect(await takeCalls()).toBe(0)
    await focusCell(page, 5000, 'owner')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Linus')
    await page.keyboard.press('Enter')
    await settle(page)
    expect(await takeCalls()).toBe(1)
  })

  for (const query of ['', 'window']) {
    test(`focus stays on a total while the data changes${query && ` on ?${query}`} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      await focusCell(page, 4, 'owner')
      await total(page, 'estimate').click()
      const after = async (change: (grid: GridTotalFixture) => void) => {
        await page.evaluate(`(${change.toString()})(window.gridTotal)`)
        await settle(page)
        return readFocus(page)
      }
      expect(
        await after((grid) => {
          grid.setTasks([5, 4, 3, 2, 1])
        }),
      ).toBe('total estimate')
      await expect(total(page, 'estimate')).toHaveText('15 days')
      expect(
        await after((grid) => {
          grid.setTasks([5, 4, 6])
        }),
      ).toBe('total estimate')
      // Along the row, and not to the remembered cell.
      expect(
        await after((grid) => {
          grid.hideColumn('estimate')
        }),
      ).toBe('total done')
      expect(
        await after((grid) => {
          grid.removeTotal()
        }),
      ).toBe('4 owner')
      await expect(page.locator('tfoot')).toHaveCount(0)
      await page.keyboard.press('Control+End')
      await page.keyboard.press('ArrowDown')
      expect(await readFocus(page)).toBe('6 spent')

      await open(page, playgroundUrl, query)
      await total(page, 'estimate').click()
      expect(
        await after((grid) => {
          grid.setTasks([])
        }),
      ).toBe('TABLE')
      await expect(page.locator('tfoot')).toHaveCount(0)

      // Without focus in the grid, only the Tab stop moves.
      await open(page, playgroundUrl, query)
      await total(page, 'estimate').click()
      await page.getByRole('button', { name: 'After grid' }).focus()
      expect(
        await after((grid) => {
          grid.removeTotal()
        }),
      ).toBe('BUTTON')
      await expect(page.locator('[role=grid] [tabindex="0"]')).toHaveCount(1)
    })
  }

  for (const query of ['sticky', 'window&count=1000']) {
    test(`a cell that takes over from a total comes into view on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      await focusCell(page, 30, 'owner')
      await settle(page)
      await scrollTo(page, 0)
      await total(page, 'estimate').click()
      await page.evaluate(() => {
        window.gridTotal.removeTotal()
      })
      await settle(page)
      expect(await readFocus(page)).toBe('30 owner')
      await expect(page.locator('tbody :focus')).toBeInViewport({ ratio: 0.95 })
    })
  }

  test('a removed row that was under the total does not scroll the rows @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'window')
    await focusCell(page, 20, 'owner')
    await settle(page)
    const row = await cell(page, 20, 'owner').boundingBox()
    const totalBox = await total(page, 'owner').boundingBox()
    if (!row || !totalBox) throw new Error('The cells have no box')
    const { top } = await readView(page)
    // The row starts just below the upper edge of the total.
    await scrollTo(page, top + row.y - totalBox.y - 3)
    const before = await readView(page)
    expect(before.rows).toContain(18)
    expect(before.rows).not.toContain(20)
    await page.evaluate(() => {
      window.gridTotal.setTasks(
        Array.from({ length: 40 }, (_, index) => index + 1).filter(
          (number) => number !== 20,
        ),
      )
    })
    await settle(page)
    expect(await readFocus(page)).toBe('21 owner')
    expect((await readView(page)).top).toBe(before.top)
  })

  test('a click on a total drops an open draft @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await focusCell(page, 40, 'estimate')
    await page.keyboard.press('Enter')
    await page.keyboard.type('99')
    await total(page, 'owner').click()
    await expect(total(page, 'owner')).toBeFocused()
    await expect(page.locator('[data-part=editor]')).toHaveCount(0)
    await expect(cell(page, 40, 'estimate')).toHaveText('0')
    await total(page, 'owner').click()
    await expect(page.locator('[data-part=editor]')).toHaveCount(0)
    // The remembered cell keeps its mark.
    await expect(page.locator('[data-active]')).toHaveText('0')
  })

  for (const query of [
    ...sticky,
    ...sticky.map((variant) => `${variant}&rtl`),
  ]) {
    test(`totals stay in line and above the cells under them on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      const isRtl = query.includes('rtl')
      for (const [left, top, width] of [
        [0, 0, 160],
        [70, 210, 160],
        [40, 5000, 260],
      ] as const) {
        await page.evaluate((width) => {
          window.gridTotal.setWidth(width)
        }, width)
        await scrollTo(page, top)
        await page.locator('.scroller').evaluate(
          (element, left) => {
            element.scrollLeft = left
          },
          left * (isRtl ? -1 : 1),
        )
        await settle(page)
        for (const column of ['task', 'owner', 'estimate', 'done', 'spent']) {
          const head = await page
            .locator(`thead [data-column-id=${column}]`)
            .boundingBox()
          const foot = await total(page, column).boundingBox()
          expect(foot?.x, column).toBeCloseTo(head?.x ?? 0, 0)
          expect(foot?.width, column).toBeCloseTo(head?.width ?? 0, 0)
        }
        for (const column of ['task', 'spent']) {
          const [x, y] = await centerOf(total(page, column))
          expect(
            await page.evaluate(
              ([x, y]) =>
                document
                  .elementFromPoint(x, y)
                  ?.closest('[data-part=footer-cell]')
                  ?.getAttribute('data-column-id'),
              [x, y] as const,
            ),
          ).toBe(column)
        }
      }
    })
  }

  test('copy, cut and paste use the total and not the remembered cell @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'ranges&headers')
    const elsewhere = page.getByRole('textbox', { name: 'Elsewhere' })
    const status = page.locator('[data-part=status]')
    const paste = async () => {
      await elsewhere.fill('')
      await elsewhere.press('ControlOrMeta+v')
      return elsewhere.inputValue()
    }
    await focusCell(page, 40, 'owner')

    // The press clears text that was selected on the page.
    await page.evaluate(() => {
      const button = [...document.querySelectorAll('button')].at(-1)
      if (button) getSelection()?.selectAllChildren(button)
    })
    expect(await page.evaluate(() => getSelection()?.isCollapsed)).toBe(false)
    await total(page, 'estimate').click()
    await page.keyboard.press('ControlOrMeta+c')
    await expect(status).toHaveText('1 cell copied')
    expect(await paste()).toBe('180 days')

    await total(page, 'spent').click()
    await page.keyboard.press('ControlOrMeta+x')
    await expect(status).toContainText('Not changed')
    expect(await paste()).toBe('40')

    await total(page, 'spent').click()
    await page.keyboard.press('ControlOrMeta+v')
    await expect
      .poll(() => page.evaluate(() => window.gridTotal.rejections().length))
      .toBe(2)

    // An empty total leaves the clipboard alone.
    await total(page, 'owner').click()
    await page.keyboard.press('ControlOrMeta+c')
    await page.keyboard.press('ControlOrMeta+x')
    expect(await paste()).toBe('40')

    // The app's own buttons do the same.
    await total(page, 'estimate').click()
    const read = () =>
      page.evaluate(() => [
        window.gridTotal.text(),
        window.gridTotal.paste('9'),
        window.gridTotal.rejections().length,
      ])
    expect(await read()).toEqual(['180 days', false, 3])
    await page.locator('thead [data-column-id=owner]').click()
    expect(await read()).toEqual(['', false, 3])
    expect(await page.evaluate(() => window.gridTotal.requests())).toBe(0)
    await expect(cell(page, 40, 'owner')).toHaveText('Grace')
  })

  test('Shift never selects a total, and moves as without it there @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const readRange = () => page.evaluate(() => window.gridTotal.range())
    await open(page, playgroundUrl, 'ranges')
    await focusCell(page, 39, 'owner')
    for (let presses = 0; presses < 3; presses += 1) {
      await page.keyboard.press('Shift+ArrowDown')
    }
    expect(await readFocus(page)).toBe('40 owner')
    expect(await readRange()).toEqual(['39', '40'])
    await page.keyboard.press('ArrowDown')
    expect(await readFocus(page)).toBe('total owner')
    expect(await readRange()).toBeUndefined()
    await page.keyboard.press('Shift+ArrowRight')
    expect(await readFocus(page)).toBe('total estimate')
    await page.keyboard.press('Shift+ArrowUp')
    expect(await readFocus(page)).toBe('40 estimate')
    expect(await readRange()).toBeUndefined()

    // Neither end of a range with a click.
    await total(page, 'estimate').click({ modifiers: ['Shift'] })
    await expect(total(page, 'estimate')).toBeFocused()
    expect(await readRange()).toBeUndefined()
    await cell(page, 30, 'owner').click({ modifiers: ['Shift'] })
    await expect(cell(page, 30, 'owner')).toBeFocused()
    expect(await readRange()).toBeUndefined()

    // Without ranges the grid leaves the key alone.
    await open(page, playgroundUrl)
    await total(page, 'owner').click()
    await page.keyboard.press('Shift+ArrowUp')
    expect(await readFocus(page)).toBe('total owner')
  })

  for (const query of ['sticky', 'window&count=10000']) {
    test(`a drag onto a total that sticks selects what comes into view on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, `ranges&${query}`)
      const readRange = async () =>
        (await page.evaluate(() => window.gridTotal.range())) ?? []
      // One that starts on a total selects nothing.
      await page.mouse.move(...(await centerOf(total(page, 'owner'))))
      await page.mouse.down()
      await page.mouse.move(...(await centerOf(cell(page, 3, 'owner'))), {
        steps: 4,
      })
      await page.mouse.up()
      expect(await readRange()).toEqual([])

      await page.mouse.down()
      await page.mouse.move(...(await centerOf(total(page, 'estimate'))), {
        steps: 4,
      })
      await expect
        .poll(async () => (await readRange()).length)
        .toBeGreaterThan(9)
      await page.mouse.up()
      await settle(page)
      const range = await readRange()
      expect(range[0]).toBe('3')
      const { rows, showsFocus } = await readView(page)
      expect(showsFocus).toBe(true)
      expect(Number(range.at(-1))).toBe(rows.at(-1))
      expect(await readFocus(page)).toBe(`${range.at(-1) ?? ''} estimate`)
    })
  }

  test('a drag onto a total that does not stick selects to the last row @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'ranges&count=6')
    await page.mouse.move(...(await centerOf(cell(page, 4, 'owner'))))
    await page.mouse.down()
    await page.mouse.move(...(await centerOf(total(page, 'estimate'))), {
      steps: 4,
    })
    await expect(cell(page, 6, 'estimate')).toBeFocused()
    await settle(page)
    await page.mouse.up()
    expect(await page.evaluate(() => window.gridTotal.range())).toEqual([
      '4',
      '5',
      '6',
    ])
  })

  test('the total is the last row of the count @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'window&count=10000')
    const readCounts = () =>
      page.evaluate(() => {
        const rows = [...document.querySelectorAll('[role=row]')]
        return {
          count: document
            .querySelector('[role=grid]')
            ?.getAttribute('aria-rowcount'),
          last: String(
            Math.max(
              ...rows.map((row) => Number(row.getAttribute('aria-rowindex'))),
            ),
          ),
          total: document
            .querySelector('tfoot tr')
            ?.getAttribute('aria-rowindex'),
          mounted: rows.length,
        }
      })
    for (const top of [0, 200_000, 1_000_000]) {
      await scrollTo(page, top)
      const counts = await readCounts()
      expect(counts).toMatchObject({
        count: '10002',
        last: '10002',
        total: '10002',
      })
      expect(counts.mounted).toBeLessThan(40)
      await expect(total(page, 'task')).toBeInViewport({ ratio: 1 })
    }
    await page.evaluate(() => {
      window.gridTotal.setTasks([1, 2, 3])
    })
    expect(await readCounts()).toMatchObject({ count: '5', last: '5' })
    await page.evaluate(() => {
      window.gridTotal.removeTotal()
    })
    expect(await readCounts()).toMatchObject({ count: '4', last: '4' })
  })

  test('names the row, and has no axe violations', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'window&pins&ranges')
    const row = page.locator('tfoot tr')
    await expect(row.getByRole('rowheader')).toHaveText('Total')
    await expect(row.getByRole('rowheader')).toHaveAttribute('scope', 'row')
    await expect(row.getByRole('gridcell')).toHaveCount(4)
    await expect(row.locator('[aria-readonly=true]')).toHaveCount(5)
    await expect(row.locator('[aria-selected]')).toHaveCount(0)
    await expectNoAxeViolations(page, { include: '[role=grid]' })
  })
})
