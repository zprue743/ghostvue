import type { Page } from '@playwright/test'

import { focusInPlace, testLongList } from '../support/long-list-cases'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * A tree with thousands of items (tree spec, "Very long trees"). The fixture page
 * is apps/playground/tree-long-list.html.
 */

interface Item {
  readonly value: string
  readonly label: string
  readonly children?: readonly Item[]
  readonly hasChildren?: boolean
  readonly loading?: boolean
}

declare global {
  interface Window {
    longTree: {
      setItems: (items: readonly Item[]) => void
      items: () => readonly Item[]
      setOpen: (values: string[]) => void
      open: () => readonly string[]
      scrollToItem: (value: string) => boolean | undefined
      focus: () => void
    }
  }
}

test.use({ viewport: { width: 900, height: 700 } })

const tree = '[data-testid="long-tree"]'

async function openTree(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<void> {
  await page.goto(new URL(`/tree-long-list.html?${query}`, playgroundUrl).href)
  await expect(page.locator(`${tree} [role="treeitem"]`).first()).toBeVisible()
}

testLongList({
  name: 'tree',
  open: (page, playgroundUrl, count) =>
    openTree(page, playgroundUrl, `count=${String(count)}`),
  openFlat: (page, playgroundUrl, count) =>
    openTree(page, playgroundUrl, `count=${String(count)}&flat`),
  viewport: tree,
  item: '[role="treeitem"]',
  keyAttribute: 'data-ghost-tree-value',
  positionAttribute: 'aria-posinset',
  countAttribute: 'aria-setsize',
  overscan: 5,
  lastKey: 'End',
  outside: '[data-testid="long-outside"]',
})

/** The focused item, and how much of its row is in view. */
function readFocus(page: Page, within = tree) {
  return page.evaluate((selector) => {
    const item = document.activeElement
    const list = document.querySelector(selector)
    const value = item?.getAttribute('data-ghost-tree-value') ?? null
    if (!item || !list || value === null) return { value, isVisible: false }
    // An ordinary branch is as tall as everything in it.
    const row = item.querySelector('[data-part="trigger"]') ?? item
    const box = row.getBoundingClientRect()
    const frame = list.getBoundingClientRect()
    return {
      value,
      isVisible: box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1,
    }
  }, within)
}

/** Distance of a row from the top of the tree. */
function readTop(page: Page, value: string): Promise<number> {
  return page.locator(tree).evaluate((list, value) => {
    const row = list.querySelector(`[data-ghost-tree-value="${value}"]`)
    return row
      ? row.getBoundingClientRect().top - list.getBoundingClientRect().top
      : NaN
  }, value)
}

const item = (page: Page, value: string) =>
  page.locator(`${tree} [data-ghost-tree-value="${value}"]`)

/**
 * Values of the rows in view, from top to bottom. Engines snap the scroll
 * position to whole pixels, so a pixel or two of a row do not count.
 */
function readVisible(page: Page): Promise<string[]> {
  return page.locator(tree).evaluate((list) => {
    const frame = list.getBoundingClientRect()
    return [...list.querySelectorAll('[role="treeitem"]')]
      .filter((row) => {
        const box = row.getBoundingClientRect()
        return box.bottom > frame.top + 2 && box.top < frame.bottom - 2
      })
      .map((row) => row.getAttribute('data-ghost-tree-value') ?? '')
  })
}

/** Waits for the frame that an update of the list may need. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        let frames = 0
        const next = (): void => {
          frames += 1
          if (frames > 4) resolve(undefined)
          else requestAnimationFrame(next)
        }
        next()
      }),
  )
}

async function scrollTo(page: Page, top: number): Promise<void> {
  await page.locator(tree).evaluate((list, top) => {
    list.scrollTop = top
  }, top)
  await settle(page)
}

const KEYS =
  'ArrowDown ArrowRight ArrowDown ArrowRight ArrowRight ArrowDown ArrowUp End ArrowUp ArrowUp Home ArrowRight ArrowRight ArrowRight ArrowDown ArrowDown ArrowLeft ArrowLeft ArrowLeft ArrowLeft Home * ArrowDown End ArrowUp ArrowLeft ArrowLeft ArrowUp ArrowUp ArrowLeft Enter d ArrowRight ArrowRight End r'.split(
    ' ',
  )

for (const open of ['', 'apps', 'apps,web,locked,docs']) {
  test(`the same keys lead to the same item as in a nested tree, open: ${open || 'none'} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    await openTree(page, playgroundUrl, `pair&open=${open}`)
    const steps: Record<string, string[]> = {}
    for (const name of ['nested-tree', 'long-tree']) {
      const root = page.getByTestId(name)
      await root.locator('[tabindex="0"]').focus()
      const seen: string[] = []
      for (const key of KEYS) {
        // A new letter must not join the one before it.
        if (key.length === 1 && key !== '*') await page.waitForTimeout(550)
        await page.keyboard.press(key)
        const { value, isVisible } = await readFocus(
          page,
          `[data-testid="${name}"]`,
        )
        // An ordinary tree scrolls to the item with everything in it.
        if (name === 'long-tree') {
          expect(isVisible, `${String(value)} is in view`).toBe(true)
        }
        const { expanded, selected, level } = await root
          .locator(':focus')
          .evaluate((node) => ({
            expanded: node.ariaExpanded,
            selected: node.ariaSelected,
            level: (node as HTMLElement).dataset['level'],
          }))
        seen.push([key, value, level, expanded, selected].map(String).join(' '))
      }
      steps[name] = seen
    }
    expect(steps['long-tree']).toEqual(steps['nested-tree'])
  })
}

test('level, position and count follow the data @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'folders&open=small,big')
  for (const top of [0, 60_000, 1e7]) {
    await scrollTo(page, top)
    const { rows, expected } = await page.locator(tree).evaluate((list) => {
      const expected: Record<string, string> = {}
      const read = (items: readonly Item[], level: number): void => {
        items.forEach(({ value, children }, at) => {
          expected[value] =
            `${String(level)} ${String(at + 1)}/${String(items.length)}`
          read(children ?? [], level + 1)
        })
      }
      read(window.longTree.items(), 1)
      const rows = [...list.querySelectorAll('[role="treeitem"]')].map(
        (row) => [
          row.getAttribute('data-ghost-tree-value') ?? '',
          `${String(row.ariaLevel)} ${String(row.ariaPosInSet)}/${String(row.ariaSetSize)}`,
        ],
      )
      return { rows, expected }
    })
    expect(rows.length).toBeGreaterThan(10)
    for (const [value = '', place] of rows) expect(place).toBe(expected[value])
  }
  await expect(page.locator(`${tree} [role="group"]`)).toHaveCount(0)
  await expect(page.locator(`${tree} [aria-controls]`)).toHaveCount(0)
})

test('typing a label focuses a row 5,000 rows away @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'folders&open=big')
  await item(page, 'small').focus()
  await page.keyboard.press('z')
  expect(await readFocus(page)).toEqual({ value: 'zebra', isVisible: true })
  await settle(page)
  expect(await readFocus(page)).toEqual({ value: 'zebra', isVisible: true })
})

test('closing a long branch with the keyboard focuses the branch @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'folders&open=big')
  await item(page, 'big').focus()
  await page.keyboard.press('ArrowRight')
  expect((await readFocus(page)).value).toBe('big-1')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await settle(page)
  expect(await readFocus(page)).toEqual({ value: 'big', isVisible: true })
  await expect(item(page, 'big')).toHaveAttribute('aria-expanded', 'false')
  expect(await readVisible(page)).toContain('file-1')
})

test('closing a long branch with a pointer or from code focuses the branch @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'folders&open=big')
  await item(page, 'big').focus()
  await page.keyboard.press('ArrowRight')
  await item(page, 'big').click()
  await settle(page)
  expect(await readFocus(page)).toEqual({ value: 'big', isVisible: true })

  // From the middle, where the branch is not mounted.
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await scrollTo(page, 60_000)
  const [, second = ''] = await readVisible(page)
  await item(page, second).click()
  await expect(item(page, 'big')).toHaveCount(0)
  await page.evaluate(() => {
    window.longTree.setOpen([])
  })
  await settle(page)
  expect(await readFocus(page)).toEqual({ value: 'big', isVisible: true })
  const visible = await readVisible(page)
  expect(visible[0]).toBe('big')
  expect(visible.length).toBeGreaterThan(5)
})

test('a branch that closes takes the place of the row in view @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'folders&open=big')
  await page.getByTestId('long-outside').focus()
  // 200 files stay after the branch, so the end of the tree does not limit it.
  await scrollTo(page, 60_000)
  // Clipped by less than the height of the branch's own row.
  const [first = ''] = await readVisible(page)
  await scrollTo(page, 60_000 + Math.round(await readTop(page, first)) + 9)
  const top = await readTop(page, first)
  await page.evaluate(() => {
    window.longTree.setOpen(['small'])
  })
  await settle(page)
  expect((await readVisible(page))[0]).toBe('big')
  expect(Math.abs((await readTop(page, 'big')) - top)).toBeLessThanOrEqual(1)
  await expect(page.getByTestId('long-outside')).toBeFocused()
})

test('opening a branch and loading children leave the rows in place @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'folders&open=later')
  await scrollTo(page, 2000)
  const [, second = ''] = await readVisible(page)
  const top = await readTop(page, second)
  const expectSame = async (): Promise<void> => {
    await settle(page)
    expect(Math.abs((await readTop(page, second)) - top)).toBeLessThanOrEqual(1)
  }
  await page.evaluate(() => {
    const { longTree } = window
    longTree.setItems(
      longTree
        .items()
        .map((entry) =>
          entry.value === 'later' ? { ...entry, loading: true } : entry,
        ),
    )
  })
  await expectSame()
  await page.evaluate(() => {
    const { longTree } = window
    longTree.setItems(
      longTree.items().map((entry) =>
        entry.value === 'later'
          ? {
              value: 'later',
              label: 'Later',
              children: Array.from({ length: 500 }, (_, at) => ({
                value: `later-${String(at)}`,
                label: `Later ${String(at)}`,
              })),
            }
          : entry,
      ),
    )
  })
  await expectSame()
  await page.evaluate(() => {
    window.longTree.setOpen(['later', 'big', 'small'])
  })
  await expectSame()
  await page.evaluate(() => {
    window.longTree.setOpen(['later'])
  })
  await expectSame()
})

test('scrollToItem shows a row far away and moves no focus @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'folders&open=big')
  await focusInPlace(item(page, 'small'))
  const scrollToItem = async (value: string) => {
    const result = await page.evaluate(
      (value) => window.longTree.scrollToItem(value),
      value,
    )
    await settle(page)
    return result
  }
  const last = async () => (await readVisible(page)).at(-1)

  expect(await scrollToItem('big-4900')).toBe(true)
  expect(await last()).toBe('big-4900')
  expect((await readFocus(page)).value).toBe('small')
  // Back up, the least distance puts the row at the top.
  expect(await scrollToItem('big-300')).toBe(true)
  expect((await readVisible(page))[0]).toBe('big-300')
  const top = await page.locator(tree).evaluate((list) => list.scrollTop)
  expect(await scrollToItem('big-302')).toBe(true)
  expect(await page.locator(tree).evaluate((list) => list.scrollTop)).toBe(top)

  // In a closed branch, or unknown.
  expect(await scrollToItem('small-1')).toBe(false)
  expect(await scrollToItem('nothing')).toBe(false)
  expect(await page.locator(tree).evaluate((list) => list.scrollTop)).toBe(top)
})

test('a chosen row far down is the Tab stop, and Tab shows it @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'folders&open=big&selected=big-4000')
  await settle(page)
  expect((await readVisible(page))[0]).toBe('small')
  await expect(page.locator(`${tree} [tabindex="0"]`)).toHaveAttribute(
    'data-ghost-tree-value',
    'big-4000',
  )
  await page.getByTestId('long-before').focus()
  await page.keyboard.press('Tab')
  await settle(page)
  expect(await readFocus(page)).toEqual({ value: 'big-4000', isVisible: true })

  // focus() from code does the same.
  await page.getByTestId('long-outside').focus()
  await scrollTo(page, 0)
  await page.evaluate(() => {
    window.longTree.focus()
  })
  await settle(page)
  expect(await readFocus(page)).toEqual({ value: 'big-4000', isVisible: true })
})

test('without a scrolling element every row is mounted', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'count=300&flat')
  await expect(page.getByRole('treeitem')).toHaveCount(300)
  await item(page, 'item-1').focus()
  await page.keyboard.press('End')
  await expect(item(page, 'item-300')).toBeFocused()
  await expect(item(page, 'item-300')).toBeInViewport({ ratio: 1 })
})

test('without a scrolling element scrollToItem scrolls the page @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'count=300&flat')
  await focusInPlace(item(page, 'item-1'))
  for (const value of ['item-250', 'item-20']) {
    const result = await page.evaluate(
      (value) => window.longTree.scrollToItem(value),
      value,
    )
    expect(result).toBe(true)
    // Engines snap the scroll position to whole pixels.
    await expect(item(page, value)).toBeInViewport({ ratio: 0.95 })
    await expect(item(page, 'item-1')).toBeFocused()
  }

  // The style that makes the tree scroll arrives after the call.
  await page.addStyleTag({
    content: `${tree} { max-block-size: 300px; overflow: auto; }`,
  })
  await settle(page)
  expect(await readVisible(page)).toContain('item-20')
  await expect(page.getByRole('treeitem')).not.toHaveCount(300)
})

test('a closer scrolling element takes over @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openTree(page, playgroundUrl, 'count=1000&flat')
  await page.addStyleTag({
    content: '.field { block-size: 500px; overflow: auto; }',
  })
  await expect(page.getByRole('treeitem')).not.toHaveCount(1000)
  await page.addStyleTag({
    content: `${tree} { max-block-size: 300px; overflow: auto; }`,
  })
  await settle(page)
  for (const value of ['item-900', 'item-500']) {
    await page.evaluate((value) => {
      window.longTree.scrollToItem(value)
    }, value)
    await settle(page)
    expect(await readVisible(page)).toContain(value)
  }
  await page.locator(tree).evaluate((list) => {
    list.scrollTop = list.scrollHeight
  })
  await settle(page)
  expect((await readVisible(page)).at(-1)).toBe('item-1000')
})
