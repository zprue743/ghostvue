import type { Page } from '@playwright/test'

import { testLongList } from '../support/long-list-cases'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * A chart with thousands of tasks
 * (docs/components/gantt-spec.md#gantt-additions-0-10-rows). The fixture page is
 * apps/playground/gantt-long-chart.html.
 */

/** What the fixture page offers beside `window.longList`. */
interface LongChart {
  setExpanded: (ids: readonly string[]) => void
  expanded: () => readonly string[]
  focusTask: (id: string) => boolean | undefined
}

declare global {
  interface Window {
    longChart: LongChart
  }
}

test.use({ viewport: { width: 1100, height: 700 } })

const grid = '[role="treegrid"]'
/** What scrolls: the rows and, beside them, a lane for each. */
const view = '[data-part="view"]'

async function openChart(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<void> {
  await page.goto(
    new URL(`/gantt-long-chart.html?${query}`, playgroundUrl).href,
  )
  await expect(page.locator(`${grid} [data-key]`).first()).toBeVisible()
}

testLongList({
  name: 'Gantt chart',
  open: (page, playgroundUrl, count) =>
    openChart(page, playgroundUrl, `count=${String(count)}`),
  openFlat: (page, playgroundUrl, count) =>
    openChart(page, playgroundUrl, `count=${String(count)}&flat`),
  viewport: view,
  item: '[data-part="row"]',
  keyAttribute: 'data-key',
  positionAttribute: 'aria-rowindex',
  countAttribute: 'aria-rowcount',
  countElement: grid,
  header: '[data-part="header"]',
  emptyStop: grid,
  overscan: 5,
  lastKey: 'End',
  outside: '[data-part="divider"]',
})

/** Waits for the frames that an update of the chart may need. */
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

async function scrollTo(page: Page, top: number): Promise<void> {
  await page.locator(view).evaluate((element, top) => {
    element.scrollTop = top
  }, top)
  await settle(page)
}

const row = (page: Page, key: string) =>
  page.locator(`${grid} [data-key="${key}"]`)

/** Rows in view below the header, with their distance from it. */
function readVisible(page: Page) {
  return page.locator(view).evaluate((element) => {
    const frame = element.getBoundingClientRect()
    const header =
      element.querySelector('[data-part="header"]')?.getBoundingClientRect()
        .bottom ?? 0
    return [
      ...element.querySelectorAll<HTMLElement>('[data-part="row"]'),
    ].flatMap((node) => {
      const box = node.getBoundingClientRect()
      // Engines snap the scroll position, so a pixel or two do not count.
      return box.bottom > header + 2 && box.top < frame.bottom - 2
        ? [{ key: node.dataset['key'] ?? '', top: box.top - header }]
        : []
    })
  })
}

/** The focused row, and whether all of it is in view below the header. */
function readFocus(page: Page) {
  return page.locator(view).evaluate((element) => {
    const node = document.activeElement as HTMLElement
    const header = element.querySelector('[data-part="header"]')
    const box = node.getBoundingClientRect()
    return {
      key: node.dataset['key'],
      isVisible:
        box.top >= (header?.getBoundingClientRect().bottom ?? 0) - 1 &&
        box.bottom <= element.getBoundingClientRect().bottom + 1,
    }
  })
}

test('the same keys lead to the same row as in a chart with every row @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const keys =
    'ArrowDown ArrowDown ArrowLeft ArrowLeft ArrowDown ArrowDown ArrowRight PageDown PageDown ArrowUp PageUp End ArrowUp PageUp PageUp PageUp PageDown Home ArrowRight ArrowRight End PageUp ArrowDown Home'.split(
      ' ',
    )
  const paths: (string | undefined)[][] = []
  for (const query of ['groups=8&whole', 'groups=8']) {
    await openChart(page, playgroundUrl, query)
    await page.locator(`${grid} [tabindex="0"]`).last().focus()
    const path: (string | undefined)[] = []
    for (const key of keys) {
      await page.keyboard.press(key)
      const { key: focused, isVisible } = await readFocus(page)
      expect(isVisible, `${String(focused)} after ${key}`).toBe(true)
      path.push(focused)
      await settle(page)
    }
    paths.push(path)
  }
  expect(paths[1]).toEqual(paths[0])
})

test('End and Home reach both ends of 5,000 tasks with one press each @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openChart(page, playgroundUrl, 'count=5000')
  await page.getByTestId('long-before').focus()
  await row(page, 'item-1').focus()
  await page.keyboard.press('End')
  expect(await readFocus(page)).toEqual({ key: 'item-5000', isVisible: true })
  const last = row(page, 'item-5000')
  await expect(last).toHaveAttribute('aria-rowindex', '5001')
  await expect(last).toHaveAttribute('aria-posinset', '5000')
  await expect(last).toHaveAttribute('aria-setsize', '5000')
  await expect(page.locator(grid)).toHaveAttribute('aria-rowcount', '5001')
  await page.keyboard.press('Home')
  expect(await readFocus(page)).toEqual({ key: 'item-1', isVisible: true })
  await settle(page)
  await expect(page.locator(`${grid} [tabindex="0"]`)).toHaveCount(1)
  await expect(row(page, 'item-1')).toHaveAttribute('tabindex', '0')
  await expect(last).toHaveCount(0)
})

test('a group that closes takes the place of its row in view @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openChart(page, playgroundUrl, 'groups=30')
  await page.getByTestId('long-outside').focus()
  const height = (await row(page, 'group-1').boundingBox())?.height ?? 0
  // The eighth task of the tenth group is the first row in view, clipped.
  await scrollTo(page, height * (9 * 21 + 8) + 9)
  const [first] = await readVisible(page)
  expect(first?.key).toBe('group-10-task-8')
  const setExpanded = (change: 'close' | 'open' | 'close above') =>
    page.evaluate((change) => {
      const { longChart } = window
      const group = change === 'close above' ? 'group-3' : 'group-10'
      const others = longChart.expanded().filter((id) => id !== group)
      longChart.setExpanded(change === 'open' ? [...others, group] : others)
    }, change)

  await setExpanded('close above')
  await settle(page)
  let [now] = await readVisible(page)
  expect(now?.key).toBe('group-10-task-8')
  expect(Math.abs((now?.top ?? 0) - (first?.top ?? 0))).toBeLessThanOrEqual(1)

  await setExpanded('close')
  await settle(page)
  ;[now] = await readVisible(page)
  expect(now?.key).toBe('group-10')
  expect(Math.abs((now?.top ?? 0) - (first?.top ?? 0))).toBeLessThanOrEqual(1)
  await expect(page.getByTestId('long-outside')).toBeFocused()

  await setExpanded('open')
  await settle(page)
  ;[now] = await readVisible(page)
  expect(now?.key).toBe('group-10')
})

test('closing the group of the focused row focuses the group @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openChart(page, playgroundUrl, 'groups=30')
  await row(page, 'group-1').focus()
  await page.keyboard.press('ArrowRight')
  for (let step = 0; step < 18; step += 1)
    await page.keyboard.press('ArrowDown')
  await settle(page)
  expect((await readFocus(page)).key).toBe('group-1-task-19')
  await expect(row(page, 'group-1')).toHaveCount(0)
  await page.evaluate(() => {
    const { longChart } = window
    longChart.setExpanded(longChart.expanded().filter((id) => id !== 'group-1'))
  })
  await settle(page)
  expect(await readFocus(page)).toEqual({ key: 'group-1', isVisible: true })
})

test('connectors cross rows whose tasks are not mounted, and meet their bars', async ({
  page,
  playgroundUrl,
}) => {
  await openChart(page, playgroundUrl)
  const connectors = page.locator(`${view} [data-part="connector"]`)
  // From 1 to 2, from 3 to 99 and from 1 to 9,999.
  await expect(connectors).toHaveCount(3)
  const height = (await row(page, 'item-1').boundingBox())?.height ?? 0
  await scrollTo(page, height * 50)
  await expect(row(page, 'item-3')).toHaveCount(0)
  await expect(row(page, 'item-99')).toHaveCount(0)
  // The first row is still mounted: it is the Tab stop.
  await expect(connectors).toHaveCount(3)
  await scrollTo(page, height * 4000)
  await expect(connectors).toHaveCount(3)
  const { ends, bars } = await page.locator(view).evaluate((element) => {
    const bar = (key: string) =>
      element
        .querySelector(`[data-key="${key}"] [data-part="bar"]`)
        ?.getBoundingClientRect()
    const line = [...element.querySelectorAll('[data-part="connector"]')]
      .at(-1)
      ?.getBoundingClientRect()
    const from = bar('item-4001')
    const to = bar('item-4002')
    return {
      ends: [line?.right, line?.top],
      bars: [from?.right, from && from.top + from.height / 2, to?.top],
    }
  })
  expect(Math.abs((ends[0] ?? 0) - (bars[0] ?? 99))).toBeLessThanOrEqual(1.5)
  expect(Math.abs((ends[1] ?? 0) - (bars[1] ?? 99))).toBeLessThanOrEqual(1.5)

  // The text names a task that is not mounted.
  await page.evaluate(() => window.longChart.focusTask('item-9999'))
  await settle(page)
  expect(await readFocus(page)).toEqual({ key: 'item-9999', isVisible: true })
  await expect(row(page, 'item-9999')).toHaveAccessibleDescription(
    /After Task item-1 finishes/,
  )
})

/*
 * A row that comes or goes beside another one makes Chromium work out the styles of
 * the whole chart again. Counting them is no help here: the chart is a size
 * container, and a trace does not count what such a container restyles.
 */
test('rows and lanes come and go in elements that stay in the page @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openChart(page, playgroundUrl)
  const wrappers = await page
    .locator(view)
    .evaluateHandle((element) => [
      ...element.querySelectorAll(
        '[data-part="treegrid"] > *, [data-part="bars"] > *',
      ),
    ])
  const height = (await row(page, 'item-1').boundingBox())?.height ?? 0
  for (const at of [1, 30, 4000]) {
    await scrollTo(page, height * at)
    await expect(row(page, `item-${String(at + 5)}`)).toBeInViewport()
    const { same, beside } = await page
      .locator(view)
      .evaluate((element, before) => {
        const now = element.querySelectorAll(
          '[data-part="treegrid"] > *, [data-part="bars"] > *',
        )
        const items = element.querySelectorAll(
          '[data-part="row"], [data-part="lane"]',
        )
        return {
          same:
            now.length === before.length &&
            before.every((wrapper, index) => wrapper === now[index]),
          beside: [...items].filter(
            (item) => item.parentElement?.childElementCount !== 1,
          ).length,
        }
      }, wrappers)
    expect(same).toBe(true)
    expect(beside).toBe(0)
  }
})

test('focusTask reaches every row that is not collapsed @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openChart(page, playgroundUrl, 'groups=100')
  const focusTask = (id: string) =>
    page.evaluate((id) => window.longChart.focusTask(id), id)
  for (const id of ['item-150', 'group-50-task-3', 'group-1']) {
    expect(await focusTask(id)).toBe(true)
    expect(await readFocus(page)).toEqual({ key: id, isVisible: true })
    await settle(page)
    expect(await readFocus(page)).toEqual({ key: id, isVisible: true })
  }
  await page.evaluate(() => {
    window.longChart.setExpanded([])
  })
  expect(await focusTask('group-50-task-3')).toBe(false)
  expect(await focusTask('nothing')).toBe(false)
  await settle(page)
  expect((await readFocus(page)).key).toBe('group-1')
})

test('a row that is dragged or edited stays mounted while the chart scrolls', async ({
  page,
  playgroundUrl,
}) => {
  await openChart(page, playgroundUrl)
  const log = page.getByTestId('long-log').getByRole('listitem')
  const from = row(page, 'item-2')
  await from.hover()
  const handle = await page
    .locator('[data-part="lane"][data-key="item-2"] [data-part="link-finish"]')
    .boundingBox()
  const frame = await page.locator(view).boundingBox()
  if (!handle || !frame) throw new Error('The chart is not rendered')
  await page.mouse.move(handle.x + 12, handle.y + 12)
  await page.mouse.down()
  // The bottom edge scrolls the chart under the pointer. After 600 pixels, item-2
  // is out of view by more rows than the overscan.
  await page.mouse.move(handle.x + 60, frame.y + frame.height - 8, {
    steps: 5,
  })
  await expect
    .poll(() => page.locator(view).evaluate((element) => element.scrollTop))
    .toBeGreaterThan(600)
  await expect(from).toHaveCount(1)
  await expect(from).toBeFocused()
  // The middle of the chart stops the scrolling. The target is a row near it that
  // has dates.
  await page.mouse.move(handle.x + 60, frame.y + frame.height / 2)
  await settle(page)
  const middle = await page.locator(view).evaluate((element) => {
    const { top, height } = element.getBoundingClientRect()
    for (const bar of element.querySelectorAll('[data-part="bar"]')) {
      const box = bar.closest('[data-key]')?.getBoundingClientRect()
      if (box && box.top > top + height / 2) return box.top + box.height / 2
    }
    throw new Error('No task with dates below the middle')
  })
  await page.mouse.move(handle.x + 60, middle)
  const target = page.locator(`${grid} [data-link-target]`)
  await expect(target).toHaveCount(1)
  const id = await target.getAttribute('data-key')
  expect(Number(id?.split('-')[1])).toBeGreaterThan(10)
  await expect(page.locator(`${view} [data-part="link-preview"]`)).toHaveCount(
    1,
  )
  await page.mouse.up()
  await expect(log).toHaveText(new RegExp(`^link item-2 .* ${String(id)}$`))

  // An open editor is on a row that is out of view after a scroll.
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  const editor = page.getByRole('dialog', { name: 'Edit dates: Task item-1' })
  await expect(editor).toBeVisible()
  await scrollTo(page, 40_000)
  await expect(row(page, 'item-1')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(editor).toBeHidden()
  await expect(row(page, 'item-1')).toBeFocused()
})
