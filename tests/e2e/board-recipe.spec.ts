import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Evidence for the opt-in board recipe
 * (docs/components/board-spec.md#board-recipe-evidence). The fixture page
 * (apps/playground/board-recipe.html) renders the triage board on a
 * `.ghost-theme` body with `@ghostvue/themes/recipes/board.css` and no
 * consumer CSS. Done starts empty and Upgrade Vue cannot move; moves stay
 * outstanding until the test settles them, so `showStates` leaves Add CSV
 * export pending and Fix login with a failed move, and `openRejectedDialog`
 * shows a rejection and an info notice inside the open Move to… dialog.
 */

type Density = 'compact' | 'comfortable' | 'spacious'
type Mode = 'light' | 'dark'

interface Host {
  theme?: 'default' | 'calm' | 'vibrant' | 'mono'
  density?: Density
  mode?: Mode
  dir?: 'rtl'
  recipe?: 'manual'
}

async function openRecipe(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<Locator> {
  const url = new URL('/board-recipe.html', playgroundUrl)
  for (const key of ['theme', 'density', 'mode', 'dir', 'recipe'] as const) {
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
 * sRGB contrast of an element's color against its background color, or
 * against `background` for an element with a transparent fill.
 */
async function contrast(target: Locator, background?: string): Promise<number> {
  return target.evaluate(
    (element, { behind }) => {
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
      const fg = luminance(style.color)
      const bg = luminance(behind ?? style.backgroundColor)
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
    },
    { behind: background ?? null },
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
