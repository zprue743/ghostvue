import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from './playground'

/*
 * Browser cases that every component with a long list has to pass
 * (docs/plans/shared-row-virtualization.md#contract-evidence). Every value is
 * read from the DOM. A second host calls `testLongList` with its own selectors
 * instead of copying the cases.
 *
 * The cases about roving focus are not here yet. They arrive with the first host
 * that has it.
 */

/**
 * What the page under test puts on `window.longList`. The cases change the data
 * through it, because a click would move focus.
 */
export interface LongListPage {
  /** Keys of the items that the cases may change, in order. */
  keys: () => readonly string[]
  /** Replaces those items. An unknown key adds an item. */
  setKeys: (keys: readonly string[]) => void
  /** Number of items in the whole list, including any that never change. */
  count: () => number
}

declare global {
  interface Window {
    longList: LongListPage
  }
}

export interface LongListHost {
  /** Start of the test titles, such as the component's name. */
  name: string
  /** Opens the page with `count` items and brings the list on screen. */
  open: (page: Page, playgroundUrl: string, count: number) => Promise<void>
  /** Selector of the scrolling element. */
  viewport: string
  /** Selector of a mounted item, inside `viewport`. */
  item: string
  /** Attribute of an item that holds its key. */
  keyAttribute: string
  /** Attribute with an item's position, such as `aria-posinset`. */
  positionAttribute: string
  /** Attribute with the number of items, such as `aria-setsize`. */
  countAttribute: string
  /** Selector of the element that holds `countAttribute`; the item if not set. */
  countElement?: string
  /** Items mounted past each edge. */
  overscan: number
  /** Items that the page itself always mounts beside the list. 0 if not set. */
  ownItems?: number
  /** Selector of the element with focus and `aria-activedescendant`. */
  keyTarget: string
  /** Key that makes the last item active. */
  lastKey: string
  /** Selector of a control outside the component. */
  outside: string
}

type Selectors = Omit<LongListHost, 'open' | 'name'>

interface VisibleItem {
  key: string
  /** From the top of the viewport, negative when clipped. */
  top: number
}

interface ListState {
  mounted: number
  /** Items that touch the viewport, even by a fraction of a pixel. */
  touching: number
  /** Items that a reader can see. */
  visible: VisibleItem[]
  positions: number[]
  /** Every different count found. */
  counts: number[]
  /** Items in the data. */
  size: number
}

/** Waits until the list has not changed for a few frames. */
async function settle(page: Page, host: Selectors): Promise<void> {
  await page.evaluate(
    ({ viewport, item }) =>
      new Promise<void>((resolve, reject) => {
        let last = ''
        let same = 0
        let frames = 0
        const check = (): void => {
          const element = document.querySelector(viewport)
          const now = element
            ? `${String(element.scrollTop)} ${[
                ...element.querySelectorAll(item),
              ]
                .map(({ id }) => id)
                .join()} ${String(element.getBoundingClientRect().height)}`
            : ''
          same = now === last ? same + 1 : 0
          last = now
          frames += 1
          if (same >= 4) resolve()
          else if (frames > 300) reject(new Error('The list never settles'))
          else requestAnimationFrame(check)
        }
        check()
      }),
    { viewport: host.viewport, item: host.item },
  )
}

async function readList(page: Page, host: Selectors): Promise<ListState> {
  await settle(page, host)
  return page.evaluate(
    ({
      viewport,
      item,
      keyAttribute,
      positionAttribute,
      countAttribute,
      countElement,
    }) => {
      const element = document.querySelector<HTMLElement>(viewport)
      if (!element) throw new Error(`Nothing matches ${viewport}`)
      const top = element.getBoundingClientRect().top + element.clientTop
      const items = [...element.querySelectorAll<HTMLElement>(item)]
      const counted = countElement
        ? [...document.querySelectorAll(countElement)]
        : items
      const boxes = items
        .map((node) => {
          const box = node.getBoundingClientRect()
          return {
            key: node.getAttribute(keyAttribute) ?? '',
            top: box.top - top,
            bottom: box.bottom - top,
          }
        })
        .filter((box) => box.bottom > 0 && box.top < element.clientHeight)
      return {
        mounted: items.length,
        touching: boxes.length,
        visible: boxes
          .filter(
            (box) => box.bottom > 0.5 && box.top < element.clientHeight - 0.5,
          )
          .map(({ key, top }) => ({ key, top })),
        positions: items.map((node) =>
          Number(node.getAttribute(positionAttribute)),
        ),
        counts: [
          ...new Set(
            counted.map((node) => Number(node.getAttribute(countAttribute))),
          ),
        ],
        size: window.longList.count(),
      }
    },
    {
      viewport: host.viewport,
      item: host.item,
      keyAttribute: host.keyAttribute,
      positionAttribute: host.positionAttribute,
      countAttribute: host.countAttribute,
      countElement: host.countElement,
    },
  )
}

/** Bounds and positions, which hold after every step. */
function expectSoundList(state: ListState, host: Selectors): void {
  expect(state.mounted).toBeGreaterThan(0)
  expect(state.mounted).toBeLessThanOrEqual(
    state.touching + 2 * host.overscan + 1 + (host.ownItems ?? 0),
  )
  expect(state.counts).toEqual([state.size])
  expect(state.positions).toEqual(
    [...new Set(state.positions)].sort((a, b) => a - b),
  )
  expect(state.positions[0]).toBeGreaterThanOrEqual(1)
  expect(state.positions.at(-1)).toBeLessThanOrEqual(state.size)
}

async function setKeys(page: Page, keys: readonly string[]): Promise<void> {
  await page.evaluate((next) => {
    window.longList.setKeys(next)
  }, keys)
}

function getKeys(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => window.longList.keys())
}

/** Scrolls so that the first visible item is clipped, unless at an edge. */
async function scrollTo(
  page: Page,
  host: Selectors,
  share: number,
): Promise<void> {
  await page.locator(host.viewport).evaluate((element, share) => {
    element.scrollTop =
      share * (element.scrollHeight - element.clientHeight) + (share && 7)
  }, share)
  await settle(page, host)
}

function clippedKey(state: ListState): string {
  const [first] = state.visible
  if (!first) throw new Error('Nothing is visible')
  return first.key
}

/** The first item visible before that is still there has not moved. */
function expectSamePlace(
  before: ListState,
  after: ListState,
  removed: readonly string[] = [],
): void {
  const survivor = before.visible.find(({ key }) => !removed.includes(key))
  const now = after.visible.find(({ key }) => key === survivor?.key)
  expect(now, `${String(survivor?.key)} is visible`).toBeDefined()
  expect(Math.abs((now?.top ?? 0) - (survivor?.top ?? 0))).toBeLessThanOrEqual(
    1,
  )
}

/** Counts the frames in which `aria-activedescendant` names no element. */
async function watchActiveDescendant(
  page: Page,
  host: Selectors,
): Promise<() => Promise<{ frames: number; missing: number }>> {
  const watcher = await page.evaluateHandle((selector) => {
    const seen = { frames: 0, missing: 0 }
    const check = (): void => {
      const id = document
        .querySelector(selector)
        ?.getAttribute('aria-activedescendant')
      seen.frames += 1
      if (id && !document.getElementById(id)) seen.missing += 1
      requestAnimationFrame(check)
    }
    check()
    return seen
  }, host.keyTarget)
  return () => watcher.evaluate(({ frames, missing }) => ({ frames, missing }))
}

/** Runs the shared cases for one component. */
export function testLongList(host: LongListHost): void {
  const title = (text: string): string => `${host.name}: ${text} @cross-browser`

  for (const count of [100, 10_000]) {
    test(
      title(`mounts a bounded part of ${String(count)} items`),
      async ({ page, playgroundUrl }) => {
        await host.open(page, playgroundUrl, count)
        // The active item is the one that may be mounted besides the window.
        await page.locator(host.keyTarget).press('ArrowDown')
        for (const share of [0, 0.3, 0.75, 1]) {
          await scrollTo(page, host, share)
          expectSoundList(await readList(page, host), host)
        }
      },
    )
  }

  test(
    title('keeps the place when items change'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 10_000)
      await scrollTo(page, host, 0.4)
      let before = await readList(page, host)
      const step = async (
        keys: readonly string[],
        removed: readonly string[] = [],
      ): Promise<void> => {
        await setKeys(page, keys)
        const after = await readList(page, host)
        expectSoundList(after, host)
        expectSamePlace(before, after, removed)
        before = after
      }

      await test.step('items added at the start', async () => {
        await step(['added-90001', 'added-90003', ...(await getKeys(page))])
      })
      await test.step('items removed above', async () => {
        await step((await getKeys(page)).slice(10))
      })
      await test.step('the first visible item removed', async () => {
        const first = clippedKey(before)
        await step(
          (await getKeys(page)).filter((key) => key !== first),
          [first],
        )
      })
      await test.step('the order reversed', async () => {
        await step([...(await getKeys(page))].reverse())
      })
      await test.step('items added at the end', async () => {
        await step([...(await getKeys(page)), 'added-90005', 'added-90006'])
      })
      await test.step('every visible item removed', async () => {
        const keys = await getKeys(page)
        const visible = before.visible.map(({ key }) => key)
        const next = keys[keys.indexOf(visible.at(-1) ?? '') + 1]
        await setKeys(
          page,
          keys.filter((key) => !visible.includes(key)),
        )
        const after = await readList(page, host)
        expectSoundList(after, host)
        // Looked up, because a part of a pixel of the item above can show.
        const top = after.visible.find(({ key }) => key === next)?.top
        expect(top, `${String(next)} is visible`).toBeDefined()
        expect(Math.abs(top ?? 0)).toBeLessThanOrEqual(1)
      })
    },
  )

  test(
    title('keeps the place when the window is resized'),
    async ({ page, playgroundUrl }) => {
      const size = page.viewportSize() ?? { width: 1280, height: 720 }
      await host.open(page, playgroundUrl, 10_000)
      await scrollTo(page, host, 0.4)
      const before = await readList(page, host)
      const { width, height } = size
      for (const next of [
        { width, height: Math.round(height * 0.6) },
        { width: Math.round(width * 0.5), height },
        { width, height },
      ]) {
        await page.setViewportSize(next)
        const after = await readList(page, host)
        expectSoundList(after, host)
        expect(clippedKey(after)).toBe(clippedKey(before))
        // An item that got shorter than its clipped part keeps 1px.
        const distance =
          (after.visible[0]?.top ?? 0) - (before.visible[0]?.top ?? 0)
        if (next.width === width)
          expect(Math.abs(distance)).toBeLessThanOrEqual(1)
        else expect(distance).toBeGreaterThanOrEqual(-1)
      }
    },
  )

  test(
    title('one key press reaches an item that is not mounted'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 10_000)
      const target = page.locator(host.keyTarget)
      const stop = await watchActiveDescendant(page, host)
      await target.press(host.lastKey)
      const state = await readList(page, host)
      expectSoundList(state, host)
      expect(state.positions.at(-1)).toBe(state.size)

      const activePosition = (): Promise<number> =>
        target.evaluate((element, position) => {
          const id = element.getAttribute('aria-activedescendant') ?? ''
          return Number(document.getElementById(id)?.getAttribute(position))
        }, host.positionAttribute)
      expect(await activePosition()).toBe(state.size)
      await target.press('ArrowUp')
      expect(await activePosition()).toBe(state.size - 1)

      // The active item stays mounted, and the next key starts from it.
      await scrollTo(page, host, 0)
      expectSoundList(await readList(page, host), host)
      expect(await activePosition()).toBe(state.size - 1)
      await target.press('ArrowUp')
      const back = await readList(page, host)
      expect(await activePosition()).toBe(state.size - 2)
      expect(back.positions.at(-1)).toBeGreaterThan(state.size - 5)

      const { frames, missing } = await stop()
      expect(frames).toBeGreaterThan(4)
      expect(missing).toBe(0)
    },
  )

  test(
    title('never takes focus from outside'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 100)
      await page.locator(host.keyTarget).press('ArrowDown')
      const outside = page.locator(host.outside)
      await outside.focus()
      for (const change of [
        (keys: readonly string[]) => keys.slice(3),
        (keys: readonly string[]) => ['added-90001', ...keys],
        () => [],
        () => ['added-90002', 'added-90003'],
      ]) {
        await setKeys(page, change(await getKeys(page)))
        await page.evaluate(
          () =>
            new Promise((resolve) => {
              requestAnimationFrame(() => requestAnimationFrame(resolve))
            }),
        )
        await expect(outside).toBeFocused()
      }
    },
  )
}
