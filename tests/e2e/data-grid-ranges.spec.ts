import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Cell ranges, copy and paste of the data grid (data grid spec "Cell ranges,
 * copy and paste", evidence table) on apps/playground/data-grid-ranges.html.
 */

interface EditRequest {
  source: 'paste' | 'cut'
  edits: { rowId: string; columnId: string; draftText: string }[]
}

interface CellKey {
  rowId: string
  columnId: string
}

interface GridRangesFixture {
  requests: () => EditRequest[]
  reverse: () => void
  remove: () => void
  select: (anchor: CellKey, active: CellKey) => boolean
  text: () => string
  paste: (text: string) => boolean
  focus: (rowId: string, columnId: string) => boolean
}

declare global {
  interface Window {
    gridRanges: GridRangesFixture
  }
}

async function open(page: Page, url: string, query = ''): Promise<void> {
  await page.goto(`${url}/data-grid-ranges.html?${query}`)
  await expect(page.getByRole('grid', { name: 'Tasks' })).toBeVisible()
}

const cell = (page: Page, row: number, column: string): Locator =>
  page.locator(`tbody tr:nth-child(${String(row)}) [data-column-id=${column}]`)

const range = (page: Page): Locator =>
  page.getByRole('status', { name: 'Range' })

const elsewhere = (page: Page): Locator =>
  page.getByRole('textbox', { name: 'Elsewhere' })

const readRequests = (page: Page): Promise<EditRequest[]> =>
  page.evaluate(() => window.gridRanges.requests())

async function focusCell(
  page: Page,
  rowId: string,
  columnId: string,
): Promise<void> {
  await page.evaluate(([row, column]) => window.gridRanges.focus(row, column), [
    rowId,
    columnId,
  ] as const)
}

/** The selected cells by position, such as `1 estimate`, read from ARIA. */
const readSelected = (page: Page): Promise<string[]> =>
  page
    .locator('tbody [aria-selected=true]')
    .evaluateAll((cells) =>
      cells.map(
        (element) =>
          `${String((element.parentElement as HTMLTableRowElement).rowIndex)} ${element.getAttribute('data-column-id') ?? ''}`,
      ),
    )

/** Where to press on a cell: its center, or a distance from its top left. */
async function pointOf(target: Locator, x?: number, y?: number) {
  const box = await target.boundingBox()
  if (!box) throw new Error('The cell has no box')
  return { x: box.x + (x ?? box.width / 2), y: box.y + (y ?? box.height / 2) }
}

async function press(page: Page, target: Locator): Promise<void> {
  const { x, y } = await pointOf(target)
  await page.mouse.move(x, y)
  await page.mouse.down()
}

async function moveTo(page: Page, target: Locator): Promise<void> {
  const { x, y } = await pointOf(target)
  await page.mouse.move(x, y, { steps: 4 })
}

test.describe('Data grid ranges @component:GhostDataGrid', () => {
  test.use({ viewport: { width: 900, height: 700 } })

  for (const query of ['', 'rtl']) {
    test(`keys, a click and a drag select the same cells${query && ` on ?${query}`} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      const forward = query ? 'ArrowLeft' : 'ArrowRight'
      const back = query ? 'ArrowRight' : 'ArrowLeft'
      const big = ['2 estimate', '2 spent', '3 estimate', '3 spent']
      const other = ['1 title', '1 estimate', '2 title', '2 estimate']

      await cell(page, 2, 'estimate').click()
      await page.keyboard.press('Shift+ArrowDown')
      await page.keyboard.press(`Shift+${forward}`)
      expect(await readSelected(page)).toEqual(big)
      await expect(cell(page, 3, 'spent')).toBeFocused()
      await expect(range(page)).toHaveText('2,3 / estimate,spent')
      await page.keyboard.press('Shift+ArrowUp')
      await page.keyboard.press(`Shift+${back}`)
      expect(await readSelected(page)).toEqual([])
      await page.keyboard.press('Shift+ArrowUp')
      await page.keyboard.press(`Shift+${back}`)
      expect(await readSelected(page)).toEqual(other)

      await cell(page, 2, 'estimate').click()
      expect(await readSelected(page)).toEqual([])
      await cell(page, 3, 'spent').click({ modifiers: ['Shift'] })
      expect(await readSelected(page)).toEqual(big)
      await expect(cell(page, 3, 'spent')).toBeFocused()
      await cell(page, 1, 'title').click({ modifiers: ['Shift'] })
      expect(await readSelected(page)).toEqual(other)

      await cell(page, 1, 'notes').click()
      await press(page, cell(page, 2, 'estimate'))
      await moveTo(page, cell(page, 4, 'owner'))
      expect(await readSelected(page)).toHaveLength(9)
      await moveTo(page, cell(page, 3, 'spent'))
      expect(await readSelected(page)).toEqual(big)
      await expect(cell(page, 3, 'spent')).toBeFocused()
      await moveTo(page, cell(page, 1, 'title'))
      await page.mouse.up()
      expect(await readSelected(page)).toEqual(other)
      await expect(cell(page, 1, 'title')).toBeFocused()

      // One Tab stop, and the range stays while focus is outside.
      await page.keyboard.press('Tab')
      await expect(
        page.getByRole('button', { name: 'After grid' }),
      ).toBeFocused()
      expect(await readSelected(page)).toEqual(other)
    })
  }

  test('Shift with Home, End, Page Up and Page Down selects to where the key goes @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const rows = async () =>
      new Set((await readSelected(page)).map((name) => name.split(' ')[0]))
    await focusCell(page, '2', 'spent')
    await page.keyboard.press('Shift+End')
    expect(await readSelected(page)).toEqual(['2 spent', '2 owner', '2 notes'])
    await page.keyboard.press('Shift+Home')
    expect(await readSelected(page)).toEqual([
      '2 title',
      '2 estimate',
      '2 spent',
    ])
    await expect(cell(page, 2, 'title')).toBeFocused()

    // A page is as long as without Shift, and the anchor stays.
    const scrollToTop = () =>
      page.locator('.scroller').evaluate((element) => {
        element.scrollTop = 0
      })
    await focusCell(page, '2', 'spent')
    await scrollToTop()
    await page.keyboard.press('PageDown')
    const next = await page
      .locator('tbody tr:has([data-active])')
      .evaluate((row) => (row as HTMLTableRowElement).rowIndex)
    expect(next).toBeGreaterThan(3)
    await focusCell(page, '2', 'spent')
    await scrollToTop()
    await page.keyboard.press('Shift+PageDown')
    await expect(cell(page, next, 'spent')).toBeFocused()
    expect((await rows()).size).toBe(next - 1)
    await page.keyboard.press('Shift+PageUp')
    await page.keyboard.press('Shift+PageUp')
    await expect(cell(page, 1, 'spent')).toBeFocused()
    expect(await readSelected(page)).toEqual(['1 spent', '2 spent'])

    await page.keyboard.press('Control+Shift+End')
    await expect(cell(page, 20, 'notes')).toBeFocused()
    await expect(cell(page, 20, 'notes')).toBeInViewport({ ratio: 0.95 })
    expect(await readSelected(page)).toHaveLength(19 * 3)
    await page.keyboard.press('Control+Shift+Home')
    await expect(cell(page, 1, 'title')).toBeFocused()
    expect(await readSelected(page)).toHaveLength(2 * 3)
  })

  test('a drag that comes back opens no editor, and a click still does @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const editor = page.locator('[data-part=editor]')
    await cell(page, 2, 'estimate').click()
    await press(page, cell(page, 2, 'estimate'))
    await moveTo(page, cell(page, 3, 'estimate'))
    await moveTo(page, cell(page, 2, 'estimate'))
    await page.mouse.up()
    expect(await readSelected(page)).toEqual([])
    await expect(cell(page, 2, 'estimate')).toBeFocused()
    await expect(editor).toHaveCount(0)

    // A press that moves inside its cell is a click.
    const start = await pointOf(cell(page, 2, 'estimate'))
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x + 6, start.y + 2, { steps: 2 })
    await page.mouse.up()
    await expect(editor).toBeFocused()
    await page.keyboard.press('Escape')

    // Pressing a control is not a drag.
    await press(page, cell(page, 2, 'owner').getByRole('button'))
    await moveTo(page, cell(page, 4, 'owner'))
    await page.mouse.up()
    expect(await readSelected(page)).toEqual([])
  })

  for (const query of ['', 'sticky', 'rtl&sticky', 'page']) {
    test(`a drag past an edge scrolls on${query && ` on ?${query}`} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      const rows = query === 'page' ? 60 : 20
      await press(page, cell(page, 2, 'estimate'))
      await moveTo(page, cell(page, 3, 'estimate'))
      const x = (await pointOf(cell(page, 3, 'estimate'))).x
      // Close to the lower edge of what is visible, still over the grid.
      const edge =
        query === 'page'
          ? 700
          : (await pointOf(page.locator('.scroller'), 0, 260)).y
      await page.mouse.move(x, edge - 12)
      await page.mouse.move(x, edge - 8)
      await expect(cell(page, rows, 'estimate')).toBeFocused({
        timeout: 15_000,
      })
      await expect(cell(page, rows, 'estimate')).toBeInViewport({ ratio: 0.95 })
      expect(await readSelected(page)).toHaveLength(rows - 1)

      if (query !== 'page') {
        // Outside, above and at the end side: back up and across.
        const outside = await pointOf(
          page.locator('.scroller'),
          query.includes('rtl') ? -20 : 500,
          -30,
        )
        await page.mouse.move(outside.x, outside.y, { steps: 3 })
        await expect(cell(page, 1, 'notes')).toBeFocused({ timeout: 15_000 })
        expect(await readSelected(page)).toEqual(
          [1, 2].flatMap((row) =>
            ['estimate', 'spent', 'owner', 'notes'].map(
              (column) => `${String(row)} ${column}`,
            ),
          ),
        )
      }
      await page.mouse.up()
      const before = await readSelected(page)
      await page.mouse.move(x, edge - 60)
      await page.waitForTimeout(200)
      expect(await readSelected(page)).toEqual(before)
    })
  }

  for (const query of ['sticky', 'rtl&sticky', 'css-pin']) {
    test(`a drag close to a pinned column scrolls back to what it covers on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      await focusCell(page, '2', 'notes')
      const title = cell(page, 2, 'title')
      const estimate = cell(page, 2, 'estimate')
      const gap = async () => {
        const [pinned, first] = [
          await title.boundingBox(),
          await estimate.boundingBox(),
        ]
        if (!pinned || !first) throw new Error('No boxes')
        return query !== 'rtl&sticky'
          ? first.x - (pinned.x + pinned.width)
          : pinned.x - (first.x + first.width)
      }
      // The pinned column covers at least part of the next one.
      expect(await gap()).toBeLessThan(-20)

      await press(page, cell(page, 2, 'notes'))
      const box = await title.boundingBox()
      if (!box) throw new Error('No box')
      const inside = 8
      const x =
        query !== 'rtl&sticky' ? box.x + box.width + inside : box.x - inside
      const y = (await pointOf(cell(page, 3, 'notes'))).y
      await page.mouse.move(x, y, { steps: 4 })
      await expect(cell(page, 3, 'estimate')).toBeFocused()
      await expect.poll(gap).toBeGreaterThan(-1)
      // It stops there. Only a pointer on the pinned column selects that.
      await page.waitForTimeout(200)
      expect(await readSelected(page)).toHaveLength(2 * 4)
      await moveTo(page, cell(page, 3, 'title'))
      expect(await readSelected(page)).toHaveLength(2 * 5)
      await page.mouse.up()
    })
  }

  test('a pointer that rests selects no cell beyond a gap between them @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    // Without the theme, browsers put space between the cells.
    await open(page, playgroundUrl, 'headless&page')
    await expect(page.locator('table')).toHaveCSS('border-spacing', '2px')
    const box = await cell(page, 4, 'spent').boundingBox()
    if (!box) throw new Error('No box')
    await press(page, cell(page, 3, 'estimate'))
    for (const [x, y] of [
      [box.width / 2, 1],
      [box.width / 2, box.height / 2],
      [box.width / 2, box.height - 1],
      [1, box.height / 2],
      [box.width - 1, box.height / 2],
      // In the gap itself.
      [box.width / 2, box.height + 1],
    ] as const) {
      await page.mouse.move(box.x + x, box.y + y, { steps: 2 })
      await page.waitForTimeout(150)
      expect(await readSelected(page), `${String(x)}, ${String(y)}`).toEqual([
        '3 estimate',
        '3 spent',
        '4 estimate',
        '4 spent',
      ])
    }
    // Where four cells meet, the range must not change back and forth.
    await page.mouse.move(box.x + box.width + 1, box.y + box.height + 1)
    const changes = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const table = document.querySelector('table')
          let count = 0
          const observer = new MutationObserver((records) => {
            count += records.length
          })
          if (table) {
            observer.observe(table, {
              attributeFilter: ['data-active'],
              subtree: true,
            })
          }
          setTimeout(() => {
            observer.disconnect()
            resolve(count)
          }, 300)
        }),
    )
    expect(changes).toBe(0)
    await page.mouse.up()
  })

  test('a pointer in the empty part of a grid selects to its edge @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    // The table is larger than its rows here, so the pointer stays inside it.
    await open(page, playgroundUrl, 'headless&page')
    await page.addStyleTag({ content: 'table { padding-block-end: 200px }' })
    const last = page.locator('tbody tr:last-child [data-column-id=spent]')
    const row = page.locator('tbody tr:nth-last-child(4)')
    await page.evaluate(() => {
      scrollTo(0, document.documentElement.scrollHeight)
    })
    await press(page, row.locator('[data-column-id=estimate]'))
    const { x, y } = await pointOf(last)
    await page.mouse.move(x, y + 100, { steps: 2 })
    await expect(last).toBeFocused()
    expect(await readSelected(page)).toHaveLength(2 * 4)
    await page.mouse.up()
  })

  test('a drag with Shift goes on from where the range started @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await cell(page, 1, 'estimate').click()
    await page.keyboard.down('Shift')
    await press(page, cell(page, 3, 'estimate'))
    await moveTo(page, cell(page, 4, 'spent'))
    await page.mouse.up()
    await page.keyboard.up('Shift')
    await expect(range(page)).toHaveText('1,2,3,4 / estimate,spent')
  })

  test('a header starts no range, and a drag onto it scrolls @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'headers&sticky')
    const header = page.locator('thead [data-column-id=estimate]')
    await press(page, header)
    await moveTo(page, cell(page, 3, 'spent'))
    await page.mouse.up()
    expect(await readSelected(page)).toEqual([])

    await header.click()
    await expect(header).toBeFocused()
    await cell(page, 3, 'estimate').click({ modifiers: ['Shift'] })
    await expect(cell(page, 3, 'estimate')).toBeFocused()
    expect(await readSelected(page)).toEqual([])

    // From far down, onto the header that stays in view.
    await focusCell(page, '20', 'estimate')
    await press(page, cell(page, 19, 'estimate'))
    await moveTo(page, header)
    await expect(cell(page, 1, 'estimate')).toBeFocused({ timeout: 15_000 })
    await page.mouse.up()
    expect(await readSelected(page)).toHaveLength(19)

    // One that does not stay selects to the nearest row.
    await open(page, playgroundUrl, 'headers&page')
    await press(page, cell(page, 3, 'estimate'))
    await moveTo(page, header)
    await expect(cell(page, 1, 'estimate')).toBeFocused()
    await page.waitForTimeout(150)
    await page.mouse.up()
    expect(await readSelected(page)).toHaveLength(3)
  })

  test('copy, cut and paste do nothing while a header is active @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'headers')
    await elsewhere(page).fill('9')
    await elsewhere(page).selectText()
    await page.keyboard.press('ControlOrMeta+c')
    // The estimate of the last task stays the remembered cell, out of view.
    await focusCell(page, '20', 'estimate')
    await page.locator('thead [data-column-id=estimate]').focus()
    for (const key of ['c', 'x', 'v']) {
      await page.keyboard.press(`ControlOrMeta+${key}`)
    }
    expect(
      await page.evaluate(() => [
        window.gridRanges.text(),
        window.gridRanges.paste('9'),
      ]),
    ).toEqual(['', false])
    expect(await readRequests(page)).toEqual([])
    await expect(page.locator('[data-part=status]')).toHaveText('')
    await expect(cell(page, 20, 'estimate')).toHaveText('20')
    // What was copied before is still there.
    await elsewhere(page).fill('')
    await page.keyboard.press('ControlOrMeta+v')
    await expect(elsewhere(page)).toHaveValue('9')
  })

  test('a drag ends when the grid goes or the release was lost', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await press(page, cell(page, 2, 'estimate'))
    await moveTo(page, cell(page, 3, 'estimate'))
    // As when the button is released over another window.
    await cell(page, 5, 'spent').dispatchEvent('pointermove', {
      pointerId: 1,
      buttons: 0,
      bubbles: true,
    })
    await moveTo(page, cell(page, 5, 'spent'))
    expect(await readSelected(page)).toEqual(['2 estimate', '3 estimate'])
    await page.mouse.up()

    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await press(page, cell(page, 2, 'estimate'))
    await moveTo(page, cell(page, 3, 'estimate'))
    await page.evaluate(() => {
      window.gridRanges.remove()
    })
    await expect(range(page)).toHaveText('no range')
    await page.mouse.move(300, 300, { steps: 3 })
    await page.mouse.up()
    await expect(range(page)).toHaveText('no range')
    expect(errors).toEqual([])
  })

  test('copies to and from another field with the real clipboard @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    // Text selected before that would otherwise be copied in its place.
    await page.getByText('Some words to select').dblclick()
    await cell(page, 2, 'notes').click()
    for (const row of [3, 4, 5]) {
      await page.keyboard.press('Shift+ArrowDown')
      await expect(cell(page, row, 'notes')).toBeFocused()
    }
    await page.keyboard.press('ControlOrMeta+c')
    await expect(page.locator('[data-part=status]')).toHaveText(
      '4 cells copied',
    )
    await elsewhere(page).focus()
    await page.keyboard.press('ControlOrMeta+v')
    await expect(elsewhere(page)).toHaveValue(
      '"Say ""hi"""\n"Two\nlines"\n\n"Tab\there"',
    )

    // Selecting by key takes over from text that was selected, too.
    await focusCell(page, '6', 'spent')
    await page.getByText('Some words to select').selectText()
    await page.keyboard.press('Shift+ArrowDown')
    await page.keyboard.press('ControlOrMeta+c')
    await elsewhere(page).fill('')
    await page.keyboard.press('ControlOrMeta+v')
    await expect(elsewhere(page)).toHaveValue('15\n14')
    await elsewhere(page).fill('"Say ""hi"""\n"Two\nlines"\n\n"Tab\there"')

    // And back, into other cells.
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('ControlOrMeta+c')
    await cell(page, 5, 'spent').click()
    await page.keyboard.press('ControlOrMeta+v')
    await expect(range(page)).toHaveText('5,6,7,8 / spent')
    await expect(cell(page, 5, 'spent')).toBeFocused()

    // From cell to cell, with an empty one at the end.
    await cell(page, 3, 'notes').click()
    await page.keyboard.press('Shift+ArrowDown')
    await page.keyboard.press('ControlOrMeta+c')
    await cell(page, 1, 'estimate').click()
    await page.keyboard.press('ControlOrMeta+v')
    await expect(range(page)).toHaveText('1,2 / estimate')

    expect(await readRequests(page)).toEqual([
      {
        source: 'paste',
        edits: [
          ['5', '16', 'Say "hi"'],
          ['6', '15', 'Two\nlines'],
          ['7', '14', ''],
          ['8', '13', 'Tab\there'],
        ].map(([rowId, previousValue, draftText]) => ({
          rowId,
          columnId: 'spent',
          previousValue,
          draftText,
        })),
      },
      {
        source: 'paste',
        edits: [
          ['1', 'Two\nlines'],
          ['2', ''],
        ].map(([rowId, draftText]) => ({
          rowId,
          columnId: 'estimate',
          previousValue: rowId,
          draftText,
        })),
      },
    ])
  })

  test('cuts, fills a range and leaves protected cells alone @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await focusCell(page, '1', 'estimate')
    await page.keyboard.press('Shift+ArrowDown')
    await page.keyboard.press('ControlOrMeta+x')
    await expect(cell(page, 1, 'estimate')).toHaveText('')
    await expect(cell(page, 2, 'estimate')).toHaveText('')
    expect(await readRequests(page)).toHaveLength(1)

    await focusCell(page, '4', 'estimate')
    await page.keyboard.press('ControlOrMeta+c')
    await page.keyboard.press('Control+Shift+Home')
    // Task 1 to 4 and their estimates: the tasks can't be edited.
    await page.keyboard.press('ControlOrMeta+v')
    await expect(page.locator('[data-part=status]')).toContainText(
      'Not changed',
    )
    expect(await readRequests(page)).toHaveLength(1)

    await cell(page, 1, 'estimate').click()
    await page.keyboard.press('Shift+ArrowDown')
    await page.keyboard.press('Shift+ArrowRight')
    await page.keyboard.press('ControlOrMeta+v')
    for (const row of [1, 2]) {
      await expect(cell(page, row, 'estimate')).toHaveText('4')
      await expect(cell(page, row, 'spent')).toHaveText('4')
    }
    expect(await readRequests(page)).toHaveLength(2)
  })

  test('keeps the keys of an open editor @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await focusCell(page, '5', 'estimate')
    await page.keyboard.press('Enter')
    await page.keyboard.press('ControlOrMeta+c')
    await page.keyboard.press('End')
    await page.keyboard.press('ControlOrMeta+v')
    await expect(page.locator('[data-part=editor]')).toHaveValue('55')
    await page.keyboard.press('Escape')
    expect(await readRequests(page)).toEqual([])
    expect(await readSelected(page)).toEqual([])
  })

  test('Escape clears the range and then closes the dialog @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'dialog')
    const dialog = page.getByRole('dialog')
    await focusCell(page, '2', 'estimate')
    await page.keyboard.press('Shift+ArrowDown')
    await expect(range(page)).toHaveText('2,3 / estimate')
    await page.keyboard.press('Escape')
    await expect(range(page)).toHaveText('no range')
    await expect(cell(page, 3, 'estimate')).toBeFocused()
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('a sort clears the range and keeps the active cell', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await focusCell(page, '2', 'estimate')
    await page.keyboard.press('Shift+ArrowDown')
    await page.evaluate(() => {
      window.gridRanges.reverse()
    })
    await expect(range(page)).toHaveText('no range')
    expect(await readSelected(page)).toEqual([])
    await expect(cell(page, 18, 'estimate')).toBeFocused()
    await expect(cell(page, 18, 'estimate')).toHaveText('3')
  })

  test('a touch scrolls and selects nothing', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const client = await page.context().newCDPSession(page)
    const from = await pointOf(cell(page, 4, 'estimate'))
    const to = await pointOf(cell(page, 2, 'spent'))
    const touch = (type: string, points: { x: number; y: number }[]) =>
      client.send('Input.dispatchTouchEvent', {
        type: type as 'touchStart',
        touchPoints: points,
      })
    await touch('touchStart', [from])
    await touch('touchMove', [{ x: from.x, y: from.y - 30 }])
    await touch('touchMove', [to])
    await touch('touchEnd', [])
    await expect
      .poll(() =>
        page.locator('.scroller').evaluate((element) => element.scrollTop),
      )
      .toBeGreaterThan(0)
    expect(await readSelected(page)).toEqual([])
  })

  test('a pen selects and does not scroll', async ({ page, playgroundUrl }) => {
    await open(page, playgroundUrl)
    const client = await page.context().newCDPSession(page)
    const from = await pointOf(cell(page, 4, 'estimate'))
    const to = await pointOf(cell(page, 2, 'spent'))
    const pen = (type: string, at: { x: number; y: number }, buttons: number) =>
      client.send('Input.dispatchMouseEvent', {
        type: type as 'mousePressed',
        ...at,
        button: type === 'mouseMoved' ? 'none' : 'left',
        buttons,
        clickCount: 1,
        pointerType: 'pen',
      })
    await pen('mousePressed', from, 1)
    await pen('mouseMoved', { x: from.x, y: from.y - 40 }, 1)
    await pen('mouseMoved', to, 1)
    await pen('mouseReleased', to, 0)
    expect(await readSelected(page)).toHaveLength(6)
    expect(
      await page.locator('.scroller').evaluate((element) => element.scrollTop),
    ).toBe(0)
  })

  test('without ranges a drag and Shift do what they did', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'none')
    await expect(page.locator('[aria-selected]')).toHaveCount(0)
    await cell(page, 2, 'estimate').click()
    await page.keyboard.press('Shift+ArrowDown')
    await expect(cell(page, 2, 'estimate')).toBeFocused()
    await press(page, cell(page, 2, 'estimate'))
    await moveTo(page, cell(page, 3, 'estimate'))
    await page.mouse.up()
    await expect(cell(page, 2, 'estimate')).toBeFocused()
    await cell(page, 2, 'estimate').click({ modifiers: ['Shift'] })
    await expect(page.locator('[data-part=editor]')).toBeFocused()
  })

  for (const query of ['', 'headless']) {
    test(`has no axe violations with a range${query && ` on ?${query}`}`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, query)
      await focusCell(page, '2', 'estimate')
      await page.keyboard.press('Shift+ArrowDown')
      await page.keyboard.press('Shift+ArrowRight')
      await expect(page.locator('[data-part=status]')).toHaveText(
        '2 rows, 2 columns selected',
      )
      await expectNoAxeViolations(page)
    })
  }
})

test.describe('Data grid ranges example @component:GhostDataGrid', () => {
  const hours = (preview: Locator, row: number, week: number): Locator =>
    preview.locator(
      `tbody tr:nth-child(${String(row)}) [data-column-id=week-${String(week)}]`,
    )
  const readHours = (preview: Locator): Promise<string[]> =>
    preview
      .locator('tbody tr')
      .evaluateAll((rows) =>
        rows.map((row) =>
          [...row.querySelectorAll('[data-column-id^=week]')]
            .map((element) => element.textContent)
            .join('|'),
        ),
      )
  const before = ['24|8||', '12|32|16|', '|20|40|40', '||12|30']

  test('undoes and repeats a whole paste in one step @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-grid/ranges',
    )
    const status = preview.locator('p[role=status]')
    expect(await readHours(preview)).toEqual(before)

    // The first two tasks, weeks 1 to 3, go into the last two.
    await hours(preview, 1, 1).click()
    await hours(preview, 2, 3).click({ modifiers: ['Shift'] })
    await page.keyboard.press('ControlOrMeta+c')
    await hours(preview, 3, 1).click()
    await page.keyboard.press('ControlOrMeta+v')
    const pasted = ['24|8||', '12|32|16|', '24|8||40', '12|32|16|30']
    await expect.poll(() => readHours(preview)).toEqual(pasted)

    await page.keyboard.press('ControlOrMeta+z')
    await expect.poll(() => readHours(preview)).toEqual(before)
    await expect(status).toHaveText('Undid 6 changes.')
    await expect(hours(preview, 3, 1)).toBeFocused()
    await expect(preview.locator('[aria-selected=true]')).toHaveCount(6)
    await page.keyboard.press('ControlOrMeta+z')
    await expect(status).toHaveText('Nothing to undo.')

    await page.keyboard.press('ControlOrMeta+Shift+z')
    await expect.poll(() => readHours(preview)).toEqual(pasted)

    // The same by button. Focus stays there.
    const undo = preview.getByRole('button', { name: 'Undo' })
    await undo.click()
    await expect.poll(() => readHours(preview)).toEqual(before)
    await expect(preview.locator('[aria-selected=true]')).toHaveCount(6)
    await expect(hours(preview, 3, 1)).not.toBeFocused()
    await preview.getByRole('button', { name: 'Redo' }).click()
    await expect.poll(() => readHours(preview)).toEqual(pasted)

    // An edit in the editor is a step too, and its own undo stays in the field.
    await hours(preview, 1, 4).click()
    await page.keyboard.press('Enter')
    await page.keyboard.type('7')
    await page.keyboard.press('ControlOrMeta+z')
    expect(await readHours(preview)).toHaveLength(4)
    await expect(hours(preview, 4, 1)).toHaveText('12')
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('7')
    await page.keyboard.press('Enter')
    await expect(hours(preview, 1, 4)).toHaveText('7')
    await page.keyboard.press('ControlOrMeta+z')
    await expect(hours(preview, 1, 4)).toHaveText('')
    await expect(status).toHaveText('Undid 1 change.')
  })

  test('shows why a paste changed nothing, and speaks it once', async ({
    page,
    playgroundUrl,
  }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-grid/ranges',
    )
    const write = (text: string) =>
      page.evaluate((value) => navigator.clipboard.writeText(value), text)
    const paste = preview.getByRole('button', { name: 'Paste' })

    // The buttons work without a visit to the grid.
    await preview.getByRole('button', { name: 'Select all hours' }).click()
    await expect(preview.locator('[aria-selected=true]')).toHaveCount(16)
    await preview.getByRole('button', { name: 'Copy' }).click()
    await expect(preview.locator('p[role=status]')).toHaveText('Copied.')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      before.map((row) => row.replaceAll('|', '\t')).join('\n'),
    )

    // Too wide: the text is on the page once, and once in the live region.
    await write('1\t2\t3\t4\t5\t6\t7')
    await paste.click()
    const reason = 'Not pasted: the copied cells need more rows or columns.'
    const texts = preview.getByText(reason)
    await expect(texts).toHaveCount(2)
    await expect(preview.locator('[data-part=status]')).toHaveText(reason)
    const shown = preview.locator('p', { hasText: reason })
    await expect(shown).toBeVisible()
    expect(
      await shown.evaluate((element) =>
        element.closest('[role=status],[role=alert],[aria-live]'),
      ),
    ).toBeNull()

    // Over the total, which can't be edited.
    await write('1\t2\t3\t4\t5')
    await paste.click()
    await expect(
      preview.locator('p', { hasText: 'cells that can’t be edited' }),
    ).toBeVisible()

    // One value that the app does not accept: nothing is saved.
    await write('1\t41')
    await paste.click()
    await expect(preview.locator('[data-part=cell-error]')).toHaveText(
      'Research, Week 2: enter 0 to 40 hours.',
    )
    await expect(hours(preview, 1, 1)).toHaveText('24')
    await expect(hours(preview, 1, 2)).toHaveText(/^8/)
    await expectNoAxeViolations(page)

    await write('1\t40')
    await paste.click()
    await expect
      .poll(() => readHours(preview))
      .toEqual(['1|40||', ...before.slice(1)])
    await expect(preview.getByText('Nothing was pasted.')).toHaveCount(0)
  })
})

test.describe('Data grid ranges visual references', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 })

  for (const look of ['light', 'dark', 'forced-colors']) {
    test(`a range across a pinned column matches a snapshot in ${look}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({
        forcedColors: look === 'forced-colors' ? 'active' : 'none',
        reducedMotion: 'reduce',
      })
      await open(page, playgroundUrl, `sticky&${look}`)
      await page.evaluate(() => document.fonts.ready)
      await focusCell(page, '1', 'title')
      for (const key of ['ArrowDown', 'ArrowRight', 'ArrowRight']) {
        await page.keyboard.press(`Shift+${key}`)
      }
      expect(await readSelected(page)).toHaveLength(6)
      await expect(page.locator('.scroller')).toHaveScreenshot(
        `data-grid-range-${look}.png`,
      )
    })
  }
})
