import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'
import {
  expectQuietButton,
  expectQuietButtonDefers,
} from '../support/recipe-buttons'

/*
 * Evidence for the opt-in board recipe
 * (docs/components/board-spec.md#board-recipe-evidence). The fixture page
 * (apps/playground/board-recipe.html) renders the triage board on a
 * `.ghost-theme` body with `@ghostvue/themes/recipes/board.css` and no
 * consumer CSS. Done starts empty and Upgrade Vue cannot move; moves stay
 * outstanding until the test settles them, so `showStates` leaves Add CSV
 * export pending and Fix login with a failed move, and `openRejectedDialog`
 * shows a rejection and an info notice inside the open Move to… dialog.
 *
 * The fixture leaves `pointerDrag` at its default (on), so the drag tests
 * drag Crash on save with the real mouse and hold the button while they
 * measure or capture: before Refactor auth in To do (no notice), to the end
 * of In progress (a warning notice) and to the empty Done (an info notice).
 * Every drag ends with Escape, so it requests nothing.
 */

type Density = 'compact' | 'comfortable' | 'spacious'
type Mode = 'light' | 'dark'

interface Host {
  theme?: 'default' | 'calm' | 'vibrant' | 'mono'
  density?: Density
  mode?: Mode
  dir?: 'rtl'
  recipe?: 'manual'
  /** Column IDs, comma separated; also gives every column a toggle. */
  collapsed?: string
  /** Any value adds a field and a button below the cards of each column. */
  footer?: string
}

async function openRecipe(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<Locator> {
  const url = new URL('/board-recipe.html', playgroundUrl)
  for (const key of [
    'theme',
    'density',
    'mode',
    'dir',
    'recipe',
    'collapsed',
    'footer',
  ] as const) {
    const value = host[key]
    if (value) url.searchParams.set(key, value)
  }
  await page.goto(url.href)
  const region = page.getByRole('region', {
    name: 'Triage board',
    exact: true,
  })
  await expect(region).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return region
}

const moveTo = (scope: Locator, title: string) =>
  scope.getByRole('button', { name: `Move to… ${title}`, exact: true })
const card = (scope: Locator, id: string) =>
  scope.locator(`[data-card-id="${id}"]`)
const dialog = (page: Page) => page.getByRole('dialog')
const columnField = (page: Page) =>
  dialog(page).getByRole('combobox', { name: 'Column' })
const confirmButton = (page: Page) =>
  dialog(page).locator('[data-board-part="move-confirm"]')
const cancelButton = (page: Page) =>
  dialog(page).locator('[data-board-part="move-cancel"]')
const moveError = (page: Page) =>
  dialog(page).locator('[data-board-part="move-error"]')
const moveNotice = (page: Page) =>
  dialog(page).locator('[data-board-part="move-notice"]')

/** Answers the fixture's outstanding request for one card with a rejection. */
async function reject(page: Page, cardId: string): Promise<void> {
  const settled = await page.evaluate((id) => {
    const hook: unknown = Reflect.get(window, 'boardRecipe')
    if (typeof hook !== 'object' || hook === null) return false
    const settle: unknown = Reflect.get(hook, 'settle')
    if (typeof settle !== 'function') return false
    const settled: unknown = Reflect.apply(settle, hook, [
      id,
      { status: 'rejected', message: 'The server refused this move.' },
    ])
    return settled === true
  }, cardId)
  expect(settled).toBe(true)
}

/** Opens Move to… on a card, chooses a column and presses Move. */
async function requestMoveTo(
  page: Page,
  region: Locator,
  title: string,
  column: string,
): Promise<void> {
  await moveTo(region, title).click()
  await expect(dialog(page)).toBeVisible()
  // Chosen from the keyboard, as the board's own browser tests do.
  await columnField(page).focus()
  await page.keyboard.press('Enter')
  const list = page.getByRole('listbox')
  await expect(list).toBeVisible()
  const option = list.getByRole('option', { name: column, exact: true })
  await page.keyboard.press('Home')
  for (let step = 0; step < 4; step += 1) {
    if (await option.evaluate((element) => element === document.activeElement))
      break
    await page.keyboard.press('ArrowDown')
  }
  await expect(option).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(list).toBeHidden()
  await confirmButton(page).click()
}

/** Leaves Add CSV export pending and Fix login with a failed move. */
async function showStates(page: Page, region: Locator): Promise<void> {
  await requestMoveTo(page, region, 'Add CSV export', 'To do')
  await cancelButton(page).click()
  await expect(dialog(page)).toBeHidden()
  await expect(card(region, 'csv')).toHaveAttribute('data-pending', '')

  await requestMoveTo(page, region, 'Fix login', 'Done')
  await cancelButton(page).click()
  await expect(dialog(page)).toBeHidden()
  await reject(page, 'login')
  await expect(card(region, 'login')).toHaveAttribute('data-move-error', '')
  await expect(card(region, 'login')).not.toHaveAttribute('data-pending', '')
  // Move focus off the cards, so no focus ring is in the screenshots.
  await page.locator('h1').click()
  // Opening Move to… on Fix login scrolled a narrow region toward To do;
  // return it to its start edge so Triage and the pending card show whole.
  await scrollToStart(region)
}

/** Scrolls the region to its inline-start edge (0 in LTR and RTL). */
async function scrollToStart(region: Locator): Promise<void> {
  await region.evaluate((element) => {
    element.scrollLeft = 0
  })
}

/** Opens Move to… on Crash on save and rejects its move to Done in place. */
async function openRejectedDialog(page: Page, region: Locator): Promise<void> {
  await requestMoveTo(page, region, 'Crash on save', 'Done')
  await reject(page, 'crash')
  await expect(moveError(page)).toHaveText('The server refused this move.')
  await expect(moveNotice(page)).toHaveAttribute('data-tone', 'info')
}

const paintProperties = [
  'background-color',
  'background-image',
  'border-top-color',
  'border-inline-start-color',
  'box-shadow',
  'color',
] as const

async function paint(target: Locator): Promise<Record<string, string>> {
  // Read settled values: the confirm button fades its color back in after
  // the loading state ends.
  await target.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  )
  return target.evaluate((element, properties) => {
    const style = getComputedStyle(element)
    return Object.fromEntries(
      properties.map((name) => [name, style.getPropertyValue(name)]),
    )
  }, paintProperties)
}

/**
 * sRGB contrast of an element's color (or the color `property` names)
 * against its background color, or against `background` for an element with
 * a transparent fill.
 */
async function contrast(
  target: Locator,
  background?: string,
  property = 'color',
): Promise<number> {
  return target.evaluate(
    (element, { behind, property }) => {
      const style = getComputedStyle(element)
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('No 2D canvas context')
      const luminance = (color: string): number => {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
        const channel = (value: number) => {
          const c = value / 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        }
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
      }
      const fg = luminance(style.getPropertyValue(property))
      const bg = luminance(behind ?? style.backgroundColor)
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
    },
    { behind: background ?? null, property },
  )
}

// ---- Pointer drag -----------------------------------------------------------------

type DragTarget = 'before' | 'end' | 'empty'

const dragTargets: readonly DragTarget[] = ['before', 'end', 'empty']

const columnOf = (scope: Locator, id: string) =>
  scope.locator(`[data-part="column"][data-column-id="${id}"]`)

async function box(target: Locator) {
  const value = await target.boundingBox()
  if (!value) throw new Error('No bounding box')
  return value
}

async function isRtl(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.dir === 'rtl')
}

/**
 * A point near a card corner at its inline end, clear of the Move to… button
 * at the inline start: near the bottom when the drop point is above the card,
 * so the dragged card stays clear of the insertion line, else near the top.
 */
async function gripOf(page: Page, target: Locator, edge: 'top' | 'bottom') {
  const { x, y, width, height } = await box(target)
  return {
    x: (await isRtl(page)) ? x + 12 : x + width - 12,
    y: edge === 'top' ? y + 6 : y + height - 6,
  }
}

/** The pressed point of the dragged card is under the pointer. */
async function expectUnderPointer(
  dragged: Locator,
  offset: { x: number; y: number },
  pointer: { x: number; y: number },
): Promise<void> {
  await expect
    .poll(async () => {
      const now = await box(dragged)
      return [
        Math.round(now.x + offset.x - pointer.x),
        Math.round(now.y + offset.y - pointer.y),
      ]
    })
    .toEqual([0, 0])
}

/**
 * Drags Crash on save from Triage to `target` with the mouse and leaves the
 * button held. A narrow region shows one column at a time, so the drag
 * scrolls the target column to the region's middle, as an app or a wheel
 * may, and then moves the pointer there in one step: never through the
 * 32 px edge zones, so edge auto-scroll never runs and captures are stable.
 */
async function dragCrashTo(
  page: Page,
  region: Locator,
  target: DragTarget,
): Promise<{ x: number; y: number }> {
  await scrollToStart(region)
  const dragged = card(region, 'crash')
  const start = await box(dragged)
  const grip = await gripOf(
    page,
    dragged,
    target === 'before' ? 'bottom' : 'top',
  )
  await page.mouse.move(grip.x, grip.y)
  await page.mouse.down()
  await page.mouse.move(grip.x + 3, grip.y + 3)
  await page.mouse.move(grip.x + 6, grip.y + 6)
  await expect(dragged).toHaveAttribute('data-dragging', '')

  const columnId =
    target === 'before' ? 'todo' : target === 'end' ? 'doing' : 'done'
  const column = columnOf(region, columnId)
  await column.evaluate((element) => {
    element.scrollIntoView({ block: 'nearest', inline: 'center' })
  })
  const rtl = await isRtl(page)
  const area = await box(column)
  // Inside the column, a card width's reach from its inline end.
  const x = rtl ? area.x + 24 : area.x + area.width - 24
  let y: number
  if (target === 'before') {
    // Just past Update docs' midpoint: before Refactor auth.
    const previous = await box(card(region, 'docs'))
    y = previous.y + previous.height / 2 + 4
  } else if (target === 'end') {
    // Below Upgrade Vue, the last card of In progress.
    const last = await box(card(region, 'vue'))
    y = last.y + last.height + 24
  } else {
    const empty = await box(column.locator('[data-part="column-empty"]'))
    y = empty.y + empty.height + 24
  }
  const pointer = { x, y }
  await page.mouse.move(pointer.x, pointer.y)
  await expect(column).toHaveAttribute('data-drop-target', '')
  if (target === 'before') {
    await expect(card(region, 'auth')).toHaveAttribute('data-drop-before', '')
  } else {
    await expect(column).toHaveAttribute('data-drop-end', '')
  }
  await expectUnderPointer(
    dragged,
    { x: grip.x - start.x, y: grip.y - start.y },
    pointer,
  )
  return pointer
}

/** Cancels the held drag; the release then requests nothing. */
async function endDrag(page: Page, region: Locator): Promise<void> {
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(
    region.locator('[data-dragging], [data-drop-target], [data-drop-before]'),
  ).toHaveCount(0)
  await expect(card(region, 'crash')).not.toHaveAttribute('data-pending', '')
}

/** Computed values of `properties` on an element or one of its pseudo-elements. */
async function computed(
  target: Locator,
  properties: readonly string[],
  pseudo?: '::before' | '::after',
): Promise<Record<string, string>> {
  return target.evaluate(
    (element, args) => {
      const style = getComputedStyle(element, args.pseudo)
      return Object.fromEntries(
        args.properties.map((name) => [name, style.getPropertyValue(name)]),
      )
    },
    { properties: [...properties], pseudo: pseudo ?? null },
  )
}

/** Boxes of every heading, card and placeholder outside Triage. */
async function layoutOutsideTriage(region: Locator) {
  return region.evaluate((element) =>
    [
      ...element.querySelectorAll<HTMLElement>(
        '[data-part="column"]:not([data-column-id="triage"]) :is([data-part="column-heading"], [data-part="card"], [data-part="column-empty"])',
      ),
    ].map((part) => {
      const rect = part.getBoundingClientRect()
      return [
        part.dataset['cardId'] ?? part.dataset['part'],
        rect.x,
        rect.y,
        rect.width,
        rect.height,
      ]
    }),
  )
}

test.describe('Board recipe @component:GhostBoard', () => {
  test('lays out the board from the recipe alone and never declares the column width', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl)
    const root = page.locator('[data-ghost-board]')
    expect(
      await root.evaluate((element) =>
        getComputedStyle(element).getPropertyValue(
          '--ghost-board-column-min-width',
        ),
      ),
    ).toBe('')
    await expect(region).toHaveCSS('display', 'grid')
    await expect(region).toHaveCSS('grid-auto-flow', 'column')
    await expect(region).toHaveCSS('overflow-x', 'auto')
    await expect(region).toHaveCSS('position', 'relative')
    const heading = region.locator('[data-part="column-heading"]').first()
    await expect(heading).toHaveCSS('position', 'sticky')
    await expect(heading).toHaveCSS('top', '0px')
    // Default minimum column width: 16rem.
    for (const box of await region
      .locator('[data-part="column"]')
      .evaluateAll((columns) =>
        columns.map((column) => column.getBoundingClientRect().width),
      )) {
      expect(box).toBeGreaterThanOrEqual(256)
    }
    // The card frame has a surface and border; the empty column is marked.
    await expect(card(region, 'docs')).toHaveCSS('border-top-style', 'solid')
    await expect(card(region, 'vue')).toHaveCSS('border-top-style', 'dashed')
    await expect(
      region.locator('[data-column-id="done"] [data-part="column-empty"]'),
    ).toHaveCSS('border-top-style', 'dashed')
    // No move animation: reorders stay with the app's moveTransition.
    await expect(card(region, 'docs')).toHaveCSS('transition-duration', '0s')
  })

  test('every column heading stays in view when an uneven board scrolls vertically', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl)
    // The guide's advice: give the region a block size so it scrolls. To do
    // is the tallest column; Done is empty and In progress has one card.
    await page.addStyleTag({
      content: ".triage-board [data-part='region'] { max-block-size: 12rem; }",
    })
    const scrolled = await region.evaluate((element) => {
      element.scrollTop = element.scrollHeight
      return element.scrollTop
    })
    expect(scrolled).toBeGreaterThan(40)
    const tops = await region.evaluate((element) => {
      const top = element.getBoundingClientRect().top
      return [
        ...element.querySelectorAll<HTMLElement>(
          '[data-part="column-heading"]',
        ),
      ].map((heading) => heading.getBoundingClientRect().top - top)
    })
    expect(tops).toHaveLength(4)
    // Each heading sticks at the region's top edge (inside its padding),
    // whatever its own column's card count.
    for (const top of tops) {
      expect(top).toBeGreaterThanOrEqual(0)
      expect(top).toBeLessThanOrEqual(8)
    }
  })

  test('toggles stay in view with their headings, and nothing shows behind the row', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl, { collapsed: 'done' })
    await page.addStyleTag({
      content: ".triage-board [data-part='region'] { max-block-size: 12rem; }",
    })
    await region.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    const rows = await region.evaluate((element) => {
      const top = element.getBoundingClientRect().top
      return [
        ...element.querySelectorAll<HTMLElement>('[data-part="column"]'),
      ].map((column) => {
        const heading = column.querySelector('[data-part="column-heading"]')
        const toggle = column.querySelector('[data-part="column-toggle"]')
        if (!heading || !toggle) throw new Error('A column has no toggle.')
        const title = heading.getBoundingClientRect()
        const button = toggle.getBoundingClientRect()
        const middle = (title.top + title.bottom) / 2
        return {
          id: column.dataset['columnId'],
          heading: title.top - top,
          toggle: button.top - top,
          offCenter: Math.abs(middle - (button.top + button.bottom) / 2),
          // What shows on the title, and in the gap under the toggle.
          onTitle: document
            .elementFromPoint(title.left + 4, middle)
            ?.closest('[data-part]')
            ?.getAttribute('data-part'),
          cardUnder: Boolean(
            document
              .elementFromPoint(button.left + 4, button.bottom + 1)
              ?.closest('[data-part="card"]'),
          ),
        }
      })
    })
    expect(rows).toHaveLength(4)
    for (const { id, ...row } of rows) {
      expect(row.heading, id).toBeLessThanOrEqual(8)
      expect(row.onTitle, id).toMatch(/^column-(?:heading|count)$/)
      if (id === 'done') continue
      expect(row.heading, id).toBeGreaterThanOrEqual(0)
      expect(row.toggle, id).toBeGreaterThanOrEqual(0)
      expect(row.toggle, id).toBeLessThanOrEqual(12)
      expect(row.offCenter, id).toBeLessThanOrEqual(1)
      expect(row.cardUnder, id).toBe(false)
    }
  })

  test('a collapsed column is as narrow as its heading, the rest share the width, and a drop shows on its frame', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl, {
      collapsed: 'todo,done',
    })
    const box = async (id: string) => {
      const rect = await region
        .locator(`[data-column-id="${id}"]`)
        .boundingBox()
      if (!rect) throw new Error(`No box for ${id}.`)
      return rect
    }
    const todo = await box('todo')
    expect(todo.width).toBeLessThan(160)
    expect((await box('done')).width).toBeLessThan(160)
    const triage = await box('triage')
    const doing = await box('doing')
    expect(triage.width).toBeGreaterThan(256)
    expect(Math.abs(triage.width - doing.width)).toBeLessThanOrEqual(1)

    const column = region.locator('[data-column-id="todo"]')
    const idle = await column.evaluate(
      (element) => getComputedStyle(element).borderTopColor,
    )
    const from = await card(region, 'crash').boundingBox()
    if (!from) throw new Error('No box for the card.')
    await page.mouse.move(from.x + 20, from.y + 6)
    await page.mouse.down()
    await page.mouse.move(todo.x + todo.width / 2, todo.y + 20, { steps: 6 })
    await expect(column).toHaveAttribute('data-drop-end', '')
    await expect(column).not.toHaveCSS('border-top-color', idle)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(column).toHaveCSS('border-top-color', idle)
  })

  test('a wide column footer never makes the cards wider than their column', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl, { footer: 'wide' })
    const overflow = await region
      .locator('[data-part="column"]')
      .evaluateAll((columns) =>
        columns.map((column) => column.scrollWidth - column.clientWidth),
      )
    expect(overflow).toEqual([0, 0, 0, 0])
  })

  test('density changes column gaps and card spacing', async ({
    page,
    playgroundUrl,
  }) => {
    const sizes: Record<Density, { gap: number; padding: number }> = {
      compact: { gap: 0, padding: 0 },
      comfortable: { gap: 0, padding: 0 },
      spacious: { gap: 0, padding: 0 },
    }
    for (const density of Object.keys(sizes) as Density[]) {
      const region = await openRecipe(page, playgroundUrl, { density })
      sizes[density] = {
        gap: Number.parseFloat(
          await region.evaluate((element) => getComputedStyle(element).gap),
        ),
        padding: Number.parseFloat(
          await card(region, 'docs').evaluate(
            (element) => getComputedStyle(element).paddingTop,
          ),
        ),
      }
    }
    expect(sizes.compact.gap).toBeLessThan(sizes.comfortable.gap)
    expect(sizes.comfortable.gap).toBeLessThan(sizes.spacious.gap)
    expect(sizes.compact.padding).toBeLessThan(sizes.comfortable.padding)
    expect(sizes.comfortable.padding).toBeLessThan(sizes.spacious.padding)
  })

  test('a single-class consumer rule overrides recipe declarations and the column width', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const region = await openRecipe(page, playgroundUrl)
    const root = page.locator('[data-ghost-board]')
    const column = region.locator('[data-part="column"]').first()
    await expect(root).toHaveCSS('font-size', '13px')
    expect((await column.boundingBox())?.width).toBe(256)
    await page.addStyleTag({
      content:
        '.triage-board { font-size: 20px; --ghost-board-column-min-width: 300px; }',
    })
    await expect(root).toHaveCSS('font-size', '20px')
    expect((await column.boundingBox())?.width).toBe(300)
  })

  test('pending and failed cards differ by shape as well as color', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl)
    await showStates(page, region)
    const pending = card(region, 'csv')
    const failed = card(region, 'login')
    await expect(pending.locator('[data-part="move-status"]')).toHaveText(
      'Moving to To do…',
    )
    await expect(failed.locator('[data-part="move-status"]')).toHaveText(
      'The server refused this move.',
    )
    const bar = (target: Locator) =>
      target.evaluate((element) => {
        const style = getComputedStyle(element)
        return {
          width: Number.parseFloat(style.borderInlineStartWidth),
          style: style.borderInlineStartStyle,
          top: Number.parseFloat(style.borderTopWidth),
        }
      })
    const pendingBar = await bar(pending)
    const failedBar = await bar(failed)
    expect(pendingBar.width).toBeGreaterThan(pendingBar.top)
    expect(failedBar.width).toBeGreaterThan(failedBar.top)
    expect(pendingBar.style).toBe('solid')
    expect(failedBar.style).toBe('double')

    await page.emulateMedia({ forcedColors: 'active' })
    expect((await bar(pending)).style).toBe('solid')
    expect((await bar(failed)).style).toBe('double')
  })

  test('importing board.css before or after button.css paints the dialog controls the same', async ({
    page,
    playgroundUrl,
  }) => {
    const source = readFileSync(
      resolve(process.cwd(), 'packages/themes/src/ghost-board.css'),
      'utf8',
    )
    const controls = async () => ({
      confirm: await paint(confirmButton(page)),
      cancel: await paint(cancelButton(page)),
      error: await paint(moveError(page)),
      notice: await paint(moveNotice(page)),
    })

    // As bundled: the recipe chunk loads after default.css.
    let region = await openRecipe(page, playgroundUrl)
    await openRejectedDialog(page, region)
    const bundled = await controls()
    // The board's inputs reach the controls: Cancel is an outline button and
    // the move error is a danger alert, unlike the defaults.
    expect(bundled.cancel['background-color']).toBe('rgba(0, 0, 0, 0)')
    expect(bundled.cancel['box-shadow']).toBe('none')
    expect(bundled.error['background-color']).not.toBe(
      bundled.notice['background-color'],
    )

    for (const position of ['first', 'last'] as const) {
      region = await openRecipe(page, playgroundUrl, { recipe: 'manual' })
      await page.evaluate(
        ([css, where]) => {
          const style = document.createElement('style')
          style.dataset['boardRecipe'] = where
          style.textContent = css
          if (where === 'first') document.head.prepend(style)
          else document.head.append(style)
        },
        [source, position] as const,
      )
      // Confirm the recipe sheet really sits before or after button.css.
      const order = await page.evaluate(() => {
        const sheets = [...document.styleSheets]
        const recipe = sheets.findIndex(
          (sheet) =>
            sheet.ownerNode instanceof HTMLStyleElement &&
            sheet.ownerNode.dataset['boardRecipe'] !== undefined,
        )
        const button = sheets.findIndex((sheet) =>
          [...sheet.cssRules].some((rule) =>
            rule.cssText.includes('--_ghost-button-tone-color'),
          ),
        )
        return { recipe, button }
      })
      expect(order.button).toBeGreaterThanOrEqual(0)
      if (position === 'first') expect(order.recipe).toBeLessThan(order.button)
      else expect(order.recipe).toBeGreaterThan(order.button)

      await openRejectedDialog(page, region)
      expect(await controls(), position).toEqual(bundled)
    }
  })

  test('at 390 px the region scrolls inside itself, never the page', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const region = await openRecipe(page, playgroundUrl)
    await showStates(page, region)
    const overflow = await region.evaluate((element) => ({
      region: element.scrollWidth > element.clientWidth,
      page:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    }))
    expect(overflow).toEqual({ region: true, page: false })
    const button = await moveTo(region, 'Update docs').boundingBox()
    expect(button?.height).toBeGreaterThanOrEqual(24)
  })

  test('the Column and Position lists open above the dialog and take a click', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl)
    await moveTo(region, 'Crash on save').click()
    await expect(dialog(page)).toBeVisible()

    // The board mounts its dialog already open, and the dialog and the lists
    // share one z-index, so a list is on top only when it comes later in the
    // body. A real click fails if anything covers the option.
    for (const [name, choice] of [
      ['Column', 'To do'],
      ['Position', 'End of column'],
    ] as const) {
      const field = dialog(page).getByRole('combobox', { name })
      await field.click()
      const list = page.getByRole('listbox')
      await list
        .getByRole('option', { name: choice, exact: true })
        .click({ timeout: 5_000 })
      await expect(list).toBeHidden()
      await expect(field).toHaveText(choice)
    }
  })

  test('axe passes on the themed board and with the Move to… dialog open', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      const region = await openRecipe(page, playgroundUrl, { mode })
      await showStates(page, region)
      await expectNoAxeViolations(page)
      await openRejectedDialog(page, region)
      await expectNoAxeViolations(page)
      await page.keyboard.press('Escape')
      await expect(dialog(page)).toBeHidden()
      await expect(moveTo(region, 'Crash on save')).toBeFocused()
    }
  })

  test('pointer drag is on by default and the recipe alone shows the dragged card and every indicator', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl)
    const root = page.locator('[data-ghost-board]')
    const dragged = card(region, 'crash')
    await expect(dragged).toHaveCSS('position', 'relative')
    await expect(dragged).toHaveCSS('translate', 'none')

    // Before a card: the column outline and a line above the anchor.
    await dragCrashTo(page, region, 'before')
    await expect(root).toHaveCSS('cursor', 'grabbing')
    await expect(root).toHaveCSS('user-select', 'none')
    expect(
      Number.parseFloat(
        await dragged.evaluate((element) => getComputedStyle(element).zIndex),
      ),
    ).toBeGreaterThan(1)
    const todo = columnOf(region, 'todo')
    await expect(todo).toHaveCSS('outline-style', 'dashed')
    const line = await computed(
      card(region, 'auth'),
      [
        'content',
        'position',
        'border-top-width',
        'border-top-style',
        'pointer-events',
      ],
      '::before',
    )
    expect(line).toMatchObject({
      content: '""',
      position: 'absolute',
      'border-top-style': 'solid',
      'pointer-events': 'none',
    })
    expect(Number.parseFloat(line['border-top-width'] ?? '0')).toBeGreaterThan(
      0,
    )
    // The line sits in the gap above Refactor auth, below Update docs.
    const lineTop = await card(region, 'auth').evaluate((element) => {
      const style = getComputedStyle(element, '::before')
      return (
        element.getBoundingClientRect().top +
        Number.parseFloat(getComputedStyle(element).borderTopWidth) +
        Number.parseFloat(style.top)
      )
    })
    const docs = await box(card(region, 'docs'))
    const auth = await box(card(region, 'auth'))
    expect(lineTop).toBeGreaterThanOrEqual(docs.y + docs.height - 4)
    expect(lineTop).toBeLessThanOrEqual(auth.y)
    await endDrag(page, region)

    // End of a column with cards, with a warning notice.
    await dragCrashTo(page, region, 'end')
    const doing = columnOf(region, 'doing')
    await expect(doing).toHaveAttribute('data-drop-notice', 'warning')
    await expect(doing).toHaveCSS('outline-style', 'solid')
    const endLine = await computed(
      doing.locator('[data-part="cards"]'),
      ['content', 'position', 'border-top-width'],
      '::after',
    )
    expect(endLine).toMatchObject({ content: '""', position: 'absolute' })
    expect(
      Number.parseFloat(endLine['border-top-width'] ?? '0'),
    ).toBeGreaterThan(0)
    const status = dragged.locator('[data-part="move-status"]')
    await expect(status).toHaveText('In progress already has 1 of 1 cards.')
    const warning = await paint(status)
    await endDrag(page, region)

    // An empty column, with an info notice.
    await dragCrashTo(page, region, 'empty')
    const done = columnOf(region, 'done')
    await expect(done).toHaveAttribute('data-drop-notice', 'info')
    await expect(done).toHaveCSS('outline-style', 'dashed')
    await expect(done.locator('[data-part="column-empty"]')).toHaveCSS(
      'border-top-style',
      'solid',
    )
    await expect(status).toHaveText('Done cards are archived after 14 days.')
    const info = await paint(status)
    // The two tones paint differently.
    expect(info['background-color']).not.toBe(warning['background-color'])
    expect(info['color']).not.toBe(warning['color'])
    await expectNoAxeViolations(page)
    await endDrag(page, region)
  })

  test('drop indicators take no layout space', async ({
    page,
    playgroundUrl,
  }) => {
    for (const width of [1280, 390] as const) {
      await page.setViewportSize({ width, height: 900 })
      const region = await openRecipe(page, playgroundUrl)
      for (const target of dragTargets) {
        // Measured at the scroll position the drag leaves, without and
        // with the indicator. Triage is left out: the dragged card's notice
        // text may change the height of its own card.
        await dragCrashTo(page, region, target)
        const scroll = await region.evaluate((element) => element.scrollLeft)
        const shown = await layoutOutsideTriage(region)
        await endDrag(page, region)
        await region.evaluate((element, left) => {
          element.scrollLeft = left
        }, scroll)
        expect(
          await layoutOutsideTriage(region),
          `${String(width)} ${target}`,
        ).toEqual(shown)
      }
    }
  })

  test('a single-class consumer rule overrides every drag declaration', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl)
    // Single-class selectors only; the test puts the classes on the parts.
    await page.addStyleTag({
      content: `
        .triage-board { cursor: help; user-select: text; }
        .o-card { translate: 1px 2px; z-index: 7; box-shadow: none; position: static; }
        .o-column { outline: 5px dotted rgb(1, 2, 3); outline-offset: 3px; position: static; }
        .o-line::before, .o-line::after {
          border-top: 7px dotted rgb(1, 2, 3); border-radius: 0px;
          top: 9px; bottom: 9px; left: 3px; right: 4px;
          pointer-events: auto; position: fixed;
        }
        .o-cards { position: static; }
        .o-empty { border-color: rgb(1, 2, 3); border-style: dotted; color: rgb(4, 5, 6); }
        .o-status {
          background-color: rgb(7, 8, 9); color: rgb(4, 5, 6);
          border-left: 1px dotted rgb(1, 2, 3); border-radius: 0px;
          padding-left: 1px; padding-right: 1px;
        }
      `,
    })
    const mark = (target: Locator, name: string) =>
      target.evaluate((element, className) => {
        element.classList.add(className)
      }, name)
    /* Takes the classes off again, so the next drag is styled by the recipe. */
    const unmark = () =>
      page.evaluate(() => {
        for (const element of document.querySelectorAll('[class*="o-"]')) {
          for (const name of [...element.classList]) {
            if (name.startsWith('o-')) element.classList.remove(name)
          }
        }
      })
    const root = page.locator('[data-ghost-board]')
    const dragged = card(region, 'crash')
    const status = dragged.locator('[data-part="move-status"]')
    const line = {
      'border-top-width': '7px',
      'border-top-style': 'dotted',
      'border-top-color': 'rgb(1, 2, 3)',
      'border-top-left-radius': '0px',
      top: '9px',
      left: '3px',
      right: '4px',
      'pointer-events': 'auto',
      position: 'fixed',
    }

    await dragCrashTo(page, region, 'before')
    await mark(dragged, 'o-card')
    await mark(columnOf(region, 'todo'), 'o-column')
    await mark(card(region, 'auth'), 'o-line')
    expect(await computed(root, ['cursor', 'user-select'])).toEqual({
      cursor: 'help',
      'user-select': 'text',
    })
    expect(
      await computed(dragged, [
        'translate',
        'z-index',
        'box-shadow',
        'position',
      ]),
    ).toEqual({
      translate: '1px 2px',
      'z-index': '7',
      'box-shadow': 'none',
      position: 'static',
    })
    expect(
      await computed(columnOf(region, 'todo'), [
        'outline-width',
        'outline-style',
        'outline-color',
        'outline-offset',
        'position',
      ]),
    ).toEqual({
      'outline-width': '5px',
      'outline-style': 'dotted',
      'outline-color': 'rgb(1, 2, 3)',
      'outline-offset': '3px',
      position: 'static',
    })
    expect(
      await computed(card(region, 'auth'), Object.keys(line), '::before'),
    ).toEqual(line)
    await endDrag(page, region)
    await unmark()

    await dragCrashTo(page, region, 'end')
    const doing = columnOf(region, 'doing')
    await mark(doing, 'o-column')
    await mark(doing.locator('[data-part="cards"]'), 'o-line')
    await mark(doing.locator('[data-part="cards"]'), 'o-cards')
    await mark(status, 'o-status')
    expect(await computed(doing, ['outline-style', 'outline-color'])).toEqual({
      'outline-style': 'dotted',
      'outline-color': 'rgb(1, 2, 3)',
    })
    expect(
      await computed(
        doing.locator('[data-part="cards"]'),
        [...Object.keys(line), 'bottom'],
        '::after',
      ),
    ).toEqual({ ...line, bottom: '9px' })
    expect(
      await computed(doing.locator('[data-part="cards"]'), ['position']),
    ).toEqual({ position: 'static' })
    const statusOverride = {
      'background-color': 'rgb(7, 8, 9)',
      color: 'rgb(4, 5, 6)',
      'border-left-width': '1px',
      'border-left-style': 'dotted',
      'border-left-color': 'rgb(1, 2, 3)',
      'border-top-left-radius': '0px',
      'padding-left': '1px',
      'padding-right': '1px',
    }
    expect(await computed(status, Object.keys(statusOverride))).toEqual(
      statusOverride,
    )
    await endDrag(page, region)
    await unmark()

    await dragCrashTo(page, region, 'empty')
    const empty = columnOf(region, 'done').locator('[data-part="column-empty"]')
    await mark(empty, 'o-empty')
    await mark(status, 'o-status')
    expect(
      await computed(empty, ['border-top-color', 'border-top-style', 'color']),
    ).toEqual({
      'border-top-color': 'rgb(1, 2, 3)',
      'border-top-style': 'dotted',
      color: 'rgb(4, 5, 6)',
    })
    expect(await computed(status, Object.keys(statusOverride))).toEqual(
      statusOverride,
    )
    await endDrag(page, region)
  })

  test('drag notice text meets 4.5:1 and drop indicators 3:1 in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const region = await openRecipe(page, playgroundUrl, { theme, mode })
        // Crash on save carries a late rejection: the notice wins over it.
        await requestMoveTo(page, region, 'Crash on save', 'To do')
        await cancelButton(page).click()
        await expect(dialog(page)).toBeHidden()
        await reject(page, 'crash')
        await expect(card(region, 'crash')).toHaveAttribute(
          'data-move-error',
          '',
        )
        await page.locator('h1').click()
        for (const target of dragTargets) {
          await dragCrashTo(page, region, target)
          if (target !== 'before') {
            expect(
              await contrast(
                card(region, 'crash').locator('[data-part="move-status"]'),
              ),
              `${theme} ${mode} ${target} notice`,
            ).toBeGreaterThanOrEqual(4.5)
          }
          // The outline and the line share one color, on the column surface.
          expect(
            await contrast(
              region.locator('[data-drop-target]'),
              undefined,
              'outline-color',
            ),
            `${theme} ${mode} ${target} indicator`,
          ).toBeGreaterThanOrEqual(3)
          await endDrag(page, region)
        }
      }
    }
  })

  test('card and dialog text meets 4.5:1 in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const region = await openRecipe(page, playgroundUrl, { theme, mode })
        await showStates(page, region)
        // The failed card's status sits on the card's danger surface.
        const failed = card(region, 'login')
        const surface = await failed.evaluate(
          (element) => getComputedStyle(element).backgroundColor,
        )
        expect(
          await contrast(failed.locator('[data-part="move-status"]'), surface),
          `${theme} ${mode} failed card`,
        ).toBeGreaterThanOrEqual(4.5)
        await openRejectedDialog(page, region)
        for (const [name, target] of [
          ['error', moveError(page)],
          ['notice', moveNotice(page)],
          ['cancel', cancelButton(page)],
        ] as const) {
          // Transparent Cancel sits on the dialog surface.
          const transparent =
            (await target.evaluate(
              (element) => getComputedStyle(element).backgroundColor,
            )) === 'rgba(0, 0, 0, 0)'
          const surface = transparent
            ? await page
                .locator('[data-board-part="dialog"]')
                .evaluate(
                  (element) => getComputedStyle(element).backgroundColor,
                )
            : undefined
          expect(
            await contrast(target, surface),
            `${theme} ${mode} ${name}`,
          ).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })
})

/*
 * docs/components/board-spec.md#board-recipe-contract: Move to… repeats on
 * every card, so the recipe paints it as a neutral outline button that never
 * outweighs the solid Confirm.
 */
test.describe('Board recipe per-card buttons @component:GhostBoard', () => {
  test('Move to… and the column toggle are quiet outline buttons with readable text, hover and focus in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const region = await openRecipe(page, playgroundUrl, {
          theme,
          mode,
          collapsed: 'triage',
        })
        for (const title of ['Triage', 'To do']) {
          await expectQuietButton(
            region.getByRole('button', {
              name: `Cards in ${title}`,
              exact: true,
            }),
            `${theme} ${mode} ${title} toggle`,
          )
        }
        await openRecipe(page, playgroundUrl, { theme, mode })
        await showStates(page, region)
        // Fix login sits on the failed card's danger surface.
        for (const title of ['Update docs', 'Fix login']) {
          await expectQuietButton(
            moveTo(region, title),
            `${theme} ${mode} ${title}`,
          )
        }
        await requestMoveTo(page, region, 'Update docs', 'Done')
        await expect(confirmButton(page)).not.toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)',
        )
        await cancelButton(page).click()
      }
    }
  })

  test('a consumer rule wins over the quiet look and forced colors repaint it', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openRecipe(page, playgroundUrl)
    await expectQuietButtonDefers(
      moveTo(region, 'Update docs'),
      "[data-part='move-button']",
      'Move to…',
    )
  })
})

const densities = ['compact', 'comfortable', 'spacious'] as const
const widths = [1280, 390] as const
const modes = ['light', 'dark'] as const

/**
 * Screenshots the board with its states, then the open, rejected dialog. A
 * narrow board also gets a capture with To do scrolled to the region's start,
 * so the failed card shows whole.
 */
async function expectSnapshots(
  page: Page,
  region: Locator,
  name: string,
  narrow = false,
): Promise<void> {
  await showStates(page, region)
  const board = page.locator('[data-ghost-board]')
  await expect(board).toHaveScreenshot(`${name}-board.png`)
  if (narrow) {
    await region.locator('[data-column-id="todo"]').evaluate((element) => {
      element.scrollIntoView({ block: 'nearest', inline: 'start' })
    })
    await expect(board).toHaveScreenshot(`${name}-board-todo.png`)
    await scrollToStart(region)
  }
  await openRejectedDialog(page, region)
  // No focus ring or caret in the screenshot; the dialog stays open.
  await page.evaluate(() => {
    const active = document.activeElement
    if (active instanceof HTMLElement) active.blur()
  })
  await expect(page).toHaveScreenshot(`${name}-dialog.png`)
}

test.describe('Board recipe visual references', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  for (const density of densities) {
    for (const width of widths) {
      test(`${density} at ${String(width)}px matches snapshots in light and dark`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        for (const mode of modes) {
          const region = await openRecipe(page, playgroundUrl, {
            density,
            mode,
          })
          await expectSnapshots(
            page,
            region,
            `board-recipe-${density}-${String(width)}-${mode}`,
            width === 390,
          )
        }
      })
    }
  }

  for (const width of widths) {
    test(`dir="rtl" at ${String(width)}px matches snapshots`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const region = await openRecipe(page, playgroundUrl, { dir: 'rtl' })
      await expectSnapshots(
        page,
        region,
        `board-recipe-rtl-${String(width)}`,
        width === 390,
      )
    })
  }

  test('forced colors matches snapshots', async ({ page, playgroundUrl }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    const region = await openRecipe(page, playgroundUrl)
    await expectSnapshots(page, region, 'board-recipe-forced-colors')
  })
})

/** Captures the board mid-drag over each target, then cancels the drag. */
async function expectDragSnapshots(
  page: Page,
  region: Locator,
  name: string,
): Promise<void> {
  const board = page.locator('[data-ghost-board]')
  for (const target of dragTargets) {
    await dragCrashTo(page, region, target)
    await expect(board).toHaveScreenshot(`${name}-drag-${target}.png`)
    await endDrag(page, region)
  }
}

test.describe('Board recipe drag visual references', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  for (const width of widths) {
    test(`drag states at ${String(width)}px match snapshots in light and dark`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      for (const mode of modes) {
        const region = await openRecipe(page, playgroundUrl, { mode })
        await expectDragSnapshots(
          page,
          region,
          `board-recipe-${String(width)}-${mode}`,
        )
      }
    })

    test(`drag states in dir="rtl" at ${String(width)}px match snapshots`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const region = await openRecipe(page, playgroundUrl, { dir: 'rtl' })
      await expectDragSnapshots(
        page,
        region,
        `board-recipe-rtl-${String(width)}`,
      )
    })
  }

  test('drag states under forced colors match snapshots', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    const region = await openRecipe(page, playgroundUrl)
    await expectDragSnapshots(page, region, 'board-recipe-forced-colors')
  })
})
