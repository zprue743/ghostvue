import type { Locator, Page } from '@playwright/test'

import type { DataGridCellError } from '@ghostvue/vue'

import { waitForExamplePreview } from '../support'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Evidence for the opt-in data grid recipe
 * (docs/components/data-grid-spec.md#grid-recipe-evidence). The fixture page
 * (apps/playground/data-grid-recipe.html) renders the
 * `data-grid/estimate-editor` example on a `.ghost-theme` body with
 * `@ghostvue/themes/recipes/data-grid.css`; the example carries no grid CSS
 * of its own. Its Task and Owner cells are read-only in every row. A second
 * grid with the same columns and no rows ("Next sprint") shows the focused
 * empty grid. Tests reach the focused cell, the open editor and the invalid
 * cell through the keyboard.
 *
 * The column hooks evidence (#grid-column-hooks-evidence) runs on the
 * `data-grid/column-layout` example, and on a page of its own
 * (apps/playground/data-grid-columns.html) where a test can put any error on
 * any cell.
 */

type Density = 'compact' | 'comfortable' | 'spacious'
type Mode = 'light' | 'dark'

interface Host {
  density?: Density
  mode?: Mode
  dir?: 'rtl'
}

interface Fixture {
  grid: Locator
  empty: Locator
}

async function openRecipe(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<Fixture> {
  const url = new URL('/data-grid-recipe.html', playgroundUrl)
  for (const key of ['density', 'mode', 'dir'] as const) {
    const value = host[key]
    if (value) url.searchParams.set(key, value)
  }
  await page.goto(url.href)
  const grid = page.getByRole('grid', { name: 'Sprint tasks' })
  const empty = page.getByRole('grid', { name: 'Next sprint' })
  await expect(grid).toBeVisible()
  await expect(empty).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return { grid, empty }
}

function row(grid: Locator, task: string): Locator {
  return grid.getByRole('row').filter({
    has: grid.page().getByRole('rowheader', { name: task, exact: true }),
  })
}

function estimate(grid: Locator, task: string): Locator {
  return row(grid, task).getByRole('gridcell').nth(1)
}

function owner(grid: Locator, task: string): Locator {
  return row(grid, task).getByRole('gridcell').nth(0)
}

/** Proposes 30 days for Build; the example rejects it with a cell error. */
async function rejectBuild(page: Page, grid: Locator): Promise<void> {
  await estimate(grid, 'Build').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.type('30')
  await page.keyboard.press('Enter')
  await expect(estimate(grid, 'Build')).toHaveAttribute('data-invalid', 'true')
  await expect(
    estimate(grid, 'Build').locator('[data-part="cell-error"]'),
  ).toHaveText('Build estimate not saved: a task can take at most 20 days.')
}

/** Opens the editor on Test's estimate from the keyboard. */
async function openTestEditor(page: Page, grid: Locator): Promise<Locator> {
  await estimate(grid, 'Test').focus()
  await page.keyboard.press('Enter')
  const editor = grid.getByRole('textbox', { name: 'Estimate, Test' })
  await expect(editor).toBeFocused()
  return editor
}

/**
 * Moves focus to Design's Owner cell with the keyboard (Ctrl+Home from the
 * grid's Tab stop, then one arrow), so `:focus-visible` matches as it does
 * in use.
 */
async function focusDesignOwner(page: Page, grid: Locator): Promise<Locator> {
  await grid.locator('[data-part="cell"][tabindex="0"]').focus()
  await page.keyboard.press('Control+Home')
  await expect(row(grid, 'Design').getByRole('rowheader')).toBeFocused()
  await page.keyboard.press(
    (await grid.evaluate((element) => getComputedStyle(element).direction)) ===
      'rtl'
      ? 'ArrowLeft'
      : 'ArrowRight',
  )
  const cell = owner(grid, 'Design')
  await expect(cell).toBeFocused()
  return cell
}

async function outline(target: Locator) {
  return target.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
      offset: Number.parseFloat(style.outlineOffset),
    }
  })
}

/**
 * Whether the whole focus ring (outline width plus offset past the border
 * box) stays inside the element's own box and inside every ancestor that
 * clips, and the element itself is what sits under the ring's band.
 */
async function ringUnclipped(target: Locator): Promise<boolean> {
  return target.evaluate((element) => {
    const style = getComputedStyle(element)
    const ring =
      Number.parseFloat(style.outlineWidth) +
      Number.parseFloat(style.outlineOffset)
    if (style.outlineStyle === 'none' || ring > 0) return false
    const box = element.getBoundingClientRect()
    for (
      let node = element.parentElement;
      node && node !== document.documentElement;
      node = node.parentElement
    ) {
      const overflow = getComputedStyle(node)
      if (overflow.overflowX === 'visible' && overflow.overflowY === 'visible')
        continue
      const clip = node.getBoundingClientRect()
      if (
        box.top < clip.top ||
        box.left < clip.left ||
        box.bottom > clip.bottom ||
        box.right > clip.right
      )
        return false
    }
    // One pixel inside each edge, where the ring is drawn, the element (not a
    // neighboring cell or row) is the box under the point.
    const inset = Math.max(1, -Number.parseFloat(style.outlineOffset) / 2)
    const points = [
      [box.left + inset, box.top + box.height / 2],
      [box.right - inset, box.top + box.height / 2],
      [box.left + box.width / 2, box.top + inset],
      [box.left + box.width / 2, box.bottom - inset],
    ] as const
    return points.every(([x, y]) => {
      const hit = document.elementFromPoint(x, y)
      return hit !== null && (hit === element || element.contains(hit))
    })
  })
}

test.describe('Data grid recipe @component:GhostDataGrid', () => {
  test('styles focus, editor, invalid, read-only and empty states from the recipe alone', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, empty } = await openRecipe(page, playgroundUrl)

    // Focused cell: the token ring drawn inside the cell.
    const cell = await focusDesignOwner(page, grid)
    expect(await outline(cell)).toEqual({
      style: 'solid',
      width: 2,
      offset: -2,
    })

    // `data-active` without focus marks the Tab stop only.
    await page.getByRole('combobox', { name: 'Details for' }).focus()
    await expect(cell).toHaveAttribute('data-active', 'true')
    expect((await outline(cell)).style).toBe('none')

    // Open editor: the cell keeps the ring; the input has no chrome.
    const editor = await openTestEditor(page, grid)
    const editing = estimate(grid, 'Test')
    await expect(editing).toHaveAttribute('data-editing', 'true')
    expect(await outline(editing)).toEqual({
      style: 'solid',
      width: 2,
      offset: -2,
    })
    expect(
      await editor.evaluate((element) => {
        const style = getComputedStyle(element)
        return {
          border: style.borderTopWidth,
          padding: style.paddingTop,
          background: style.backgroundColor,
          outline: style.outlineStyle,
          font: style.fontSize,
          lineHeight: style.lineHeight,
        }
      }),
    ).toEqual({
      border: '0px',
      padding: '0px',
      background: 'rgba(0, 0, 0, 0)',
      outline: 'none',
      font: await editing.evaluate(
        (element) => getComputedStyle(element).fontSize,
      ),
      lineHeight: await editing.evaluate(
        (element) => getComputedStyle(element).lineHeight,
      ),
    })
    await page.keyboard.press('Escape')

    // Invalid: a 2px danger border on the inline-start edge and the error on
    // its own line in the danger text color.
    await rejectBuild(page, grid)
    const invalid = estimate(grid, 'Build')
    await expect(invalid).toHaveCSS('border-left-style', 'solid')
    await expect(invalid).toHaveCSS('border-left-width', '2px')
    const colors = await invalid.evaluate((element) => {
      const probe = document.createElement('span')
      element.append(probe)
      probe.style.color = 'var(--ghost-border-danger)'
      const border = getComputedStyle(probe).color
      probe.style.color = 'var(--ghost-text-danger)'
      const text = getComputedStyle(probe).color
      probe.remove()
      return {
        border,
        text,
        actualBorder: getComputedStyle(element).borderLeftColor,
      }
    })
    expect(colors.actualBorder).toBe(colors.border)
    const error = invalid.locator('[data-part="cell-error"]')
    await expect(error).toHaveCSS('display', 'block')
    await expect(error).toHaveCSS('color', colors.text)

    // Read-only cells keep the editable cells' text and surface; only the
    // editable cells show a text cursor.
    const readOnly = owner(grid, 'Build')
    await expect(readOnly).toHaveAttribute('aria-readonly', 'true')
    const paint = (target: Locator) =>
      target.evaluate((element) => {
        const style = getComputedStyle(element)
        return [style.color, style.backgroundColor]
      })
    expect(await paint(readOnly)).toEqual(await paint(estimate(grid, 'Design')))
    await expect(readOnly).toHaveCSS('cursor', 'auto')
    await expect(estimate(grid, 'Design')).toHaveCSS('cursor', 'text')

    // Empty: muted, centered; the focused empty grid gets the same ring.
    const emptyCell = empty.locator('[data-part="empty"]')
    await expect(emptyCell).toHaveCSS('text-align', 'center')
    await empty.focus()
    expect(await outline(empty)).toEqual({
      style: 'solid',
      width: 2,
      offset: -2,
    })
  })

  test('the invalid border does not move the cell content', async ({
    page,
    playgroundUrl,
  }) => {
    for (const density of ['compact', 'comfortable', 'spacious'] as const) {
      const { grid } = await openRecipe(page, playgroundUrl, { density })
      // Distance from the cell's edge to its value text, before and after
      // the rejection.
      const inset = () =>
        estimate(grid, 'Build').evaluate((element) => {
          const text = [...element.childNodes].find(
            (node) =>
              node.nodeType === Node.TEXT_NODE &&
              /\d/.test(node.textContent ?? ''),
          )
          if (!text) throw new Error('Estimate text is not rendered')
          const range = document.createRange()
          range.selectNodeContents(text)
          return (
            range.getBoundingClientRect().left -
            element.getBoundingClientRect().left
          )
        })
      const before = await inset()
      await rejectBuild(page, grid)
      expect(Math.abs((await inset()) - before), density).toBeLessThanOrEqual(
        0.5,
      )
    }
  })

  test('opening the editor keeps a single-line row and its columns the same size at every density', async ({
    page,
    playgroundUrl,
  }) => {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 })
      for (const density of ['compact', 'comfortable', 'spacious'] as const) {
        const { grid } = await openRecipe(page, playgroundUrl, { density })
        const testRow = row(grid, 'Test')
        const cell = estimate(grid, 'Test')
        const rowBefore = await testRow.boundingBox()
        const cellBefore = await cell.boundingBox()
        // A cell is at least 24 CSS pixels tall, the second-tap target.
        expect(cellBefore?.height).toBeGreaterThanOrEqual(24)
        const editor = await openTestEditor(page, grid)
        const label = `${density} at ${String(width)}px`
        expect((await testRow.boundingBox())?.height, label).toBe(
          rowBefore?.height,
        )
        expect(await cell.boundingBox(), label).toEqual(cellBefore)
        // The editor fills the cell's content box.
        const fill = await cell.evaluate((element) => {
          const style = getComputedStyle(element)
          const box = element.getBoundingClientRect()
          return (
            box.width -
            Number.parseFloat(style.paddingLeft) -
            Number.parseFloat(style.paddingRight) -
            Number.parseFloat(style.borderLeftWidth) -
            Number.parseFloat(style.borderRightWidth)
          )
        })
        const editorBox = await editor.boundingBox()
        expect(Math.abs((editorBox?.width ?? 0) - fill), label).toBeLessThan(1)
        await page.keyboard.press('Escape')
      }
    }
  })

  test('focus rings on a cell, an editing cell and a focused empty grid are not clipped', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, empty } = await openRecipe(page, playgroundUrl)
    // Wrap both grids in the app scroll region the guide recommends, so a
    // ring drawn outside the table would be cut off by it.
    await page.evaluate(() => {
      for (const table of document.querySelectorAll('table[role="grid"]')) {
        const region = document.createElement('div')
        region.className = 'ghost-table-scroll-container'
        region.setAttribute('role', 'region')
        region.setAttribute('tabindex', '0')
        region.setAttribute(
          'aria-label',
          `${table.getAttribute('aria-label') ?? 'Next sprint'} scroll region`,
        )
        table.before(region)
        region.append(table)
      }
    })
    await expect(grid.locator('xpath=..')).toHaveCSS('overflow-x', 'auto')

    // Design's Task cell sits on the table's top and inline-start edges.
    const edge = await focusDesignOwner(page, grid)
    expect(await ringUnclipped(edge)).toBe(true)
    await page.keyboard.press('ArrowLeft')
    const corner = row(grid, 'Design').getByRole('rowheader')
    await expect(corner).toBeFocused()
    expect(await ringUnclipped(corner)).toBe(true)

    await openTestEditor(page, grid)
    expect(await ringUnclipped(estimate(grid, 'Test'))).toBe(true)
    await page.keyboard.press('Escape')

    await empty.focus()
    expect(await ringUnclipped(empty)).toBe(true)
  })

  test('a single-class consumer rule overrides recipe declarations', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, empty } = await openRecipe(page, playgroundUrl)
    await page.addStyleTag({
      content: [
        '.consumer-ring { outline: 3px dotted rgb(1, 2, 3); }',
        '.ghost-table-cell { cursor: crosshair; }',
      ].join('\n'),
    })
    const cell = await focusDesignOwner(page, grid)
    await cell.evaluate((element) => {
      element.classList.add('consumer-ring')
    })
    expect(await outline(cell)).toEqual({
      style: 'dotted',
      width: 3,
      offset: -2,
    })
    await expect(estimate(grid, 'Design')).toHaveCSS('cursor', 'crosshair')
    await expect(empty.locator('[data-part="empty"]')).toHaveCSS(
      'cursor',
      'crosshair',
    )
  })

  test('forced colors draw focus in Highlight and the invalid border in CanvasText', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const { grid, empty } = await openRecipe(page, playgroundUrl)
    const system = await page.evaluate(() => {
      const probe = document.createElement('span')
      document.body.append(probe)
      probe.style.color = 'Highlight'
      const highlight = getComputedStyle(probe).color
      probe.style.color = 'CanvasText'
      const canvasText = getComputedStyle(probe).color
      probe.remove()
      return { highlight, canvasText }
    })
    await rejectBuild(page, grid)
    await expect(estimate(grid, 'Build')).toHaveCSS(
      'border-left-color',
      system.canvasText,
    )
    await expect(estimate(grid, 'Build')).toHaveCSS('border-left-width', '2px')
    const cell = await focusDesignOwner(page, grid)
    await expect(cell).toHaveCSS('outline-color', system.highlight)
    await empty.focus()
    await expect(empty).toHaveCSS('outline-color', system.highlight)
  })

  test('axe passes on the themed grid with the editor closed and open', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid } = await openRecipe(page, playgroundUrl)
    await rejectBuild(page, grid)
    await page.keyboard.press('Escape')
    await expectNoAxeViolations(page)
    await openTestEditor(page, grid)
    await expectNoAxeViolations(page)
    // Dark mode swaps every semantic color the recipe reads.
    await openRecipe(page, playgroundUrl, { mode: 'dark' })
    await expectNoAxeViolations(page)
  })
})

type Direction = 'ltr' | 'rtl'

/** The hook apps/playground/src/DataGridColumns.vue puts on the window. */
interface ColumnsFixture {
  __dataGridColumns: { setErrors: (errors: DataGridCellError[]) => void }
}

/** The `data-grid/column-layout` example, with the page in `dir`. */
async function openColumnLayout(
  page: Page,
  playgroundUrl: string,
  { dir = 'ltr', mode = 'light' }: { dir?: Direction; mode?: Mode } = {},
): Promise<{ preview: Locator; grid: Locator }> {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'data-grid/column-layout',
    { mode },
  )
  await page.evaluate(async (value) => {
    document.documentElement.dir = value
    await document.fonts.ready
  }, dir)
  const grid = preview.getByRole('grid', { name: 'Event budget' })
  await expect(grid).toBeVisible()
  return { preview, grid }
}

function amount(grid: Locator, item: string): Locator {
  return row(grid, item).locator('[data-column-id="amount"]')
}

/** The end edge of the element's first text, in the page's direction. */
async function textEndEdge(target: Locator): Promise<number> {
  return target.evaluate((element) => {
    const text = [...element.childNodes].find(
      (node) =>
        node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim(),
    )
    if (!text) throw new Error('No text')
    const range = document.createRange()
    range.selectNodeContents(text)
    const box = range.getBoundingClientRect()
    return getComputedStyle(element).direction === 'rtl' ? box.left : box.right
  })
}

async function columnBoxes(
  grid: Locator,
): Promise<{ left: number; width: number }[]> {
  return grid.locator('[data-part="columnheader"]').evaluateAll((cells) =>
    cells.map((cell) => {
      const { left, width } = cell.getBoundingClientRect()
      return { left, width }
    }),
  )
}

/** Whether the error's box and its text stay inside the cell. */
async function errorInsideCell(cell: Locator): Promise<boolean> {
  return cell.evaluate((element) => {
    const error = element.querySelector('[data-part="cell-error"]')
    if (!error) throw new Error('No error')
    const range = document.createRange()
    range.selectNodeContents(error)
    const box = element.getBoundingClientRect()
    return [error.getBoundingClientRect(), range.getBoundingClientRect()].every(
      (inner) =>
        inner.width > 0 &&
        inner.left >= box.left &&
        inner.right <= box.right &&
        inner.bottom <= box.bottom,
    )
  })
}

test.describe('Data grid column hooks @component:GhostDataGrid', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`an end-aligned column shares one edge across its header, values and editor in ${dir} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const { grid } = await openColumnLayout(page, playgroundUrl, { dir })
      const edge = await textEndEdge(
        grid.getByRole('columnheader', { name: 'Amount' }),
      )
      const catering = amount(grid, 'Catering')
      for (const item of ['Venue deposit', 'Catering', 'Name badges']) {
        expect(
          Math.abs((await textEndEdge(amount(grid, item))) - edge),
          item,
        ).toBeLessThanOrEqual(1)
      }
      // The end edge is really the far one: the right in LTR, the left in RTL.
      const box = await catering.boundingBox()
      if (!box) throw new Error('No cell box')
      const center = box.x + box.width / 2
      expect(dir === 'ltr' ? edge > center : edge < center).toBe(true)

      // The error stays start-aligned prose under the end-aligned value.
      await expect(
        amount(grid, 'Venue deposit').locator('[data-part="cell-error"]'),
      ).toHaveCSS('text-align', 'start')

      await catering.focus()
      await page.keyboard.press('Enter')
      const editor = grid.getByRole('textbox', { name: 'Amount, Catering' })
      await expect(editor).toBeFocused()
      await expect(editor).toHaveValue('1850')
      await expect(editor).toHaveCSS('text-align', 'end')
      const input = await editor.boundingBox()
      if (!input) throw new Error('No editor box')
      const editorEdge = dir === 'ltr' ? input.x + input.width : input.x
      expect(Math.abs(editorEdge - edge)).toBeLessThanOrEqual(1)

      // Alignment never changes where a key goes: arrows follow the physical
      // neighbor.
      await page.keyboard.press('Escape')
      await expect(catering).toBeFocused()
      const vendor = row(grid, 'Catering').locator('[data-column-id="vendor"]')
      await page.keyboard.press(dir === 'ltr' ? 'ArrowLeft' : 'ArrowRight')
      await expect(vendor).toBeFocused()
      await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft')
      await expect(catering).toBeFocused()
    })
  }

  test('rejecting and accepting an edit in the example moves no column', async ({
    page,
    playgroundUrl,
  }) => {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 })
      const { grid } = await openColumnLayout(page, playgroundUrl)
      const before = await columnBoxes(grid)
      const venue = amount(grid, 'Venue deposit')
      expect(await errorInsideCell(venue)).toBe(true)

      // The entry's draft reopens; the stored value clears the error.
      await venue.focus()
      await page.keyboard.press('Enter')
      await page.keyboard.type('4200')
      await page.keyboard.press('Enter')
      await expect(venue).not.toHaveAttribute('data-invalid')
      expect(await columnBoxes(grid), String(width)).toEqual(before)

      const badges = amount(grid, 'Name badges')
      await badges.focus()
      await page.keyboard.press('Enter')
      await page.keyboard.type('9000')
      await page.keyboard.press('Enter')
      await expect(badges).toHaveAttribute('data-invalid', 'true')
      expect(await errorInsideCell(badges)).toBe(true)
      expect(await columnBoxes(grid), String(width)).toEqual(before)
    }
  })

  for (const layout of ['auto', 'fixed'] as const) {
    test(`a long cell error stays in its cell and moves no column in ${layout} layout @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const messages = {
        sentence:
          'Not saved: amounts over $5,000 need approval from finance, so ask the budget owner before you enter the final number.',
        token: 'x'.repeat(80),
      }
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(
          `${playgroundUrl}/data-grid-columns.html?layout=${layout}`,
        )
        const grid = page.getByRole('grid', { name: 'Event budget' })
        await expect(grid).toHaveCSS('table-layout', layout)
        await page.evaluate(() => document.fonts.ready)
        const before = await columnBoxes(grid)

        for (const [name, message] of Object.entries(messages)) {
          for (const columnId of ['item', 'vendor', 'amount']) {
            const label = `${name} on ${columnId} at ${String(width)}px`
            const setErrors = (errors: { columnId: string }[]) =>
              page.evaluate(
                ([entries, text]) => {
                  ;(
                    window as unknown as ColumnsFixture
                  ).__dataGridColumns.setErrors(
                    entries.map((entry) => ({
                      ...entry,
                      rowId: 'venue',
                      message: text,
                    })),
                  )
                },
                [errors, message] as const,
              )
            await setErrors([{ columnId }])
            const cell = grid.locator(
              `[data-part="cell"][data-invalid][data-column-id="${columnId}"]`,
            )
            await expect(cell).toContainText(message)
            expect(await errorInsideCell(cell), label).toBe(true)
            // In the first column the invalid border lies half on the
            // table's edge, which takes at most 1px from the columns.
            const tolerance = columnId === 'item' ? 1 : 0.01
            const during = await columnBoxes(grid)
            for (const [index, box] of before.entries()) {
              for (const side of ['left', 'width'] as const) {
                expect(
                  Math.abs((during[index]?.[side] ?? NaN) - box[side]),
                  `${label}: ${side} of column ${String(index)}`,
                ).toBeLessThanOrEqual(tolerance)
              }
            }
            await setErrors([])
            await expect(cell).toHaveCount(0)
            expect(await columnBoxes(grid), label).toEqual(before)
          }
        }
      }
    })
  }

  test('a single-class consumer rule overrides the alignment', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid } = await openColumnLayout(page, playgroundUrl)
    await page.addStyleTag({
      content: '.ghost-table-cell { text-align: center; }',
    })
    const catering = amount(grid, 'Catering')
    await expect(catering).toHaveCSS('text-align', 'center')
    await catering.focus()
    await page.keyboard.press('Enter')
    await expect(grid.getByRole('textbox')).toHaveCSS('text-align', 'center')
  })

  test('axe passes with an error shown and the editor closed and open', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      const { grid } = await openColumnLayout(page, playgroundUrl, { mode })
      await expect(amount(grid, 'Venue deposit')).toHaveAttribute(
        'data-invalid',
        'true',
      )
      await expectNoAxeViolations(page)
      await amount(grid, 'Catering').focus()
      await page.keyboard.press('Enter')
      await expect(grid.getByRole('textbox')).toBeFocused()
      await expectNoAxeViolations(page)
    }
  })
})

const densities = ['compact', 'comfortable', 'spacious'] as const
const widths = [1280, 390] as const
const modes = ['light', 'dark'] as const

/**
 * The screenshot state: Build rejected with its error and the editor open on
 * Test's estimate (the editing cell's ring), beside the read-only Task and
 * Owner cells.
 */
async function showEditingStates(page: Page, grid: Locator): Promise<void> {
  await rejectBuild(page, grid)
  await openTestEditor(page, grid)
}

function fixture(page: Page): Locator {
  return page.locator('.data-grid-recipe-page')
}

test.describe('Data grid recipe visual references', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  for (const density of densities) {
    for (const width of widths) {
      test(`${density} at ${String(width)}px with an open editor and an invalid cell matches snapshots in light and dark`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        for (const mode of modes) {
          const { grid } = await openRecipe(page, playgroundUrl, {
            density,
            mode,
          })
          await showEditingStates(page, grid)
          await expect(fixture(page)).toHaveScreenshot(
            `data-grid-recipe-${density}-${String(width)}-${mode}.png`,
          )
        }
      })
    }
  }

  test('a focused cell and a focused empty grid match snapshots in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const mode of modes) {
      const { grid, empty } = await openRecipe(page, playgroundUrl, { mode })
      await focusDesignOwner(page, grid)
      await expect(fixture(page)).toHaveScreenshot(
        `data-grid-recipe-focused-cell-${mode}.png`,
      )
      await empty.focus()
      await expect(fixture(page)).toHaveScreenshot(
        `data-grid-recipe-focused-empty-${mode}.png`,
      )
    }
  })

  for (const width of widths) {
    test(`dir="rtl" at ${String(width)}px matches snapshots`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const { grid } = await openRecipe(page, playgroundUrl, { dir: 'rtl' })
      await showEditingStates(page, grid)
      await expect(fixture(page)).toHaveScreenshot(
        `data-grid-recipe-rtl-${String(width)}.png`,
      )
    })
  }

  // LTR at 1280px is the example's own baseline (examples-visual.spec.ts).
  for (const { dir, width } of [
    { dir: 'ltr', width: 390 },
    { dir: 'rtl', width: 1280 },
    { dir: 'rtl', width: 390 },
  ] as const) {
    test(`the column-layout example in ${dir} at ${String(width)}px matches snapshots in light and dark`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      for (const mode of modes) {
        const { preview } = await openColumnLayout(page, playgroundUrl, {
          dir,
          mode,
        })
        await expect(preview).toHaveScreenshot(
          `data-grid-column-layout-${dir}-${String(width)}-${mode}.png`,
        )
      }
    })
  }

  test('forced colors matches snapshots', async ({ page, playgroundUrl }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    const { grid, empty } = await openRecipe(page, playgroundUrl)
    await showEditingStates(page, grid)
    await expect(fixture(page)).toHaveScreenshot(
      'data-grid-recipe-forced-colors.png',
    )
    await empty.focus()
    await expect(fixture(page)).toHaveScreenshot(
      'data-grid-recipe-forced-colors-focused-empty.png',
    )
  })
})
