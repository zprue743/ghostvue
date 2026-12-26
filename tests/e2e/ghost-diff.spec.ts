import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { AxeBuilder } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import {
  expect,
  gotoPlaygroundSection,
  playgroundTest as test,
} from '../support/playground'

/*
 * GhostDiff browser evidence (docs/components/diff-spec.md, "Test plan").
 * Scrolling, wrapping and copying run on the registered examples; line endings
 * and right-to-left run on the playground DiffReference fixture.
 */

const FILE = 'diff/file-change' satisfies GhostExampleId
const HIGHLIGHTED = 'diff/highlighted' satisfies GhostExampleId
const PROSE = 'diff/prose' satisfies GhostExampleId
const LINE_ENDINGS = 'diff/line-endings' satisfies GhostExampleId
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
    await expect
      .poll(() => viewport.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0)

    // With room for every line it stops being a region and a tab stop.
    await page.setViewportSize({ width: 1280, height: 844 })
    const element = diff.locator('[data-part="viewport"]')
    await expect(element).toHaveAttribute('data-overflow', 'none')
    await expect(element).not.toHaveAttribute('tabindex')
    await expect(element).not.toHaveAttribute('role')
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
      for (const id of [FILE, HIGHLIGHTED, PROSE, HEADLESS] as const) {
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
})
