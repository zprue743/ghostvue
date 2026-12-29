import type { Page } from '@playwright/test'

import { focusInPlace, testLongList } from '../support/long-list-cases'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * A data grid with thousands of rows
 * (docs/components/data-grid-spec.md#grid-row-window). The fixture page is
 * apps/playground/data-grid-long.html.
 */

interface CellKey {
  rowId: string | number
  columnId: string
}

/** What the fixture page offers beside `window.longList`. */
interface LongGrid {
  focusCell: (cell: CellKey) => boolean | undefined
  scrollToRow:
    | ((
        rowId: string,
        options?: { align?: 'nearest' | 'start' | 'center' | 'end' },
      ) => boolean)
    | undefined
  setErrors: (errors: readonly (CellKey & { message: string })[]) => void
  lockControls: () => void
  getRange: () => readonly (string | number)[] | undefined
  getText: () => string | undefined
  nextTick: () => Promise<void>
}

declare global {
  interface Window {
    longGrid: LongGrid
  }
}

test.use({ viewport: { width: 1100, height: 700 } })

const viewport = '[data-part="viewport"]'
const grid = '[role="grid"]'

async function openGrid(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<void> {
  await page.goto(new URL(`/data-grid-long.html?${query}`, playgroundUrl).href)
  await expect(page.locator(`${grid} [data-key]`).first()).toBeVisible()
}

for (const [name, query] of [
  ['Data grid', ''],
  ['Data grid with rows that wrap', '&measured'],
] as const) {
  testLongList({
    name,
    open: (page, playgroundUrl, count) =>
      openGrid(page, playgroundUrl, `count=${String(count)}${query}`),
    openFlat: (page, playgroundUrl, count) =>
      openGrid(page, playgroundUrl, `count=${String(count)}&flat${query}`),
    viewport,
    item: '[data-key]',
    stop: '[data-part="cell"]',
    emptyStop: grid,
    keyAttribute: 'data-key',
    positionAttribute: 'aria-rowindex',
    countAttribute: 'aria-rowcount',
    countElement: grid,
    header: 'thead',
    overscan: 5,
    lastKey: 'Control+End',
    outside: '[data-testid="long-outside"]',
  })
}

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

const scroller = (page: Page) => page.locator('.scroller')

async function scrollTo(page: Page, top: number): Promise<void> {
  await scroller(page).evaluate((element, top) => {
    element.scrollTop = top
  }, top)
  await settle(page)
}

const cell = (page: Page, key: string, column = 'owner') =>
  page.locator(`${grid} [data-key="${key}"] [data-column-id="${column}"]`)

/** The focused cell, and whether all of it is in view below the header. */
function readFocus(page: Page) {
  return scroller(page).evaluate((element) => {
    const focused = document.activeElement?.closest<HTMLElement>(
      '[data-part="cell"], [data-part="columnheader"]',
    )
    if (!focused) return { cell: '', isVisible: false }
    const box = focused.getBoundingClientRect()
    const frame = element.getBoundingClientRect()
    const header = element.querySelector('[data-part="columnheader"]')
    const top =
      header && getComputedStyle(header).position === 'sticky'
        ? header.getBoundingClientRect().bottom
        : frame.top
    return {
      cell: `${focused.closest('tr')?.dataset['key'] ?? ''} ${focused.dataset['columnId'] ?? ''}`,
      isVisible: box.top >= top - 1 && box.bottom <= frame.bottom + 1,
    }
  })
}

/** Rows in view below the header, with their distance from it. */
function readVisible(page: Page) {
  return scroller(page).evaluate((element) => {
    const frame = element.getBoundingClientRect()
    const header =
      element
        .querySelector('[data-part="columnheader"]')
        ?.getBoundingClientRect().bottom ?? 0
    return [...element.querySelectorAll<HTMLElement>('[data-key]')].flatMap(
      (node) => {
        const box = node.getBoundingClientRect()
        // Engines snap the scroll position, so a pixel or two do not count.
        return box.bottom > header + 2 && box.top < frame.bottom - 2
          ? [{ key: node.dataset['key'] ?? '', top: box.top - header }]
          : []
      },
    )
  })
}

const countRows = (page: Page) => page.locator(`${grid} [data-key]`).count()

for (const [name, query] of [
  ['fixed heights', ''],
  ['rows that wrap', '&measured'],
  ['a header that scrolls away', '&static'],
  ['a zoomed page', '&zoomed'],
] as const) {
  test(`the same keys lead to the same cell as in a grid with every row: ${name} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const keys =
      'ArrowDown ArrowRight PageDown PageDown ArrowUp PageUp Control+End ArrowUp PageUp PageUp PageUp PageDown Home Control+Home PageDown PageDown PageDown ArrowDown End Control+End PageUp ArrowDown Control+Home'.split(
        ' ',
      )
    const paths: string[][] = []
    for (const variant of ['&whole', '']) {
      await openGrid(page, playgroundUrl, `count=300${query}${variant}`)
      await page.locator(`${grid} [tabindex="0"]`).focus()
      const path: string[] = []
      for (const key of keys) {
        await page.keyboard.press(key)
        const focus = await readFocus(page)
        expect(focus.isVisible, `${focus.cell} after ${key}`).toBe(true)
        path.push(focus.cell)
        await settle(page)
      }
      paths.push(path)
    }
    expect(paths[1]).toEqual(paths[0])
  })
}

test('pages in one frame go as far as pages in several @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const cells: string[] = []
  for (const isFast of [false, true]) {
    await openGrid(page, playgroundUrl)
    await cell(page, 'item-1').focus()
    await page.evaluate(async (pressesInOneFrame) => {
      for (let at = 0; at < 3; at += 1) {
        document.activeElement?.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }),
        )
        // Vue renders before the next key also without a frame.
        await new Promise((resolve) => {
          if (pressesInOneFrame) setTimeout(resolve)
          else requestAnimationFrame(() => requestAnimationFrame(resolve))
        })
      }
    }, isFast)
    cells.push((await readFocus(page)).cell)
  }
  expect(cells[1]).toBe(cells[0])
  expect(cells[0]).not.toBe('item-1 owner')
})

test('Control+End and Control+Home reach both ends of 10,000 rows with one press @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl)
  await cell(page, 'item-1', 'task').focus()
  await page.keyboard.press('Control+End')
  expect(await readFocus(page)).toEqual({
    cell: 'item-10000 done',
    isVisible: true,
  })
  expect(await countRows(page)).toBeLessThan(40)
  const last = page.locator('[data-key="item-10000"]')
  await expect(last).toHaveAttribute('aria-rowindex', '10001')
  await expect(page.locator(grid)).toHaveAttribute('aria-rowcount', '10001')
  await expect(page.locator('thead tr')).toHaveAttribute('aria-rowindex', '1')
  await page.keyboard.press('Control+Home')
  expect(await readFocus(page)).toEqual({
    cell: 'item-1 task',
    isVisible: true,
  })
  await settle(page)
  await expect(page.locator(`${grid} [tabindex="0"]`)).toHaveCount(1)
  await expect(last).toHaveCount(0)
})

test('a draft survives scrolling away and rows inserted above @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl)
  await cell(page, 'item-3').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.type('Barbara')
  const editor = page.locator('[data-part="editor"]')
  await scrollTo(page, 40_000)
  await expect(editor).toBeFocused()
  await expect(editor).toHaveValue('Barbara')
  expect(await countRows(page)).toBeLessThan(40)
  const [first] = await readVisible(page)

  await page.evaluate(() => {
    const { longList } = window
    longList.setKeys([
      ...Array.from({ length: 30 }, (_, at) => `added-${String(90_001 + at)}`),
      ...longList.keys(),
    ])
  })
  await settle(page)
  await expect(editor).toBeFocused()
  await expect(editor).toHaveValue('Barbara')
  const [now] = await readVisible(page)
  expect(now?.key).toBe(first?.key)
  expect(Math.abs((now?.top ?? 0) - (first?.top ?? 0))).toBeLessThanOrEqual(1)
  await expect(page.getByTestId('long-log')).toBeEmpty()

  await page.keyboard.press('Enter')
  await expect(page.getByTestId('long-log')).toHaveText('item-3 owner Barbara')
  await expect(cell(page, 'item-3')).toBeFocused()
  await expect(cell(page, 'item-3')).toHaveText('Barbara')
  await settle(page)
  expect((await readFocus(page)).isVisible).toBe(true)
})

test('an entered control keeps focus while its row is scrolled away @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl)
  await cell(page, 'item-2', 'done').focus()
  await page.keyboard.press('Enter')
  const control = cell(page, 'item-2', 'done').locator('input')
  await expect(control).toBeFocused()
  await scrollTo(page, 40_000)
  await expect(control).toBeFocused()
  await page.keyboard.press('Space')
  await expect(control).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(cell(page, 'item-2', 'done')).toBeFocused()
})

test('a control that gets disabled out of view gives focus to its cell without a jump @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl)
  await cell(page, 'item-2', 'done').focus()
  await page.keyboard.press('Enter')
  await scrollTo(page, 40_000)
  await page.evaluate(() => {
    window.longGrid.lockControls()
  })
  await expect(cell(page, 'item-2', 'done')).toBeFocused()
  await settle(page)
  expect(await scroller(page).evaluate((element) => element.scrollTop)).toBe(
    40_000,
  )
})

test('removing the active row does not scroll the page or the grid from outside @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'pins')
  await focusInPlace(cell(page, 'item-4'))
  await page.getByTestId('long-outside').focus()
  await scrollTo(page, 40_000)
  let before = await readVisible(page)
  const remove = (id: string) =>
    page.evaluate((id) => {
      const { longList } = window
      longList.setKeys(longList.keys().filter((key) => key !== id))
    }, id)
  await remove('item-4')
  await settle(page)
  await expect(page.getByTestId('long-outside')).toBeFocused()
  let after = await readVisible(page)
  expect(after[0]?.key).toBe(before[0]?.key)
  expect(
    Math.abs((after[0]?.top ?? 0) - (before[0]?.top ?? 99)),
  ).toBeLessThanOrEqual(1)

  // With focus in the grid the next cell takes it, still out of view.
  await page.keyboard.press('Shift+Tab')
  await expect(cell(page, 'item-5')).toBeFocused()
  await scrollTo(page, 40_000)
  before = await readVisible(page)
  await remove('item-5')
  await settle(page)
  await expect(cell(page, 'item-6')).toBeFocused()
  after = await readVisible(page)
  expect(after[0]?.key).toBe(before[0]?.key)
})

test('a sort keeps the place, and the focused cell its focus @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'pins')
  await scrollTo(page, 3600)
  const before = await readVisible(page)
  const focused = before[3]?.key ?? ''
  await focusInPlace(cell(page, focused))
  await page.evaluate(() => {
    const { longList } = window
    longList.setKeys([...longList.keys()].reverse())
  })
  await settle(page)
  await expect(cell(page, focused)).toBeFocused()
  const after = await readVisible(page)
  expect(after[0]?.key).toBe(before[0]?.key)
  expect(
    Math.abs((after[0]?.top ?? 0) - (before[0]?.top ?? 99)),
  ).toBeLessThanOrEqual(1)
})

test('focusCell and scrollToRow reach rows that are not mounted @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'measured')
  await page.getByTestId('long-outside').focus()
  // Focus arrives before the next frame.
  const focused = await page.evaluate(async () => {
    const isKnown = window.longGrid.focusCell({
      rowId: 'item-5000',
      columnId: 'owner',
    })
    await new Promise((resolve) => {
      setTimeout(resolve)
    })
    return [
      isKnown,
      document.activeElement?.closest('tr')?.getAttribute('data-key'),
      window.longGrid.focusCell({ rowId: 'nothing', columnId: 'owner' }),
    ]
  })
  expect(focused).toEqual([true, 'item-5000', false])
  await settle(page)
  expect(await readFocus(page)).toEqual({
    cell: 'item-5000 owner',
    isVisible: true,
  })

  const readBox = (key: string) =>
    scroller(page).evaluate((element, key) => {
      const frame = element.getBoundingClientRect()
      const header = element.querySelector('thead')?.offsetHeight ?? 0
      const box = element
        .querySelector(`[data-key="${key}"]`)
        ?.getBoundingClientRect()
      const top = frame.top + element.clientTop + header
      const bottom = frame.top + element.clientTop + element.clientHeight
      return box
        ? { above: box.top - top, below: bottom - box.bottom }
        : undefined
    }, key)
  const scrollToRow = (id: string, align?: 'start' | 'center' | 'end') =>
    page.evaluate(
      ({ id, align }) =>
        window.longGrid.scrollToRow?.(id, align ? { align } : undefined),
      { id, align },
    )
  expect(await scrollToRow('item-9000', 'start')).toBe(true)
  await settle(page)
  expect(Math.abs((await readBox('item-9000'))?.above ?? 99)).toBeLessThan(1.5)
  expect(await scrollToRow('item-200', 'end')).toBe(true)
  await settle(page)
  expect(Math.abs((await readBox('item-200'))?.below ?? 99)).toBeLessThan(1.5)
  expect(await scrollToRow('item-7000', 'center')).toBe(true)
  await settle(page)
  const box = await readBox('item-7000')
  expect(Math.abs((box?.above ?? 99) - (box?.below ?? 0))).toBeLessThan(3)
  const { scrollTop } = await scroller(page).evaluate((element) => ({
    scrollTop: element.scrollTop,
  }))
  expect(await scrollToRow('item-7000')).toBe(true)
  await settle(page)
  expect(await scroller(page).evaluate((element) => element.scrollTop)).toBe(
    scrollTop,
  )
  expect(await scrollToRow('nothing')).toBe(false)
  await expect(cell(page, 'item-5000')).toBeFocused()
})

for (const [name, style] of [
  ['zoomed out', '.page { zoom: 0.8 }'],
  ['zoomed in', '.page { zoom: 1.7 }'],
  ['scaled', '.page { transform: scale(0.95) }'],
] as const) {
  test(`rows are found in a ${name} container @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    await openGrid(page, playgroundUrl, 'measured')
    await page.addStyleTag({ content: style })
    await settle(page)
    const readBox = (key: string) =>
      scroller(page).evaluate((element, key) => {
        const frame = element.getBoundingClientRect()
        const header = element
          .querySelector('[data-part="columnheader"]')
          ?.getBoundingClientRect()
        const box = element
          .querySelector(`[data-key="${key}"]`)
          ?.getBoundingClientRect()
        return {
          above: (box?.top ?? -99) - (header?.bottom ?? 0),
          below: frame.bottom - (box?.bottom ?? -99),
        }
      }, key)
    for (const [key, align] of [
      ['item-9000', 'start'],
      ['item-200', 'end'],
      ['item-7001', 'center'],
      ['item-7031', 'nearest'],
    ] as const) {
      await page.evaluate(
        ({ key, align }) => window.longGrid.scrollToRow?.(key, { align }),
        { key, align },
      )
      await settle(page)
      const { above, below } = await readBox(key)
      const distance = {
        start: above,
        end: below,
        center: above - below,
        nearest: below,
      }[align]
      expect(Math.abs(distance), align).toBeLessThan(4)
    }
  })
}

test('scrollToRow comes to an end when a pixel of the page is larger than one of the screen', async ({
  playgroundUrl,
  playwright,
}) => {
  const browser = await playwright.chromium.launch({
    args: ['--force-device-scale-factor=0.8'],
  })
  try {
    // The page would otherwise get the ratio of the project.
    const options: object = { viewport: null, deviceScaleFactor: undefined }
    const context = await browser.newContext(options)
    const page = await context.newPage()
    await openGrid(page, playgroundUrl, 'measured')
    expect(await page.evaluate(() => devicePixelRatio)).toBeCloseTo(0.8)
    for (const align of ['start', 'center', 'end'] as const) {
      for (const at of [500, 501, 502, 503]) {
        await page.evaluate(
          ({ key, align }) => window.longGrid.scrollToRow?.(key, { align }),
          { key: `item-${String(at)}`, align },
        )
        await settle(page)
        const visible = await readVisible(page)
        expect(visible.map(({ key }) => key)).toContain(`item-${String(at)}`)
      }
    }
  } finally {
    await browser.close()
  }
})

test('focusCell works right after other updates @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl)
  await page.getByTestId('long-outside').focus()
  const focusAfter = (key: string, first: 'data' | 'focus') =>
    page.evaluate(
      async ({ key, first }) => {
        const { longGrid, longList } = window
        if (first === 'data') {
          longList.setKeys([`new-${key}`, ...longList.keys()])
          await longGrid.nextTick()
        } else {
          longGrid.focusCell({ rowId: 'item-3000', columnId: 'owner' })
          await Promise.resolve()
        }
        return longGrid.focusCell({ rowId: key, columnId: 'owner' })
      },
      { key, first },
    )
  // From outside the grid, and then from inside.
  for (const [key, first] of [
    ['item-5000', 'data'],
    ['item-200', 'data'],
    ['item-7000', 'focus'],
  ] as const) {
    expect(await focusAfter(key, first)).toBe(true)
    await expect(cell(page, key)).toBeFocused()
    await settle(page)
    expect(await readFocus(page)).toEqual({
      cell: `${key} owner`,
      isVisible: true,
    })
  }
})

test('focusCell has moved focus after one update, and only once @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl)
  await page.getByTestId('long-outside').focus()
  for (const [key, changesData] of [
    ['item-5000', false],
    ['item-7000', true],
  ] as const) {
    const focused = await page.evaluate(
      async ({ key, changesData }) => {
        const { longGrid, longList } = window
        if (changesData) {
          longList.setKeys(['new', ...longList.keys()])
          await longGrid.nextTick()
        }
        longGrid.focusCell({ rowId: key, columnId: 'owner' })
        await longGrid.nextTick()
        const row = document.activeElement?.closest('tr')
        // The app goes on, for example to a dialog.
        document
          .querySelector<HTMLElement>('[data-testid="long-before"]')
          ?.focus()
        return row?.getAttribute('data-key')
      },
      { key, changesData },
    )
    expect(focused).toBe(key)
    await settle(page)
    await expect(page.getByTestId('long-before')).toBeFocused()
  }
})

test('focus that comes back shows a cell that the header covers @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl)
  await scrollTo(page, 3600)
  await focusInPlace(cell(page, 'item-104'))
  /** Leaves a part of the row in view, below the header. */
  const cover = async () => {
    await scrollTo(page, 103 * 36 + 20)
    expect((await readVisible(page))[0]?.key).toBe('item-104')
  }
  await cover()
  await page.keyboard.press('Tab')
  await expect(page.getByTestId('long-outside')).toBeFocused()
  await cover()
  await page.keyboard.press('Shift+Tab')
  await expect(cell(page, 'item-104')).toBeFocused()
  await settle(page)
  expect((await readFocus(page)).isVisible).toBe(true)

  await page.keyboard.press('Enter')
  await expect(cell(page, 'item-104').locator('input')).toBeFocused()
  await cover()
  await page.keyboard.press('Escape')
  await expect(cell(page, 'item-104')).toBeFocused()
  await settle(page)
  expect((await readFocus(page)).isVisible).toBe(true)

  // A dialog gives focus back after a press on its button.
  await cover()
  await page.getByTestId('long-outside').click()
  await cell(page, 'item-104').evaluate((element: HTMLElement) => {
    element.focus()
  })
  await settle(page)
  expect((await readFocus(page)).isVisible).toBe(true)

  // The window gets focus back while the reader is elsewhere.
  await scrollTo(page, 40_000)
  await cell(page, 'item-104').evaluate((element) => {
    element.dispatchEvent(new FocusEvent('focus'))
  })
  await settle(page)
  expect(await scroller(page).evaluate((element) => element.scrollTop)).toBe(
    40_000,
  )
})

test('an edit that sorts its row away keeps the place @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'count=2000&sorted')
  await scrollTo(page, 3600)
  const target = cell(page, 'item-105', 'estimate')
  await focusInPlace(target)
  const before = await readVisible(page)
  await page.keyboard.press('Enter')
  await target.locator('input').fill('39')
  await page.keyboard.press('Enter')
  await settle(page)
  await expect(target).toBeFocused()
  await expect(target).toHaveText('39')
  expect((await readVisible(page))[0]?.key).toBe(before[0]?.key)
})

test('a press does not scroll away from the pointer @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'ranges')
  await cell(page, 'item-3').click()
  await page.keyboard.press('Control+Shift+End')
  await page.getByTestId('long-outside').focus()
  await scrollTo(page, 40_000)
  const readTop = () => scroller(page).evaluate((element) => element.scrollTop)
  // Inside the range, whose active cell is far away.
  const visible = await readVisible(page)
  await cell(page, visible[3]?.key ?? '').click({ button: 'right' })
  await settle(page)
  expect(await readTop()).toBe(40_000)

  // A row that is taller than the viewport, and starts above it.
  await openGrid(page, playgroundUrl, 'measured')
  await cell(page, 'item-3').evaluate((element) => {
    element.style.blockSize = '1500px'
  })
  await settle(page)
  await scrollTo(page, 700)
  const box = await scroller(page).boundingBox()
  const owner = await cell(page, 'item-3').boundingBox()
  if (!box || !owner) throw new Error('The grid is not rendered')
  await page.mouse.click(owner.x + 10, box.y + box.height / 2)
  await expect(cell(page, 'item-3')).toBeFocused()
  await settle(page)
  expect(await readTop()).toBe(700)

  // A row that the lower edge cuts off, from outside and from another cell.
  await scrollTo(page, 3000)
  const [last, beforeLast] = (await readVisible(page)).reverse()
  const cut = await cell(page, last?.key ?? '').boundingBox()
  if (!beforeLast || !cut) throw new Error('The grid is not rendered')
  await scrollTo(page, 3000 - (box.y + box.height - cut.y) + 12)
  const top = await readTop()
  for (const from of [page.getByTestId('long-outside'), null]) {
    if (from) await from.focus()
    else await focusInPlace(cell(page, beforeLast.key))
    await page.mouse.click(cut.x + 10, box.y + box.height - 6)
    await expect(cell(page, last?.key ?? '')).toBeFocused()
    await settle(page)
    expect(await readTop()).toBe(top)
  }
})

test('the cell that takes over from a removed one in view is shown @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl)
  await focusInPlace(cell(page, 'item-3'))
  // The next row moves to the end in the same update.
  await page.evaluate(() => {
    const { longList } = window
    const keys = longList.keys()
    longList.setKeys([
      ...keys.filter((key) => key !== 'item-3' && key !== 'item-4'),
      'item-4',
    ])
  })
  await settle(page)
  const { cell: focused, isVisible } = await readFocus(page)
  expect(focused).toBe('item-4 owner')
  expect(isVisible).toBe(true)
})

test('rows that come while the grid is hidden or closed keep the place @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'measured')
  await page.evaluate(() =>
    window.longGrid.scrollToRow?.('item-2500', { align: 'start' }),
  )
  await settle(page)
  const before = await readVisible(page)
  const setDisplay = (display: string) =>
    scroller(page).evaluate((element, display) => {
      if (element.parentElement) element.parentElement.style.display = display
    }, display)
  await setDisplay('none')
  await settle(page)
  await page.evaluate(() => {
    const { longList } = window
    longList.setKeys([
      ...Array.from({ length: 30 }, (_, at) => `new-${String(at)}`),
      ...longList.keys(),
    ])
  })
  await settle(page)
  await setDisplay('')
  await settle(page)
  const expectSame = async () => {
    const after = await readVisible(page)
    expect(after[0]?.key).toBe(before[0]?.key)
    expect(
      Math.abs((after[0]?.top ?? 0) - (before[0]?.top ?? 99)),
    ).toBeLessThanOrEqual(1)
  }
  await expectSame()

  // The same in a pane that closes to no height.
  const setHeight = (height: string) =>
    scroller(page).evaluate((element, height) => {
      element.style.blockSize = height
    }, height)
  for (const heights of [['0px'], ['100px', '20px', '0px'], ['44px']]) {
    for (const height of heights) {
      await setHeight(height)
      await settle(page)
    }
    await page.evaluate((key) => {
      const { longList } = window
      longList.setKeys([key, ...longList.keys()])
    }, `newest-${heights.join()}`)
    await settle(page)
    await setHeight('')
    await settle(page)
    await expectSame()
  }
})

test('an error in a row that is not mounted is spoken, and can be reached', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'measured')
  await page.evaluate(() => {
    window.longGrid.setErrors([
      { rowId: 'item-800', columnId: 'owner', message: 'Not saved' },
    ])
  })
  await expect(page.locator('[data-part="status"]')).toHaveText('Not saved')
  await expect(cell(page, 'item-800')).toHaveCount(0)
  await page.evaluate(() => {
    window.longGrid.focusCell({ rowId: 'item-800', columnId: 'owner' })
  })
  await expect(cell(page, 'item-800')).toBeFocused()
  await expect(cell(page, 'item-800')).toHaveAccessibleDescription('Not saved')
})

test('a range covers rows that are not mounted @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'ranges')
  await cell(page, 'item-2').focus()
  await page.keyboard.press('Control+Shift+End')
  const read = () =>
    page.evaluate(() => {
      const { longGrid } = window
      return {
        rows: longGrid.getRange()?.length,
        lines: longGrid.getText()?.split(/\r?\n/).filter(Boolean).length,
      }
    })
  expect(await read()).toEqual({ rows: 9999, lines: 9999 })
  expect(await countRows(page)).toBeLessThan(40)
  expect(await readFocus(page)).toEqual({
    cell: 'item-10000 done',
    isVisible: true,
  })
  await scrollTo(page, 40_000)
  await expect(
    page.locator(`${grid} [data-key] [data-column-id="owner"]`).nth(3),
  ).toHaveAttribute('aria-selected', 'true')

  await page.keyboard.press('Shift+PageUp')
  expect((await read()).rows).toBeLessThan(9999)
  expect((await read()).rows).toBeGreaterThan(9900)
})

test('a drag past the edge selects rows that were not mounted @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'ranges')
  const from = await cell(page, 'item-2').boundingBox()
  const frame = await scroller(page).boundingBox()
  if (!from || !frame) throw new Error('The grid is not rendered')
  await page.mouse.move(from.x + 20, from.y + 10)
  await page.mouse.down()
  await page.mouse.move(from.x + 20, frame.y + frame.height + 30, { steps: 4 })
  await expect
    .poll(() => page.evaluate(() => window.longGrid.getRange()?.length ?? 0))
    .toBeGreaterThan(60)
  await page.mouse.up()
  const rows = await page.evaluate(() => window.longGrid.getRange())
  expect(rows?.[0]).toBe('item-2')
  expect(await readFocus(page)).toEqual({
    cell: `${String(rows?.at(-1))} owner`,
    isVisible: true,
  })
  await expect(cell(page, 'item-2')).toHaveCount(0)
})

test('pinned columns are measured against the element that scrolls', async ({
  page,
  playgroundUrl,
}) => {
  await openGrid(page, playgroundUrl, 'pins')
  const header = page.locator('[data-part="columnheader"][data-pinned]')
  await expect(header).toHaveCount(1)
  await cell(page, 'item-1', 'task').focus()
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft']) {
    await page.keyboard.press(key)
  }
  await page.keyboard.press('Control+End')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(cell(page, 'item-10000')).toBeFocused()
  const { left, right } = await page.locator(viewport).evaluate((element) => {
    const pinned = element.querySelector('[data-pinned]')
    const active = document.activeElement?.getBoundingClientRect()
    return {
      left: active?.left,
      right: pinned?.getBoundingClientRect().right,
    }
  })
  expect(left).toBeGreaterThanOrEqual((right ?? 0) - 1)

  await page.locator(viewport).evaluate((element) => {
    element.style.inlineSize = '400px'
  })
  await expect(header).toHaveCount(0)
})
