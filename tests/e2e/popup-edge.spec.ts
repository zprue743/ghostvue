import type { Locator, Page } from '@playwright/test'

import { waitForAnimationsToSettle } from '../support/animations'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * A popup without room beside its trigger stays 8px away from the edge of the
 * window (docs/standards/public-api.md#convention-popup-edge). The fixture
 * (apps/playground/popup-position.html) shows one popup at a time, here on a
 * phone and with its trigger at an edge.
 */

const EDGE = 8
const PHONE = { width: 375, height: 667 }

test.use({ viewport: PHONE })

type Dir = 'ltr' | 'rtl'
type Open = (page: Page) => Promise<void>

const ANCHOR = '[data-anchor]'
const press =
  (key: string): Open =>
  (page) =>
    page.locator(ANCHOR).press(key)
const click: Open = (page) => page.locator(ANCHOR).click()
const hover: Open = (page) => page.locator(ANCHOR).hover()

const popups: Record<string, Open> = {
  select: click,
  combobox: press('ArrowDown'),
  'tree-select': click,
  'dropdown-menu': click,
  submenu: async (page) => {
    await click(page)
    await page.getByRole('menuitem', { name: 'More' }).press('Enter')
  },
  menubar: click,
  'date-picker': (page) => page.locator('[data-opener]').click(),
  'time-picker': press('ArrowDown'),
  'color-picker': click,
  mention: press('@'),
  popover: click,
  'hover-card': hover,
  tooltip: hover,
  breadcrumb: (page) =>
    page.locator('button.ghost-breadcrumb-ellipsis').click(),
  citation: (page) => page.locator('.popup-position a').hover(),
}

const rightClick =
  (x: number, y: number): Open =>
  (page) =>
    page.mouse.click(x, y, { button: 'right' })

async function openPopup(
  page: Page,
  playgroundUrl: string,
  kind: string,
  query: Record<string, string> = {},
  open = popups[kind],
): Promise<Locator> {
  if (!open) throw new Error(`No popup ${kind}`)
  const url = new URL('/popup-position.html', playgroundUrl)
  url.search = new URLSearchParams({ kind, ...query }).toString()
  await page.goto(url.href)
  await expect(page.locator('.popup-position')).toBeAttached()
  await open(page)
  // A submenu is inside its menu.
  const content = page.locator('[data-placement]').last()
  await expect(content).toBeVisible()
  if (kind === 'submenu') {
    await expect(content).toHaveAttribute('data-part', 'sub-content')
  }
  await waitForAnimationsToSettle(page, '[data-placement]')
  return content
}

/** The room between the popup and each edge of the window. */
function room(content: Locator) {
  return content.evaluate((node) => {
    const { bottom, left, right, top } = node.getBoundingClientRect()
    const { clientHeight, clientWidth } = document.documentElement
    return {
      bottom: clientHeight - bottom,
      left,
      right: clientWidth - right,
      top,
    }
  })
}

for (const kind of Object.keys(popups)) {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`the ${kind} popup stays 8px from both sides of a phone, in ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      for (const at of ['start', 'end']) {
        const content = await openPopup(page, playgroundUrl, kind, { at, dir })
        const { left, right } = await room(content)
        expect(Math.min(left, right), at).toBeGreaterThanOrEqual(EDGE - 0.5)
      }
    })
  }
}

// Not in menus, whose labels never wrap, or where the content is no text.
const wraps = Object.keys(popups).filter(
  (kind) => !/menu|breadcrumb|date|color/.test(kind),
)

test('a long text wraps before a popup reaches the sides', async ({
  page,
  playgroundUrl,
}) => {
  const text = 'A sentence that takes several lines on a phone. '.repeat(4)
  for (const kind of wraps) {
    const content = await openPopup(page, playgroundUrl, kind, {
      at: 'start',
      text,
    })
    const { left, right } = await room(content)
    expect(Math.min(left, right), kind).toBeGreaterThanOrEqual(EDGE - 0.5)
  }
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(`a menu keeps its start edge when its trigger touches the window, in ${dir}`, async ({
    page,
    playgroundUrl,
  }) => {
    const [start, end] =
      dir === 'ltr'
        ? (['left', 'right'] as const)
        : (['right', 'left'] as const)
    const content = await openPopup(page, playgroundUrl, 'dropdown-menu', {
      anchor: '320',
      at: 'start',
      dir,
      text: 'Copy',
    })
    await expect(content).toHaveAttribute('data-placement', 'bottom-start')
    const sides = await room(content)
    expect(sides[start]).toBeCloseTo(EDGE, 0)
    // Shorter than its trigger, so `bottom-end` would have room.
    expect(sides[end]).toBeGreaterThan(PHONE.width - 320 + EDGE)
  })
}

test('a popup too wide for both gaps shares what is left', async ({
  page,
  playgroundUrl,
}) => {
  for (const [popup, gap] of [
    [375, 0],
    [365, 5],
  ] as const) {
    for (const at of ['start', 'end']) {
      const content = await openPopup(page, playgroundUrl, 'popover', {
        at,
        popup: String(popup),
      })
      const { left, right } = await room(content)
      expect(left, `${String(popup)} at ${at}`).toBeCloseTo(gap, 0)
      expect(right, `${String(popup)} at ${at}`).toBeCloseTo(gap, 0)
    }
  }
})

test('a popup flips when it would end within 8px of the window', async ({
  page,
  playgroundUrl,
}) => {
  await openPopup(page, playgroundUrl, 'popover')
  const anchor = page.locator(ANCHOR)
  const content = page.locator('[data-placement]')
  for (const [left, side] of [
    [EDGE + 1, 'bottom'],
    [EDGE - 3, 'top'],
  ] as const) {
    // So high that `left` pixels are free below the open popup.
    const height = await content.evaluate((node: HTMLElement, free) => {
      const top = document
        .querySelector('[data-anchor]')
        ?.getBoundingClientRect()
      if (!top) throw new Error('No trigger')
      return Math.round(top.height + 6 + node.offsetHeight + free)
    }, left)
    await page
      .locator('.popup-position')
      .evaluate((node: HTMLElement, value) => {
        node.style.insetBlock = `auto ${String(value)}px`
        const trigger = node.querySelector<HTMLElement>('[data-anchor]')
        node.style.marginBlockEnd = `-${String(trigger?.offsetHeight ?? 0)}px`
      }, height)
    await expect(content).toHaveAttribute('data-placement', side)
    await expect(anchor).toBeVisible()
  }
})

test('a context menu stays 8px from every edge, and off the pointer', async ({
  page,
  playgroundUrl,
}) => {
  for (const dir of ['ltr', 'rtl'] as Dir[]) {
    for (const x of [2, PHONE.width - 3]) {
      for (const y of [2, PHONE.height - 3]) {
        const content = await openPopup(
          page,
          playgroundUrl,
          'context-menu',
          { dir },
          rightClick(x, y),
        )
        const name = `${dir} ${String(x)},${String(y)}`
        const sides = await room(content)
        for (const side of Object.values(sides)) {
          expect(side, name).toBeGreaterThanOrEqual(EDGE - 0.5)
        }
        // Releasing the button must not choose the item below it.
        expect(
          await page.evaluate(
            ([left, top]) =>
              document.elementFromPoint(left, top)?.closest('[role="menu"]') ===
              null,
            [x, y] as const,
          ),
          name,
        ).toBe(true)
      }
    }
  }
})

test('an app turns the gap off, or sets its own', async ({
  page,
  playgroundUrl,
}) => {
  for (const [shift, gap] of [
    ['{"padding":0}', 0],
    ['{"padding":20}', 20],
  ] as const) {
    const content = await openPopup(page, playgroundUrl, 'hover-card', {
      at: 'start',
      shift,
    })
    expect((await room(content)).left, shift).toBeCloseTo(gap, 0)
  }
  // Centered on a trigger at the edge, so half of the card is outside.
  const content = await openPopup(page, playgroundUrl, 'hover-card', {
    at: 'start',
    shift: 'false',
  })
  expect((await room(content)).left).toBeLessThan(0)
})
