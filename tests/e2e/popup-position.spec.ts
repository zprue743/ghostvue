import type { Locator, Page } from '@playwright/test'

import { waitForAnimationsToSettle } from '../support/animations'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Every popup that hangs from a trigger opens at the same distance, on the
 * edge of its kind (docs/standards/public-api.md#convention-popup-position).
 * The fixture (apps/playground/popup-position.html) shows one popup at a time.
 */

const DISTANCE = 6
/** How far the focus ring reaches from a trigger. */
const RING = 4

type Side = 'top' | 'bottom'
type Dir = 'ltr' | 'rtl'

interface Popup {
  kind: string
  edge: 'start' | 'center'
  side?: Side
  open: (page: Page) => Promise<void>
  anchor?: string
}

const ANCHOR = '[data-anchor]'
const press = (key: string) => (page: Page) => page.locator(ANCHOR).press(key)
const click = (page: Page) => page.locator(ANCHOR).click()
const hover = (page: Page) => page.locator(ANCHOR).hover()

/** The themed content parts in the table of the convention. */
const parts: Popup[] = [
  { kind: 'select', edge: 'start', open: click },
  { kind: 'combobox', edge: 'start', open: press('ArrowDown') },
  { kind: 'tree-select', edge: 'start', open: click },
  { kind: 'dropdown-menu', edge: 'start', open: click },
  { kind: 'menubar', edge: 'start', open: click },
  {
    kind: 'date-picker',
    edge: 'start',
    open: (page) => page.locator('[data-opener]').click(),
  },
  { kind: 'time-picker', edge: 'start', open: press('ArrowDown') },
  { kind: 'color-picker', edge: 'start', open: click },
  { kind: 'mention', edge: 'start', open: press('@') },
  { kind: 'popover', edge: 'center', open: click },
  { kind: 'hover-card', edge: 'center', open: hover },
  { kind: 'tooltip', edge: 'center', side: 'top', open: hover },
]

/** Components that draw both the trigger and the popup. */
const builtIn: Popup[] = [
  {
    kind: 'breadcrumb',
    edge: 'start',
    anchor: 'button.ghost-breadcrumb-ellipsis',
    open: (page) => page.locator('button.ghost-breadcrumb-ellipsis').click(),
  },
  {
    kind: 'citation',
    edge: 'center',
    anchor: '.popup-position a',
    open: (page) => page.locator('.popup-position a').hover(),
  },
]

function popupOf(kind: string): Popup {
  const popup = [...parts, ...builtIn].find((entry) => entry.kind === kind)
  if (!popup) throw new Error(`No popup ${kind}`)
  return popup
}

async function openPopup(
  page: Page,
  playgroundUrl: string,
  popup: Popup,
  query: Record<string, string> = {},
): Promise<Locator> {
  const url = new URL('/popup-position.html', playgroundUrl)
  url.search = new URLSearchParams({ kind: popup.kind, ...query }).toString()
  await page.goto(url.href)
  await popup.open(page)
  const content = page.locator('[data-placement]')
  await expect(content).toBeVisible()
  await waitForAnimationsToSettle(page, '[data-placement]')
  return content
}

/**
 * The boxes of the popup and its anchor. A mention hangs from the character
 * that opened it, which is the first one of the field's text here.
 */
async function measure(anchor: Locator, content: Locator, isText = false) {
  const box = (locator: Locator) =>
    locator.evaluate((node) => {
      const { top, right, bottom, left } = node.getBoundingClientRect()
      return { top, right, bottom, left }
    })
  const from = await box(anchor)
  if (isText) {
    const inset = await anchor.evaluate((node) => {
      const style = getComputedStyle(node)
      const size = (...names: string[]) =>
        names.reduce((sum, name) => {
          return sum + parseFloat(style.getPropertyValue(name))
        }, 0)
      return {
        left: size('border-left-width', 'padding-left'),
        right: size('border-right-width', 'padding-right'),
      }
    })
    from.left += inset.left
    from.right -= inset.right
  }
  return { from, to: await box(content) }
}

function expectPosition(
  { from, to }: Awaited<ReturnType<typeof measure>>,
  { edge, kind }: Pick<Popup, 'edge' | 'kind'>,
  side: Side,
  dir: Dir,
) {
  // The height of a mention's character is not the height of its field.
  if (kind !== 'mention') {
    const distance =
      side === 'top' ? from.top - to.bottom : to.top - from.bottom
    expect(distance).toBeCloseTo(DISTANCE, 0)
  }
  if (edge === 'center') {
    expect(Math.abs(to.left + to.right - from.left - from.right)).toBeLessThan(
      3,
    )
  } else if (dir === 'rtl') {
    expect(Math.abs(to.right - from.right)).toBeLessThan(1.5)
  } else {
    expect(Math.abs(to.left - from.left)).toBeLessThan(1.5)
  }
}

for (const popup of [...parts, ...builtIn]) {
  test.describe(`${popup.kind} popup`, () => {
    const { anchor = ANCHOR, kind, side = 'bottom' } = popup
    const isText = kind === 'mention'

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`opens 6px from its trigger on its ${popup.edge} edge, also after a flip, in ${dir}`, async ({
        page,
        playgroundUrl,
      }) => {
        const trigger = page.locator(anchor)
        const content = await openPopup(page, playgroundUrl, popup, { dir })
        const natural = await measure(trigger, content, isText)
        expect(await content.getAttribute('data-placement')).toContain(side)
        // The edge shows only when the two widths differ.
        expect(natural.to.right - natural.to.left).toBeGreaterThan(
          natural.from.right - natural.from.left + 8,
        )
        expectPosition(natural, popup, side, dir)

        const other = side === 'top' ? 'bottom' : 'top'
        await openPopup(page, playgroundUrl, popup, { dir, at: side })
        await expect(content).toHaveAttribute(
          'data-placement',
          new RegExp(`^${other}`),
        )
        expectPosition(
          await measure(trigger, content, isText),
          popup,
          other,
          dir,
        )
      })
    }
  })
}

/** The components with an editor that draws lists and calendars itself. */
const editors = [
  {
    name: 'board move dialog',
    path: '/board-recipe.html',
    open: async (page: Page) => {
      await page
        .getByRole('button', { name: /^Move to…/ })
        .first()
        .click()
      await page.getByRole('dialog').getByRole('combobox').first().click()
    },
    anchor: '[role="dialog"] .ghost-select-trigger',
  },
  {
    name: 'query builder list',
    path: '/query-builder-recipe.html',
    open: (page: Page) => page.getByRole('combobox').first().click(),
    anchor: '[role="combobox"]',
  },
  {
    name: 'query builder calendar',
    path: '/query-builder-recipe.html?dates',
    open: (page: Page) =>
      page.locator('.ghost-date-picker-trigger').first().click(),
    anchor: '.ghost-input-group:has(> .ghost-date-picker-input)',
  },
  {
    name: 'Gantt editor calendar',
    path: '/gantt-recipe.html',
    open: async (page: Page) => {
      await page
        .getByRole('button', { name: /^Edit dates/ })
        .first()
        .click()
      await page.locator('[data-gantt-field="start"] button').click()
    },
    anchor: '[data-gantt-field="start"] .ghost-input-group',
  },
  {
    name: 'Scheduler editor calendar',
    path: '/scheduler-recipe.html',
    open: async (page: Page) => {
      await page
        .getByRole('button', { name: /^Reschedule/ })
        .first()
        .click()
      await page.getByRole('button', { name: 'Choose date' }).click()
    },
    anchor: '[role="dialog"] .ghost-input-group',
  },
]

for (const { anchor, name, open, path } of editors) {
  test(`the ${name} opens 6px from its field on the start edge`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(new URL(path, playgroundUrl).href)
    await open(page)
    const content = page.locator('[data-placement]')
    await expect(content).toBeVisible()
    await waitForAnimationsToSettle(page, '[data-placement]')
    const placement = (await content.getAttribute('data-placement')) ?? ''
    expect(placement).toMatch(/-start$/)
    expectPosition(
      await measure(page.locator(anchor).first(), content),
      { edge: 'start', kind: name },
      placement.startsWith('top') ? 'top' : 'bottom',
      'ltr',
    )
  })
}

test('a mention list is 6px further away than one with no distance', async ({
  page,
  playgroundUrl,
}) => {
  const mention = popupOf('mention')
  for (const at of ['middle', 'bottom']) {
    const top = async (query: Record<string, string>) => {
      const content = await openPopup(page, playgroundUrl, mention, {
        at,
        ...query,
      })
      return (await content.boundingBox())?.y ?? Number.NaN
    }
    const moved = (await top({})) - (await top({ offset: '0' }))
    expect(Math.abs(moved)).toBeCloseTo(DISTANCE, 0)
  }
})

for (const kind of ['hover-card', 'tooltip', 'citation']) {
  test(`the ${kind} stays open while the pointer crosses the distance slowly`, async ({
    page,
    playgroundUrl,
  }) => {
    const popup = popupOf(kind)
    const content = await openPopup(page, playgroundUrl, popup)
    const { from, to } = await measure(
      page.locator(popup.anchor ?? ANCHOR),
      content,
    )
    const x = (from.left + from.right) / 2
    const [start, end] =
      popup.side === 'top'
        ? [from.top + 1, to.bottom - 2]
        : [from.bottom - 1, to.top + 2]
    const steps = Math.abs(end - start)
    for (let step = 0; step <= steps; step += 1) {
      await page.mouse.move(x, start + Math.sign(end - start) * step)
      await page.waitForTimeout(20)
    }
    // Longer than the 300ms after which a popup that lost the pointer closes.
    await page.waitForTimeout(500)
    await expect(content).toBeVisible()
  })
}

test('the focus ring of a trigger does not reach its popup', async ({
  page,
  playgroundUrl,
}) => {
  // The field, or the button, keeps the focus while these are open.
  for (const kind of ['combobox', 'tooltip']) {
    const popup = popupOf(kind)
    await openPopup(page, playgroundUrl, {
      ...popup,
      open: async () => {
        await page.keyboard.press('Tab')
        if (kind === 'combobox') await page.keyboard.press('ArrowDown')
      },
    })
    const trigger = page.locator(ANCHOR)
    await expect(trigger).toBeFocused()
    const reach = await trigger.evaluate((node) => {
      const { outlineOffset, outlineStyle, outlineWidth } =
        getComputedStyle(node)
      return outlineStyle === 'none'
        ? 0
        : parseFloat(outlineOffset) + parseFloat(outlineWidth)
    })
    expect(reach).toBeGreaterThan(0)
    expect(reach).toBeLessThanOrEqual(RING)
  }
})

// A combobox keeps the focus on its field while the list is open.
test('an open list stays clear of the focus ring of its trigger @visual', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 720, height: 320 })
  await openPopup(page, playgroundUrl, {
    ...popupOf('combobox'),
    open: async () => {
      await page.keyboard.press('Tab')
      await page.keyboard.press('ArrowDown')
    },
  })
  await expect(page.locator(ANCHOR)).toBeFocused()
  await expect(page).toHaveScreenshot('popup-position-focus-ring.png')
})
