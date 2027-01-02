import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { AxeBuilder } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { paintedColor } from '../support/painted-color'
import { palettes, paletteCss, themeName } from '../support/palettes'
import {
  expect,
  gotoPlaygroundSection,
  playgroundTest as test,
} from '../support/playground'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * GhostDiff browser evidence (docs/components/diff-spec.md, "Test plan").
 * Scrolling, wrapping and copying run on the registered examples; line endings
 * and right-to-left run on the playground DiffReference fixture.
 */

const FILE = 'diff/file-change' satisfies GhostExampleId
const HIGHLIGHTED = 'diff/highlighted' satisfies GhostExampleId
const PROSE = 'diff/prose' satisfies GhostExampleId
const LINE_ENDINGS = 'diff/line-endings' satisfies GhostExampleId
const WORDS = 'diff/changed-words' satisfies GhostExampleId
const COMMENTS = 'diff/comments' satisfies GhostExampleId
const REVIEW = 'diff/review-actions' satisfies GhostExampleId
const SIDES = 'diff/side-by-side' satisfies GhostExampleId
const HUNKS = 'diff/server-hunks' satisfies GhostExampleId
const HEADLESS = 'diff/headless' satisfies GhostExampleId

async function openDiff(
  page: Page,
  playgroundUrl: string,
  id: GhostExampleId,
  mode?: 'light' | 'dark',
): Promise<Locator> {
  const preview = await waitForExamplePreview(page, playgroundUrl, id, mode)
  const diff = preview.locator('.ghost-diff')
  await expect(diff).toBeVisible()
  return diff
}

async function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
}

async function axeViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .include('.ghost-diff')
    .analyze()
  return results.violations.map((violation) => violation.id)
}

/**
 * Drags from the start of one line to the room beside another, and copies.
 */
async function copyByDragging(
  page: Page,
  first: Locator,
  last: Locator,
): Promise<string[]> {
  await first.scrollIntoViewIfNeeded()
  const from = await first.boundingBox()
  const to = await last.locator('xpath=..').boundingBox()
  if (!from || !to) throw new Error('The lines are not laid out')
  await page.mouse.move(from.x + 1, from.y + 5)
  await page.mouse.down()
  await page.mouse.move(to.x + 30, to.y + 5, { steps: 5 })
  await page.mouse.move(to.x + to.width - 6, to.y + to.height - 5, {
    // Firefox skips the last of the moves, so it has to be a small one.
    steps: 20,
  })
  await page.mouse.up()
  return pasted(page)
}

/**
 * What a text field gets from the selection. Reading the clipboard itself needs
 * a permission that only Chromium has.
 */
async function pasted(page: Page): Promise<string[]> {
  await page.keyboard.press('ControlOrMeta+C')
  await page.evaluate(() => {
    const field = document.createElement('textarea')
    field.id = 'pasted'
    document.body.append(field)
  })
  const field = page.locator('#pasted')
  await field.focus()
  await page.keyboard.press('ControlOrMeta+V')
  await expect(field).not.toHaveValue('')
  // Some browsers end the text with the break of its last line.
  return (await field.inputValue()).replace(/\n$/, '').split('\n')
}

test.describe('GhostDiff @component:GhostDiff', () => {
  test('exposes each line as a table row with its number, change and text @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const diff = await openDiff(page, playgroundUrl, FILE)
    const table = diff.getByRole('table', { name: 'Changes in src/session.ts' })
    await expect(table.getByRole('columnheader')).toHaveText([
      'Old line',
      'New line',
      'Change',
      'Text',
    ])
    const removed = table.locator('[data-change="removed"]').first()
    await expect(removed).toMatchAriaSnapshot(`
      - row:
        - cell "1"
        - cell
        - cell "Removed"
        - cell "import { createHash } from 'node:crypto'"
    `)
    const added = table.locator('[data-change="added"]').first()
    await expect(added).toMatchAriaSnapshot(`
      - row:
        - cell
        - cell "1"
        - cell "Added"
        - cell "import { randomBytes } from 'node:crypto'"
    `)
    await expect(diff.locator('[data-part="summary"]')).toHaveText(
      '4 added, 2 removed',
    )
  })

  test('hunks from a server show their numbers, the skipped lines and the changed words @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const diff = await openDiff(page, playgroundUrl, HUNKS)
    const table = diff.getByRole('table', { name: 'Changes in prices.csv' })
    await expect(table.locator('[data-part="gap"]')).toHaveText([
      '1203 unchanged lines',
      '29310 unchanged lines',
      '17692 unchanged lines',
    ])
    await expect(table.locator('[data-change="removed"]')).toMatchAriaSnapshot(`
      - row:
        - cell "1205"
        - cell
        - cell "Removed"
        - cell "SKU-1204,Floor lamp,129.00,in stock"
    `)
    await expect(
      table.locator('[data-change="added"] [data-part="after-line"]'),
    ).toHaveText(['1205', '30518'])
    await expect(table.locator('mark')).toHaveText(['129', '119'])
    await expect(diff.locator('[data-part="summary"]')).toHaveText(
      '2 added, 1 removed',
    )
  })

  test('a long line scrolls by keyboard inside a named region at 390 px, and the page does not @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const diff = await openDiff(page, playgroundUrl, FILE)
    const viewport = diff.getByRole('region', {
      name: 'Changes in src/session.ts',
    })
    await expect(viewport).toHaveAttribute('tabindex', '0')
    expect(await pageOverflow(page)).toBe(0)

    await diff.getByRole('button', { name: 'Accept' }).focus()
    await page.keyboard.press('Tab')
    await expect(viewport).toBeFocused()
    await page.keyboard.press('ArrowRight')
    const scrollLeft = () => viewport.evaluate((element) => element.scrollLeft)
    await expect.poll(scrollLeft).toBeGreaterThan(0)
    // WebKit goes on to the right for a moment after the key, by more or less.
    await expect(async () => {
      await page.keyboard.press('ArrowLeft')
      expect(await scrollLeft()).toBe(0)
    }).toPass()
    await page.keyboard.press('Shift+Tab')
    await expect(diff.getByRole('button', { name: 'Accept' })).toBeFocused()

    // With room for every line it stops being a region and a tab stop.
    await page.setViewportSize({ width: 1280, height: 844 })
    const element = diff.locator('[data-part="viewport"]')
    await expect(element).toHaveAttribute('data-overflow', 'none')
    await expect(element).not.toHaveAttribute('tabindex')
    await expect(element).not.toHaveAttribute('role')
  })

  test('a text without a change scrolls by keyboard in a named region at 390 px @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await gotoPlaygroundSection(page, playgroundUrl, 'Diff')
    const diff = page.getByTestId('diff-unchanged')
    await expect(diff).toContainText('No changed lines')
    await expect(diff.getByRole('row')).toHaveCount(3)
    const viewport = diff.getByRole('region', {
      name: 'Changes in unchanged.yml',
    })
    await expect(viewport).toHaveAttribute('tabindex', '0')
    await viewport.focus()
    await page.keyboard.press('ArrowRight')
    await expect
      .poll(() => viewport.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0)
  })

  test('a text without a change has no axe violations', async ({
    page,
    playgroundUrl,
  }) => {
    // Narrow, so the scrolling region and its tab stop are scanned too.
    await page.setViewportSize({ width: 390, height: 844 })
    await gotoPlaygroundSection(page, playgroundUrl, 'Diff')
    await expect(
      page.getByRole('region', { name: 'Changes in unchanged.yml' }),
    ).toBeVisible()
    const results = await new AxeBuilder({ page })
      .include('[data-testid="diff-unchanged"]')
      .analyze()
    expect(results.violations.map(({ id }) => id)).toEqual([])
  })

  test('wrap keeps long paragraphs inside the width at 390 px @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const diff = await openDiff(page, playgroundUrl, PROSE)
    await expect(diff.locator('[data-part="viewport"]')).toHaveAttribute(
      'data-overflow',
      'none',
    )
    expect(await pageOverflow(page)).toBe(0)
  })

  test('Chromium: copying a selection across a skipped run, or all of the table, gives only line text', async ({
    page,
    context,
    playgroundUrl,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const diff = await openDiff(page, playgroundUrl, FILE)
    await expect(diff.locator('[data-part="gap"]').first()).toBeVisible()

    const lines = await diff
      .locator('[data-part="text"]')
      .evaluateAll((elements) => elements.map((element) => element.textContent))
    await diff.locator('[data-part="table"]').evaluate((table) => {
      getSelection()?.selectAllChildren(table)
    })
    await page.keyboard.press('ControlOrMeta+C')
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    // Exact text: indentation and blank lines have to survive too.
    expect(lines).toContain('')
    expect(copied.replace(/\n$/, '').split('\n')).toEqual(lines)
  })

  test('copying a dragged selection gives each line on its own, with blank ones @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1000 })
    for (const id of [FILE, WORDS] as const) {
      const diff = await openDiff(page, playgroundUrl, id)
      const texts = diff.locator('[data-part="text"]')
      const count = await texts.count()
      const lines = await texts.evaluateAll((elements) =>
        elements.map((element) => element.textContent),
      )
      expect(lines, id).toContain('')
      expect(
        await copyByDragging(page, texts.first(), texts.nth(count - 1)),
        id,
      ).toEqual(lines)
    }
  })

  test('reports a change of line endings instead of saying nothing', async ({
    page,
    playgroundUrl,
  }) => {
    const diff = await openDiff(page, playgroundUrl, LINE_ENDINGS)
    await expect(diff).toContainText('No changed lines')
    await expect(diff).toContainText(
      '2 lines differ only in their line ending.',
    )
    await expect(diff.getByRole('table')).toHaveCount(0)
    expect(await axeViolations(page)).toEqual([])
  })

  test('keeps numbers before text on a right-to-left page @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'Diff')
    const row = page
      .getByTestId('diff-rtl')
      .locator('[data-part="line"]')
      .first()
    const number = await row.locator('[data-part="before-line"]').boundingBox()
    const text = await row.locator('[data-part="content"]').boundingBox()
    if (!number || !text) throw new Error('The row is not laid out')
    expect(number.x).toBeLessThan(text.x)
  })

  test('keeps the file name and the counts readable on a right-to-left page @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'Diff')
    const diff = page.getByTestId('diff-rtl')
    // Both start with a character that has no direction of its own, so the
    // page would move it to the other end.
    for (const [part, text] of [
      ['title', '.config.yml'],
      ['summary', '1 added, 1 removed'],
    ] as const) {
      const element = diff.locator(`[data-part="${part}"]`)
      await expect(element).toHaveText(text)
      const [first, last] = await element.evaluate((root) => {
        const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        let node = texts.nextNode() as Text
        // Vue marks the ends of a slot with empty text nodes.
        while (node.data === '') node = texts.nextNode() as Text
        const left = (index: number) => {
          const range = document.createRange()
          range.setStart(node, index)
          range.setEnd(node, index + 1)
          return range.getBoundingClientRect().left
        }
        return [left(0), left(node.data.length - 1)] as const
      })
      expect(first, part).toBeLessThan(last)
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`has no axe violations in ${mode} mode`, async ({
      page,
      playgroundUrl,
    }) => {
      // Narrow, so the scrolling region and its tab stop are scanned too.
      await page.setViewportSize({ width: 390, height: 844 })
      for (const id of [
        FILE,
        HIGHLIGHTED,
        PROSE,
        WORDS,
        COMMENTS,
        REVIEW,
        SIDES,
        HEADLESS,
      ] as const) {
        await openDiff(page, playgroundUrl, id, mode)
        expect(await axeViolations(page), id).toEqual([])
      }
    })
  }

  test('forced colors keep the signs and a solid edge on changed rows only', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const diff = await openDiff(page, playgroundUrl, FILE)
    const edge = (change: string) =>
      diff
        .locator(`[data-change="${change}"] > [data-part="before-line"]`)
        .first()
        .evaluate((cell) => getComputedStyle(cell).borderInlineStartColor)
    const canvas = await page.evaluate(() => {
      const probe = document.createElement('i')
      probe.style.color = 'Canvas'
      document.body.append(probe)
      return getComputedStyle(probe).color
    })
    expect(await edge('unchanged')).toBe(canvas)
    expect(await edge('added')).not.toBe(canvas)
    expect(await edge('removed')).not.toBe(canvas)
    await expect(diff.getByText('+', { exact: true }).first()).toBeVisible()
    expect(await axeViolations(page)).toEqual([])
  })

  test('changed words have a line under them and readable text in every palette and mode', async ({
    page,
    playgroundUrl,
  }) => {
    const diff = await openDiff(page, playgroundUrl, WORDS)
    await expect(diff.locator('mark')).toHaveText([
      '14',
      '4242',
      'questions',
      '21',
      '1881',
      'a question about your invoice',
    ])
    const host = page.locator('[data-ghost-theme]', { has: diff }).last()
    for (const palette of palettes) {
      const css = await paletteCss(palette)
      if (css) await page.addStyleTag({ content: css })
      for (const mode of ['light', 'dark'] as const) {
        await host.evaluate(
          (element, [theme, value]) => {
            element.setAttribute('data-ghost-theme', theme)
            element.setAttribute('data-ghost-mode', value)
          },
          [themeName(palette), mode] as const,
        )
        for (const change of ['removed', 'added']) {
          const word = diff.locator(`[data-change="${change}"] mark`).first()
          const style = await word.evaluate((element) => {
            const own = getComputedStyle(element)
            const row = element.closest('tr')
            return {
              text: own.color,
              tint: own.backgroundColor,
              line: own.textDecorationLine,
              row: row ? getComputedStyle(row).backgroundColor : '',
            }
          })
          const name = `${palette} ${mode} ${change}`
          const row = await paintedColor(word, [{ color: style.row }])
          const tint = await paintedColor(word, [
            { color: style.row },
            { color: style.tint },
          ])
          expect(style.line, name).toBe('underline')
          expect.soft(tint, name).not.toBe(row)
          expect
            .soft(
              wcagContrastRatio(
                await paintedColor(word, [{ color: style.text }]),
                tint,
              ),
              name,
            )
            .toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })

  test('Chromium: copied lines keep every character between the marks, and the line under a word stays in forced colors', async ({
    page,
    context,
    playgroundUrl,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.emulateMedia({ forcedColors: 'active' })
    const diff = await openDiff(page, playgroundUrl, WORDS)
    await expect(diff.locator('mark').first()).toHaveCSS(
      'text-decoration-line',
      'underline',
    )
    await diff.locator('[data-part="table"]').evaluate((table) => {
      getSelection()?.selectAllChildren(table)
    })
    await page.keyboard.press('ControlOrMeta+C')
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(copied.replace(/\n$/, '').split('\n')).toEqual([
      'Hi Maya,',
      '',
      'Your invoice INV-1048 is due on March 14. We will charge the card ending in 4242.',
      'Reply to this email if you have questions.',
      'Your invoice INV-1048 is due on March 21. We will charge the card ending in 1881.',
      'Reply to this email if you have a question about your invoice.',
    ])
  })

  /** Whether an element is completely inside the visible part of a viewport. */
  async function isInView(viewport: Locator, element: Locator) {
    const outer = await viewport.boundingBox()
    const inner = await element.boundingBox()
    if (!outer || !inner) throw new Error('Not laid out')
    return (
      inner.width > 0 &&
      inner.x >= outer.x &&
      inner.x + inner.width <= outer.x + outer.width
    )
  }

  test('content below a line stays in view at 390 px while the code scrolls, also before it is measured @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const diff = await openDiff(page, playgroundUrl, COMMENTS)
    const viewport = diff.locator('[data-part="viewport"]')
    // Its controls can be reached, so the viewport itself is no tab stop.
    await expect(viewport).toHaveAttribute('data-overflow', 'horizontal')
    await expect(viewport).not.toHaveAttribute('tabindex')
    const button = diff.getByRole('button', { name: 'Comment on new line 2' })
    const content = diff.locator('[data-part="below"] > div').first()
    expect(await isInView(viewport, button)).toBe(true)
    await expect
      .poll(() =>
        content.evaluate((element) => element.getBoundingClientRect().width),
      )
      .toBe(await viewport.evaluate((element) => element.clientWidth))

    await viewport.evaluate((element) => {
      element.scrollLeft = element.scrollWidth
    })
    expect(await viewport.evaluate((element) => element.scrollLeft)).not.toBe(0)
    expect(await isInView(viewport, button)).toBe(true)
    expect(await isInView(viewport, content)).toBe(true)
    expect(await pageOverflow(page)).toBe(0)

    // Server markup has no measured width: the content is as wide as the table.
    await viewport.evaluate((element) => {
      element.scrollLeft = 0
      element.style.removeProperty('--_ghost-diff-visible-width')
    })
    expect(await isInView(viewport, button)).toBe(true)
  })

  test('content below a line starts at the left on a right-to-left page and follows a parent that sizes to its content @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await gotoPlaygroundSection(page, playgroundUrl, 'Diff')
    const rtl = page.getByTestId('diff-rtl-below')
    const viewport = rtl.locator('[data-part="viewport"]')
    const accept = rtl.getByRole('button', { name: 'Accept' })
    await expect(viewport).toHaveAttribute('data-overflow', 'horizontal')
    expect(await isInView(viewport, accept)).toBe(true)
    const [outer, inner] = [
      await viewport.boundingBox(),
      await accept.boundingBox(),
    ]
    expect((inner?.x ?? Infinity) - (outer?.x ?? 0)).toBeLessThan(40)

    await page.setViewportSize({ width: 1280, height: 844 })
    const fit = page.getByTestId('diff-fit')
    const width = async () => (await fit.boundingBox())?.width ?? 0
    const long = await width()
    const change = fit.getByRole('button', { name: 'Change the length' })
    await change.click()
    // The measured width must not hold the parent open.
    await expect.poll(width).toBeLessThan(long - 50)
    await expect(change).toBeInViewport({ ratio: 1 })
    await change.click()
    await expect.poll(width).toBe(long)
  })

  test('a review decides one change per press, by keyboard, with two waiting at once @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const diff = await openDiff(page, playgroundUrl, REVIEW)
    const button = (name: string) =>
      diff.getByRole('button', { name, exact: true })
    const first = button('Accept change at new line 3')
    const second = button('Reject change at new line 6')
    const last = button('Accept change at old line 8')
    const status = page.getByRole('status')
    const submit = page.getByRole('button', { name: 'Submit review' })

    // Refused: nothing is decided, and the focus stays.
    await page.getByLabel('Refuse the next request').check()
    await first.press('Enter')
    await expect(first).toHaveAttribute('aria-busy', 'true')
    await expect(status).toHaveText(
      'Change at new line 3 was not saved. Try again.',
    )
    await expect(first).toBeFocused()
    await expect(first).toHaveAttribute('aria-pressed', 'false')

    // Pressed twice, with another change waiting at the same time.
    await first.press('Enter')
    await first.press('Enter')
    await second.press('Space')
    await expect(first).toHaveAttribute('aria-busy', 'true')
    await expect(second).toHaveAttribute('aria-busy', 'true')
    await expect(first).toHaveAttribute('aria-pressed', 'true')
    await expect(second).toHaveAttribute('aria-pressed', 'true')
    await expect(second).toBeFocused()
    await expect(last).toHaveAttribute('aria-pressed', 'false')
    await expect(submit).toBeDisabled()

    await last.press('Enter')
    await expect(submit).toBeEnabled()
    await page.getByLabel('Use the new line endings').check()
    await submit.press('Enter')
    await expect(diff).toContainText('No changed lines')
    await expect(status).toHaveText('Review submitted.')
    // The reviewed text stays, with nothing marked.
    await expect(diff.getByRole('table')).toContainText('replicas: 4')
    await expect(
      diff.locator('[data-change="added"], [data-change="removed"]'),
    ).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: 'Start again' }),
    ).toBeFocused()

    // Other texts: the old decisions are gone.
    await page.keyboard.press('Enter')
    await expect(first).toHaveAttribute('aria-pressed', 'false')
    await expect(submit).toBeDisabled()
  })

  test('a comment stays at its side and line, and focus returns to its button @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const diff = await openDiff(page, playgroundUrl, COMMENTS)
    const thread = (name: string) => diff.getByRole('list', { name })
    await expect(thread('Comments on old line 2')).toHaveText(/600/)
    await expect(thread('Comments on new line 2')).toHaveText(/1200/)
    // The row after a thread's line holds the thread.
    await expect(
      diff
        .locator('[data-change="removed"] + [data-part="below-row"]')
        .getByRole('list'),
    ).toHaveAccessibleName('Comments on old line 2')

    const button = diff.getByRole('button', { name: 'Comment on new line 8' })
    const field = diff.getByLabel('Comment on new line 8')
    await button.press('Enter')
    await expect(field).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(button).toBeFocused()

    await button.press('Enter')
    await page.keyboard.type('Add some jitter?')
    await diff.getByRole('button', { name: 'Add comment' }).press('Enter')
    await expect(thread('Comments on new line 8')).toHaveText(
      /You\s*Add some jitter\?/,
    )
    await expect(button).toBeFocused()
    await expect(thread('Comments on new line 2')).not.toHaveText(/jitter/)
  })
})

for (const [name, isSideBySide] of [
  ['GhostDiff', false],
  ['GhostDiffSideBySide', true],
] as const) {
  test(`${name}: Tab and Shift+Tab go through the header and the controls below the lines`, async ({
    page,
    playgroundUrl,
  }) => {
    const diff = await openDiff(page, playgroundUrl, SIDES)
    const view = diff.getByRole('button', { name: 'Side by side' })
    if (!isSideBySide) await view.click()
    await expect(view).toHaveAttribute('aria-pressed', String(isSideBySide))
    const reviewed = (change: number) =>
      diff.getByRole('button', { name: `Reviewed change ${String(change)}` })
    const stops = [view, reviewed(1), reviewed(2)]

    if (isSideBySide) {
      // Content that is too wide makes the viewport a named region and a stop.
      // The unified view of this example wraps, so its viewport is none.
      await diff
        .locator('[data-part="below"] > div')
        .first()
        .evaluate((below) => {
          const wide = document.createElement('pre')
          wide.textContent = 'wide '.repeat(200)
          below.append(wide)
        })
      const region = diff.getByRole('region', { name: 'Changes in' })
      await expect(region).toHaveAttribute('tabindex', '0')
      stops.splice(1, 0, region)
      await region.focus()
      const scrollLeft = () => region.evaluate((box) => box.scrollLeft)
      await page.keyboard.press('ArrowRight')
      await expect.poll(scrollLeft).toBeGreaterThan(0)
      await page.keyboard.press('ArrowLeft')
      await expect.poll(scrollLeft).toBe(0)
    }

    await view.focus()
    for (const stop of stops.slice(1)) {
      await page.keyboard.press('Tab')
      await expect(stop).toBeFocused()
    }
    for (const stop of stops.slice(0, -1).reverse()) {
      await page.keyboard.press('Shift+Tab')
      await expect(stop).toBeFocused()
    }
  })
}

test.describe('GhostDiffSideBySide @component:GhostDiffSideBySide', () => {
  /** The playground fixture, with its parent and its diff. */
  async function openSides(page: Page, playgroundUrl: string) {
    await page.setViewportSize({ width: 1400, height: 900 })
    await gotoPlaygroundSection(page, playgroundUrl, 'Diff')
    const parent = page.getByTestId('diff-sides')
    const diff = parent.locator('.ghost-diff')
    // Wide enough for two sides, whatever room the playground page leaves.
    await parent.evaluate((element) => (element.style.width = '900px'))
    await expect(diff).toHaveAttribute('data-layout', 'side-by-side')
    return { parent, diff }
  }

  test('reads a line and its replacement by row, and one file by column @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    const diff = await openDiff(page, playgroundUrl, SIDES)
    const table = diff.getByRole('table', { name: 'Changes in returns.md' })
    await expect(table.getByRole('columnheader')).toHaveText([
      'Old line',
      'Old text',
      'New line',
      'New text',
    ])
    await expect(table.getByRole('row').filter({ hasText: 'within 14 days' }))
      .toMatchAriaSnapshot(`
      - row:
        - cell "3"
        - cell /Removed\\s*You can return any item within 14 days of delivery\\./
        - cell "3"
        - cell /Added\\s*You can return any item within 30 days of delivery\\./
    `)
    // A line without a counterpart is beside one empty cell.
    await expect(table.getByRole('row').filter({ hasText: 'Choose the items' }))
      .toMatchAriaSnapshot(`
      - row:
        - cell
        - cell "8"
        - cell /Added\\s*Choose the items/
    `)
    const boxes = await table
      .locator('[data-side]')
      .evaluateAll((cells) =>
        cells.map((cell) => Math.round(cell.getBoundingClientRect().width)),
      )
    expect(Math.max(...boxes) - Math.min(...boxes)).toBeLessThanOrEqual(1)
  })

  test('the example switches the view, and its button keeps the focus @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    const diff = await openDiff(page, playgroundUrl, SIDES)
    const button = diff.getByRole('button', { name: 'Side by side' })
    await button.press('Enter')
    await expect(diff).not.toHaveAttribute('data-layout')
    await expect(button).toBeFocused()
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await button.press('Enter')
    await expect(diff).toHaveAttribute('data-layout', 'side-by-side')
    await expect(button).toBeFocused()
  })

  test('a selection copies only the side it starts on, with blank lines, past content below a line @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    for (const side of ['before', 'after'] as const) {
      const { diff } = await openSides(page, playgroundUrl)
      const texts = diff.locator(`[data-side="${side}"] > [data-part="text"]`)
      const last = side === 'before' ? 'timeout: 30' : 'retries: 3'
      const copied = await copyByDragging(
        page,
        texts.first(),
        texts.filter({ hasText: last }),
      )
      expect(copied, side).toEqual(
        side === 'before'
          ? ['# Limits', '', 'requests: 600', 'burst: 50', '', 'timeout: 30']
          : ['# Limits', '', 'requests: 1200', '', 'timeout: 30', 'retries: 3'],
      )
    }
  })

  test('a selection that goes on beside the diff keeps the text there, and one that ends in the gap below does not @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    for (const goesOn of [true, false]) {
      const { parent, diff } = await openSides(page, playgroundUrl)
      await parent.evaluate((element) => {
        const next = document.createElement('p')
        next.textContent = 'Text after the diff'
        next.style.marginBlock = '40px'
        element.after(next)
      })
      const next = page.getByText('Text after the diff')
      const first = diff
        .locator('[data-side="after"] > [data-part="text"]')
        .filter({ hasText: 'timeout: 30' })
      await next.scrollIntoViewIfNeeded()
      const from = await first.boundingBox()
      const table = await diff.locator('table').boundingBox()
      const to = await next.boundingBox()
      if (!from || !table || !to) throw new Error('The page is not laid out')
      await page.mouse.move(from.x + 1, from.y + 5)
      await page.mouse.down()
      await page.mouse.move(
        table.x + table.width - 6,
        goesOn ? to.y + to.height - 3 : table.y + table.height + 12,
        { steps: 40 },
      )
      await page.mouse.up()
      const copied = await pasted(page)
      const note = `note: ${'long '.repeat(60)}`
      if (goesOn) {
        for (const line of ['timeout: 30', 'retries: 3', note.trim()]) {
          expect(copied.map((each) => each.trim())).toContain(line)
        }
        expect(copied.join('\n')).toContain('Text after')
      } else {
        expect(copied).toEqual(['timeout: 30', 'retries: 3', note])
      }
    }
  })

  test('selecting the whole page after a press in the diff copies the text around it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { diff } = await openSides(page, playgroundUrl)
    await diff
      .locator('[data-side="after"] > [data-part="text"]')
      .first()
      .click()
    await page.keyboard.press('ControlOrMeta+A')
    const copied = (await pasted(page)).join('\n')
    expect(copied).toContain('Old and new text beside each other')
    expect(copied).toContain('retries: 3')
  })

  test('a part of one line, and of a comment, copies as selected @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { diff } = await openSides(page, playgroundUrl)
    const comment = diff.getByText('Was it ever reached?')
    expect(await copyByDragging(page, comment, comment)).toEqual([
      'Was it ever reached?',
    ])
    await page.locator('#pasted').evaluate((field) => {
      field.remove()
    })
    // From the middle of one line to the middle of another.
    const text = (value: string) =>
      diff
        .locator('[data-side="before"] > [data-part="text"]')
        .filter({ hasText: value })
    await text('requests: 600').click()
    await text('requests: 600').evaluate(
      (first, last) => {
        const node = (element: Node) =>
          document
            .createTreeWalker(element, NodeFilter.SHOW_TEXT, (each) =>
              each.nodeValue ? 1 : 2,
            )
            .nextNode() as Text
        getSelection()?.setBaseAndExtent(node(first), 10, node(last), 5)
      },
      await text('burst: 50').elementHandle(),
    )
    expect(await pasted(page)).toEqual(['600', 'burst'])
  })

  test('one resize changes the layout at most once in every kind of parent', async ({
    page,
    playgroundUrl,
  }) => {
    const { parent, diff } = await openSides(page, playgroundUrl)
    await diff.evaluate((element) => {
      const counter = window as unknown as { __layouts: number }
      counter.__layouts = 0
      new MutationObserver((records) => {
        counter.__layouts += records.length
      }).observe(element, { attributeFilter: ['data-layout'] })
    })
    const changes = () =>
      page.evaluate(
        () => (window as unknown as { __layouts: number }).__layouts,
      )
    for (const text of ['long', 'short']) {
      if (text === 'short') {
        await page.getByRole('button', { name: 'Change the length' }).click()
      }
      for (const css of [
        'display: block',
        'display: flex',
        'display: grid; justify-items: start',
        'display: flex; flex-direction: column; align-items: flex-start',
      ]) {
        for (const width of [900, 760, 735, 600, 390, 760, 900]) {
          const count = await changes()
          await parent.evaluate(
            (element, style) => {
              element.style.cssText = style
            },
            `${css}; width: ${String(width)}px`,
          )
          // Two frames: one for the measurement, one for a second change.
          await page.evaluate(
            () =>
              new Promise<void>((resolve) => {
                let frames = 5
                const next = () => {
                  if ((frames -= 1) > 0) requestAnimationFrame(next)
                  else resolve()
                }
                next()
              }),
          )
          const name = `${text}, ${css}, ${String(width)}px`
          expect(await changes(), name).toBeLessThanOrEqual(count + 1)
          expect(await diff.getAttribute('data-layout'), name).toBe(
            width >= 720 ? 'side-by-side' : 'one-column',
          )
          expect(
            await diff.evaluate((element: HTMLElement) => element.offsetWidth),
            name,
          ).toBe(width)
          expect(
            await parent.evaluate(
              (element) => element.scrollWidth - element.clientWidth,
            ),
            name,
          ).toBe(0)
        }
      }
    }
  })

  test('a field in the table keeps its focus and its text while the width changes @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { parent, diff } = await openSides(page, playgroundUrl)
    const field = diff.getByLabel('Reply')
    await field.fill('Once, in May')
    await parent.evaluate((element) => (element.style.width = '390px'))
    await expect
      .poll(() => diff.evaluate((element: HTMLElement) => element.offsetWidth))
      .toBe(390)
    await page.keyboard.type('.')
    await expect(field).toBeFocused()
    await expect(field).toHaveValue('Once, in May.')
    await expect(diff).toHaveAttribute('data-layout', 'side-by-side')
    // The layout follows once the focus is elsewhere.
    await field.blur()
    await expect(diff).toHaveAttribute('data-layout', 'one-column')
  })

  test('is one column at 320 px and with the page at 200%, and never scrolls sideways', async ({
    page,
    playgroundUrl,
  }) => {
    for (const [width, zoom] of [
      [320, '1'],
      [1280, '2'],
      [1600, '1'],
    ] as const) {
      await page.setViewportSize({ width, height: 900 })
      const diff = await openDiff(page, playgroundUrl, SIDES)
      await page.evaluate((value) => {
        document.documentElement.style.zoom = value
      }, zoom)
      const name = `${String(width)}px at ${zoom}`
      await expect(diff, name).toHaveAttribute(
        'data-layout',
        width === 1600 ? 'side-by-side' : 'one-column',
      )
      expect(await pageOverflow(page), name).toBe(0)
      expect(
        await diff
          .locator('[data-part="viewport"]')
          .evaluate((element) => element.scrollWidth - element.clientWidth),
        name,
      ).toBe(0)
    }
  })

  test('a long word below a line wraps, and wider content scrolls by keyboard in a named region @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 })
      const diff = await openDiff(page, playgroundUrl, SIDES)
      const viewport = diff.locator('[data-part="viewport"]')
      const fill = (html: string) =>
        diff.locator('[data-part="below"] > div').evaluateAll((all, inner) => {
          for (const element of all) element.innerHTML = inner
        }, html)

      await fill(`<p>https://example.com/${'path'.repeat(80)}</p>`)
      expect(
        await viewport.evaluate((box) => box.scrollWidth - box.clientWidth),
      ).toBe(0)
      await expect(viewport).toHaveAttribute('data-overflow', 'none')
      await expect(viewport).not.toHaveAttribute('tabindex')

      await fill(`<pre>${'wide '.repeat(100)}</pre>`)
      const region = diff.getByRole('region', { name: 'Changes in' })
      await expect(region).toHaveAttribute('tabindex', '0')
      await region.focus()
      await page.keyboard.press('ArrowRight')
      await expect
        .poll(() => region.evaluate((box) => box.scrollLeft))
        .toBeGreaterThan(0)
      expect(await axeViolations(page)).toEqual([])

      await fill('<button type="button">Reply</button>')
      await expect(viewport).not.toHaveAttribute('tabindex')
    }
  })

  test('old text is on the left on a right-to-left page @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { diff } = await openSides(page, playgroundUrl)
    const old = await diff.locator('[data-side="before"]').first().boundingBox()
    const next = await diff.locator('[data-side="after"]').first().boundingBox()
    if (!old || !next) throw new Error('The sides are not laid out')
    expect(old.x + old.width).toBeLessThan(next.x)
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`both sides have no axe violations, and changed lines, empty cells and unchanged lines differ in ${mode} mode`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      const diff = await openDiff(page, playgroundUrl, SIDES, mode)
      await expect(diff).toHaveAttribute('data-layout', 'side-by-side')
      expect(await axeViolations(page)).toEqual([])
      const background = (selector: string) =>
        diff
          .locator(selector)
          .first()
          .evaluate((cell) => getComputedStyle(cell).backgroundColor)
      const colors = await Promise.all(
        [
          '[data-side="before"][data-change="removed"]',
          '[data-side="after"][data-change="added"]',
          '[data-part="empty"]',
          '[data-change="unchanged"]',
        ].map(background),
      )
      expect(new Set(colors).size).toBe(4)
      // The number has the color of its line.
      expect(
        await background('[data-part="before-line"][data-change="removed"]'),
      ).toBe(colors[0])
    })
  }

  test('forced colors keep signs, and edges on changed lines only', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.emulateMedia({ forcedColors: 'active' })
    const diff = await openDiff(page, playgroundUrl, SIDES)
    const edge = (side: string, change: string) =>
      diff
        .locator(`[data-part="${side}-line"][data-change="${change}"]`)
        .first()
        .evaluate((cell) => getComputedStyle(cell).borderInlineStartColor)
    const plain = await edge('before', 'unchanged')
    expect(await edge('after', 'unchanged')).toBe(plain)
    expect(await edge('before', 'removed')).not.toBe(plain)
    expect(await edge('after', 'added')).not.toBe(plain)
    await expect(diff.getByText('+', { exact: true }).first()).toBeVisible()
    await expect(diff.getByText('-', { exact: true }).first()).toBeVisible()
  })
})
