import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from './playground'

/*
 * Browser cases that every component with a long list has to pass
 * (docs/plans/shared-row-virtualization.md#contract-evidence). Every value is
 * read from the DOM. A second host calls `testLongList` with its own selectors
 * instead of copying the cases.
 *
 * A host either keeps focus in one element and names the active item with
 * `aria-activedescendant` (`keyTarget`), or moves focus between its items. Hosts
 * of the second kind leave `keyTarget` out and get the cases about roving focus.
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
  /** Opens the same page with nothing that scrolls, until the test adds it. */
  openFlat: (page: Page, playgroundUrl: string, count: number) => Promise<void>
  /** Selector of the scrolling element. */
  viewport: string
  /** Selector of a mounted item, inside `viewport`. */
  item: string
  /**
   * Selector of what takes focus inside an item, for items that do not take it
   * themselves, such as the rows of a grid.
   */
  stop?: string
  /**
   * Selector of the element that takes focus while there are no items; the
   * viewport if not set.
   */
  emptyStop?: string
  /** Attribute of an item that holds its key. */
  keyAttribute: string
  /** Attribute with an item's position, such as `aria-posinset`. */
  positionAttribute: string
  /** Attribute with the number of items, such as `aria-setsize`. */
  countAttribute: string
  /** Selector of the element that holds `countAttribute`; the item if not set. */
  countElement?: string
  /**
   * Selector of a header row that stays at the top, inside `viewport`. It covers
   * the items under it, and positions and counts include it.
   */
  header?: string
  /** Items mounted past each edge. */
  overscan: number
  /** Items that the page itself always mounts beside the list. 0 if not set. */
  ownItems?: number
  /**
   * Selector of the element with focus and `aria-activedescendant`. Not set for
   * a list with roving focus.
   */
  keyTarget?: string
  /** Key that makes the last item active. */
  lastKey: string
  /** Selector of a control outside the list, the next one after it. */
  outside: string
}

type Selectors = Omit<LongListHost, 'open' | 'openFlat' | 'name'>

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
  /** Keys of the Tab stops, and an empty one for the list itself. */
  tabStops: string[]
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
      stop,
      emptyStop,
      keyAttribute,
      positionAttribute,
      countAttribute,
      countElement,
      header,
    }) => {
      const element = document.querySelector<HTMLElement>(viewport)
      if (!element) throw new Error(`Nothing matches ${viewport}`)
      const inset = header
        ? (element.querySelector<HTMLElement>(header)?.offsetHeight ?? 0)
        : 0
      const headerRows = header ? 1 : 0
      const top =
        element.getBoundingClientRect().top + element.clientTop + inset
      const height = element.clientHeight - inset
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
        .filter((box) => box.bottom > 0 && box.top < height)
      return {
        mounted: items.length,
        touching: boxes.length,
        visible: boxes
          .filter((box) => box.bottom > 0.5 && box.top < height - 0.5)
          .map(({ key, top }) => ({ key, top })),
        positions: items.map(
          (node) => Number(node.getAttribute(positionAttribute)) - headerRows,
        ),
        counts: [
          ...new Set(
            counted.map(
              (node) => Number(node.getAttribute(countAttribute)) - headerRows,
            ),
          ),
        ],
        size: window.longList.count(),
        tabStops: [
          (emptyStop ? document.querySelector(emptyStop) : null) ?? element,
          ...items,
        ].flatMap((node, at) =>
          (at > 0 && stop ? [...node.querySelectorAll(stop)] : [node])
            .filter((target) => target.getAttribute('tabindex') === '0')
            .map(() => node.getAttribute(keyAttribute) ?? ''),
        ),
      }
    },
    {
      viewport: host.viewport,
      item: host.item,
      stop: host.stop,
      emptyStop: host.emptyStop,
      keyAttribute: host.keyAttribute,
      positionAttribute: host.positionAttribute,
      countAttribute: host.countAttribute,
      countElement: host.countElement,
      header: host.header,
    },
  )
}

/** Bounds and positions, which hold after every step. */
function expectSoundList(state: ListState, host: Selectors): void {
  if (!host.keyTarget) expect(state.tabStops).toHaveLength(1)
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

/**
 * Counts the frames in which `aria-activedescendant` names no element, or in
 * which roving focus has fallen to the page.
 */
async function watchActiveItem(
  page: Page,
  host: Selectors,
): Promise<() => Promise<{ frames: number; missing: number }>> {
  const watcher = await page.evaluateHandle((selector) => {
    const seen = { frames: 0, missing: 0 }
    const check = (): void => {
      const id = selector
        ? document
            .querySelector(selector)
            ?.getAttribute('aria-activedescendant')
        : undefined
      seen.frames += 1
      if (
        selector
          ? id && !document.getElementById(id)
          : document.activeElement === document.body
      ) {
        seen.missing += 1
      }
      requestAnimationFrame(check)
    }
    check()
    return seen
  }, host.keyTarget)
  return () => watcher.evaluate(({ frames, missing }) => ({ frames, missing }))
}

/**
 * Moves focus without scrolling. After an ordinary `focus()`, WebKit scrolls to
 * the element a moment later, which undoes a scroll from code in between.
 */
export function focusInPlace(locator: Locator): Promise<void> {
  return locator.evaluate((element: HTMLElement) => {
    element.focus({ preventScroll: true })
  })
}

/** Brings focus to the active item, or to the element that names it. */
async function enter(page: Page, host: Selectors): Promise<void> {
  await focusInPlace(
    // The first one: a control of the component may follow the list.
    page.locator(host.keyTarget ?? `${host.viewport} [tabindex="0"]`).first(),
  )
}

/** Presses a key without moving focus first, as `locator.press` would. */
async function press(page: Page, key: string): Promise<void> {
  await page.keyboard.press(key)
}

/** Key and position of the active item. */
function readActive(
  page: Page,
  host: Selectors,
): Promise<{ key: string; position: number }> {
  return page.evaluate(
    ({ keyTarget, item: itemSelector, stop, ...host }) => {
      const { keyAttribute, positionAttribute, header } = host
      const id = keyTarget
        ? document
            .querySelector(keyTarget)
            ?.getAttribute('aria-activedescendant')
        : undefined
      const item = keyTarget
        ? document.getElementById(id ?? '')
        : stop
          ? document.activeElement?.closest(itemSelector)
          : document.activeElement
      return {
        key: item?.getAttribute(keyAttribute) ?? '',
        position:
          Number(item?.getAttribute(positionAttribute)) - (header ? 1 : 0),
      }
    },
    {
      keyTarget: host.keyTarget,
      item: host.item,
      stop: host.stop,
      keyAttribute: host.keyAttribute,
      positionAttribute: host.positionAttribute,
      header: host.header,
    },
  )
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
        await enter(page, host)
        await press(page, 'ArrowDown')
        for (const share of [0, 0.3, 0.75, 1]) {
          await scrollTo(page, host, share)
          expectSoundList(await readList(page, host), host)
        }
      },
    )
  }

  test(
    title('finds a scrolling element that gets its style after the list'),
    async ({ page, playgroundUrl }) => {
      await host.openFlat(page, playgroundUrl, 1000)
      const items = page.locator(`${host.viewport} ${host.item}`)
      await expect(items).toHaveCount(
        await page.evaluate(() => window.longList.count()),
      )
      await page.addStyleTag({
        content: `${host.viewport} { max-block-size: 300px !important; overflow: auto !important; }`,
      })
      await enter(page, host)
      for (const share of [0, 0.5, 1]) {
        await scrollTo(page, host, share)
        expectSoundList(await readList(page, host), host)
      }
      const before = await readList(page, host)
      const keys = await getKeys(page)
      await setKeys(page, keys.slice(10))
      const after = await readList(page, host)
      expectSoundList(after, host)
      expectSamePlace(before, after)
    },
  )

  /*
   * A list in a container query needs this in WebKit, which cuts the scroll
   * position while the rows change. The Gantt recipe has such a query.
   */
  test(
    title('a jump to either end stays there'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 10_000)
      for (const share of [1, 0, 1]) {
        await scrollTo(page, host, share)
        expectSoundList(await readList(page, host), host)
        // Items that are measured on the way can leave a small distance.
        const distance = await page
          .locator(host.viewport)
          .evaluate((element, share) => {
            const { scrollTop, scrollHeight, clientHeight } = element
            const end = share * (scrollHeight - clientHeight)
            return Math.abs(end - scrollTop) / clientHeight
          }, share)
        expect(distance).toBeLessThan(0.5)
      }
    },
  )

  test(
    title('scrolling back moves the items as far as the reader scrolls'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 10_000)
      await scrollTo(page, host, 0.6)
      // Items that are mounted above may have another height than assumed.
      for (let step = 0; step < 8; step += 1) {
        const { visible } = await readList(page, host)
        await page.locator(host.viewport).evaluate((element) => {
          element.scrollTop -= 40
        })
        const after = await readList(page, host)
        const first = visible.find(({ top }) => top >= 0)
        const now = after.visible.find(({ key }) => key === first?.key)
        expect(Math.abs((now?.top ?? 0) - (first?.top ?? 0) - 40)).toBeLessThan(
          1.5,
        )
      }
    },
  )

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
    title('new items after none start at the top'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 2000)
      await setKeys(page, [])
      await settle(page, host)
      const keys = Array.from(
        { length: 1500 },
        (_, at) => `added-${String(at + 1)}`,
      )
      await setKeys(page, keys)
      const state = await readList(page, host)
      expectSoundList(state, host)
      // Items of the page itself can come first.
      expect(state.visible.map(({ key }) => key)).toContain(keys[0])
      expect(
        await page
          .locator(host.viewport)
          .evaluate((element) => element.scrollTop),
      ).toBe(0)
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
      await enter(page, host)
      const stop = await watchActiveItem(page, host)
      await press(page, host.lastKey)
      const state = await readList(page, host)
      expectSoundList(state, host)
      expect(state.positions.at(-1)).toBe(state.size)

      const activePosition = async (): Promise<number> =>
        (await readActive(page, host)).position
      expect(await activePosition()).toBe(state.size)
      await press(page, 'ArrowUp')
      expect(await activePosition()).toBe(state.size - 1)

      // The active item stays mounted, and the next key starts from it.
      await scrollTo(page, host, 0)
      expectSoundList(await readList(page, host), host)
      expect(await activePosition()).toBe(state.size - 1)
      await press(page, 'ArrowUp')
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
      await enter(page, host)
      await press(page, 'ArrowDown')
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
        if (!host.keyTarget) {
          expect((await readList(page, host)).tabStops).toHaveLength(1)
        }
      }
    },
  )

  if (!host.keyTarget) testRovingFocus(host, title)
}

/** Rules 3 and 7 of the contract, for a list with one moving Tab stop. */
function testRovingFocus(
  host: LongListHost,
  title: (text: string) => string,
): void {
  const remove = async (
    page: Page,
    removed: readonly string[],
  ): Promise<void> => {
    await setKeys(
      page,
      (await getKeys(page)).filter((key) => !removed.includes(key)),
    )
  }
  const activeKey = async (page: Page): Promise<string> =>
    (await readActive(page, host)).key
  /** Focuses the first item that is all in view, a few rows into the list. */
  const enterMiddle = async (page: Page): Promise<string> => {
    await scrollTo(page, host, 0.4)
    const { visible } = await readList(page, host)
    const key = visible[1]?.key ?? ''
    const item = page.locator(
      `${host.viewport} ${host.item}[${host.keyAttribute}="${key}"]`,
    )
    await focusInPlace(host.stop ? item.locator(host.stop).first() : item)
    expect(await activeKey(page)).toBe(key)
    return key
  }
  const keyAfter = async (
    page: Page,
    key: string,
    by: number,
  ): Promise<string> => {
    const keys = await getKeys(page)
    return keys[keys.indexOf(key) + by] ?? ''
  }

  test(
    title('focus moves on when the focused item is removed'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 10_000)
      const focused = await enterMiddle(page)
      const before = await readList(page, host)
      const next = await keyAfter(page, focused, 2)
      const afterNext = await keyAfter(page, focused, 3)
      const stop = await watchActiveItem(page, host)

      await remove(page, [focused, await keyAfter(page, focused, 1)])
      const after = await readList(page, host)
      expectSoundList(after, host)
      expectSamePlace(before, after, [focused])
      expect(await activeKey(page)).toBe(next)
      await press(page, 'ArrowDown')
      expect(await activeKey(page)).toBe(afterNext)

      // The last items have only the one before them.
      await press(page, host.lastKey)
      const keys = await getKeys(page)
      await remove(page, keys.slice(-40))
      expect(await activeKey(page)).toBe(keys.at(-41))
      const end = await readList(page, host)
      expectSoundList(end, host)
      expect(end.visible.map(({ key }) => key)).toContain(keys.at(-41))
      expect((await stop()).missing).toBe(0)
    },
  )

  test(
    title('removing a focused item out of view does not scroll'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 10_000)
      const focused = await enterMiddle(page)
      const next = await keyAfter(page, focused, 1)
      await scrollTo(page, host, 0.8)
      const before = await readList(page, host)
      expectSoundList(before, host)
      expect(await activeKey(page)).toBe(focused)

      await remove(page, [focused])
      const after = await readList(page, host)
      expectSoundList(after, host)
      expectSamePlace(before, after)
      expect(await activeKey(page)).toBe(next)
      // The next key starts there and brings it into view.
      await press(page, 'ArrowUp')
      const active = await activeKey(page)
      expect(await keyAfter(page, active, 1)).toBe(next)
      const { visible } = await readList(page, host)
      expect(visible.map(({ key }) => key)).toContain(active)
    },
  )

  test(
    title('Tab reaches a stop that is out of view'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 10_000)
      const focused = await enterMiddle(page)
      const next = await keyAfter(page, focused, 1)
      await page.locator(host.outside).focus()
      await scrollTo(page, host, 0.8)
      const before = await readList(page, host)
      await remove(page, [focused])
      const after = await readList(page, host)
      expectSoundList(after, host)
      expectSamePlace(before, after)
      expect(after.tabStops).toEqual([next])
      await expect(page.locator(host.outside)).toBeFocused()

      await press(page, 'Shift+Tab')
      expect(await activeKey(page)).toBe(next)
      const back = await readList(page, host)
      expectSoundList(back, host)
      expect(back.visible.map(({ key }) => key)).toContain(next)
      await press(page, 'Tab')
      await expect(page.locator(host.outside)).toBeFocused()
    },
  )

  test(
    title('an emptied list keeps focus until new items arrive'),
    async ({ page, playgroundUrl }) => {
      await host.open(page, playgroundUrl, 10_000)
      await enterMiddle(page)
      await setKeys(page, [])
      await expect(page.locator(host.emptyStop ?? host.viewport)).toBeFocused()
      expect((await readList(page, host)).tabStops).toEqual([''])

      const keys = Array.from(
        { length: 200 },
        (_, at) => `added-${String(90_001 + at)}`,
      )
      await setKeys(page, keys)
      const state = await readList(page, host)
      expectSoundList(state, host)
      expect(state.visible[0]?.key).toBe(keys[0])
      // `clientTop` rounds a border of half a pixel.
      expect(Math.abs(state.visible[0]?.top ?? 1)).toBeLessThanOrEqual(0.5)
      expect(await activeKey(page)).toBe(keys[0])
      await press(page, 'ArrowDown')
      expect(await activeKey(page)).toBe(keys[1])

      // Every item is replaced at once.
      await scrollTo(page, host, 0.5)
      await setKeys(page, ['added-1', 'added-2', 'added-3'])
      expect(await activeKey(page)).toBe('added-1')
    },
  )

  test(title('a moved item keeps focus'), async ({ page, playgroundUrl }) => {
    await host.open(page, playgroundUrl, 10_000)
    const focused = await enterMiddle(page)
    const rest = (await getKeys(page)).filter((key) => key !== focused)
    for (const at of [9000, 0, 5000]) {
      await setKeys(page, [...rest.slice(0, at), focused, ...rest.slice(at)])
      const state = await readList(page, host)
      expectSoundList(state, host)
      expect(await readActive(page, host)).toEqual({
        key: focused,
        position: at + 1,
      })
    }
  })
}
