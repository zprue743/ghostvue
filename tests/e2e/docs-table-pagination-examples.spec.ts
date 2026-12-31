import { expect, test, type Locator, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The Table and Pagination guides lead with themed examples (#452): row
 * headers that name each record, a caption-named scroll region for a wide
 * table, and a pager that changes both the current page and the rows on
 * screen. Headless samples sit under each guide's Advanced section. These
 * checks walk the keyboard path in the built guides at phone and desktop
 * widths in both modes, and in the standalone playground host.
 */

type Mode = 'light' | 'dark'

const ROW_HEADERS_ID = 'table/row-headers'
const OVERFLOW_ID = 'table/contain-horizontal'
const PAGER_ID = 'pagination/themed'

async function openGuide(page: Page, url: string, slug: string, mode: Mode) {
  await page.addInitScript((appearance) => {
    localStorage.setItem('vitepress-theme-appearance', appearance)
  }, mode)
  await page.goto(`${url}/components/${slug}.html`)
  await expect(page.locator('html')).toHaveAttribute('data-ghost-mode', mode)
}

function preview(page: Page, id: string): Locator {
  return page
    .locator(`[data-example-id="${id}"]`)
    .getByTestId('ghost-example-preview')
}

async function expectNoPageOverflow(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
}

async function exampleLayers(page: Page) {
  return page
    .locator('.vp-doc [data-example-id]')
    .evaluateAll((elements) =>
      elements.map((element) => [
        element.getAttribute('data-example-id'),
        element.getAttribute('data-example-layer'),
      ]),
    )
}

/** Every listed example follows the guide's Advanced heading. */
async function followAdvanced(page: Page, ids: readonly string[]) {
  return page.evaluate((exampleIds) => {
    const advanced = document.getElementById('advanced-headless-composition')
    return exampleIds.map((id) => {
      const example = document.querySelector(`[data-example-id="${id}"]`)
      return Boolean(
        advanced &&
        example &&
        advanced.compareDocumentPosition(example) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      )
    })
  }, ids)
}

/**
 * Focus the wide table's region the way a keyboard user meets it and press
 * ArrowRight until the last column header is fully visible. Asserts that
 * the region starts with that header clipped, so the keys did the scrolling.
 */
async function panToLastColumn(page: Page, root: Locator) {
  const region = root.getByRole('region', { name: 'Recent deployments' })
  await expect(region).toHaveAttribute('tabindex', '0')
  const last = region.getByRole('columnheader', { name: 'Updated' })

  const fullyVisible = async () => {
    const [a, b] = await Promise.all([last.boundingBox(), region.boundingBox()])
    if (!a || !b) return false
    return a.x >= b.x - 1 && a.x + a.width <= b.x + b.width + 1
  }
  expect(await fullyVisible()).toBe(false)

  await region.focus()
  await expect(region).toBeFocused()
  const outline = await region.evaluate((element) => ({
    focusVisible: element.matches(':focus-visible'),
    style: getComputedStyle(element).outlineStyle,
  }))
  expect(outline.focusVisible).toBe(true)
  expect(outline.style).not.toBe('none')

  // Keyboard scrolling animates; wait for each press to settle.
  const offset = () => region.evaluate((element) => element.scrollLeft)
  for (let press = 0; press < 60; press += 1) {
    if (await fullyVisible()) break
    const before = await offset()
    await page.keyboard.press('ArrowRight')
    let previous = before
    await expect
      .poll(
        async () => {
          const current = await offset()
          const settled = current > before && current === previous
          previous = current
          return settled
        },
        { intervals: [50] },
      )
      .toBe(true)
  }
  expect(await fullyVisible()).toBe(true)
  await expect(region).toBeFocused()
}

/** Row headers name each record, so a cell's row resolves to its service. */
async function expectRowHeaders(root: Locator) {
  const table = root.getByRole('table', {
    name: 'Service health, last 30 days',
  })
  await expect(table.getByRole('rowheader')).toHaveText([
    'Checkout API',
    'Search',
    'Webhooks',
  ])
  await expect(table.getByRole('row', { name: /^Search/ })).toContainText(
    'Degraded',
  )
}

/**
 * Activate Page 4 from the keyboard, then Next page: each press moves
 * aria-current, swaps the invoice rows, and updates the range, while focus
 * stays on the pressed control. A phone has no room for the page numbers, so
 * Next page takes both steps there.
 */
async function pageWithKeyboard(root: Locator, phone: boolean) {
  const nav = root.getByRole('navigation', { name: 'Invoice pages' })
  const status = root.getByRole('status')
  const rowHeaders = root
    .getByRole('table', { name: 'Invoices' })
    .getByRole('rowheader')

  await expect(nav.locator('[aria-current="page"]')).toHaveText('3')
  await expect(status).toHaveText('Showing 11–15 of 40 invoices')
  await expect(rowHeaders).toHaveCount(5)
  await expect(rowHeaders.first()).toContainText('INV-1211')

  const pageFour = nav.getByRole('button', { name: 'Page 4', exact: true })
  const next = nav.getByRole('button', { name: 'Next page' })
  if (phone) await expect(pageFour).toBeHidden()
  const pressed = phone ? next : pageFour
  await pressed.focus()
  await pressed.press('Enter')
  await expect(pageFour).toHaveAttribute('aria-current', 'page')
  await expect(pressed).toBeFocused()
  await expect(status).toHaveText('Showing 16–20 of 40 invoices')
  await expect(rowHeaders.first()).toContainText('INV-1216')
  await expect(rowHeaders.last()).toContainText('INV-1220')

  await next.focus()
  await next.press('Space')
  await expect(nav.locator('[aria-current="page"]')).toHaveText('5')
  await expect(next).toBeFocused()
  await expect(status).toHaveText('Showing 21–25 of 40 invoices')
  await expect(rowHeaders.first()).toContainText('INV-1221')
}

test.describe('docs Table and Pagination guides', () => {
  test('lead with themed examples, move headless samples to Advanced, and keep anchors', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/table.html`)
      expect(await exampleLayers(page)).toEqual([
        ['table/team-directory', 'themed'],
        [ROW_HEADERS_ID, 'themed'],
        [OVERFLOW_ID, 'themed'],
        ['table/themed', 'themed'],
        ['table/basic', 'headless'],
        ['table/composable', 'headless'],
      ])
      expect(
        await followAdvanced(page, ['table/basic', 'table/composable']),
      ).toEqual([true, true])
      for (const anchor of [
        'basic-use',
        'api',
        'parts',
        'row-headers',
        'horizontal-containment',
        'composable-use',
        'themed-use',
        'styling',
        'accessibility',
        'advanced-headless-composition',
      ]) {
        await expect(page.locator(`.vp-doc [id="${anchor}"]`)).toHaveCount(1)
      }

      await page.goto(`${docs.url}/components/pagination.html`)
      expect(await exampleLayers(page)).toEqual([
        [PAGER_ID, 'themed'],
        ['pagination/controlled', 'themed'],
        ['pagination/page-size', 'themed'],
        ['pagination/ellipsis', 'themed'],
        ['pagination/basic', 'headless'],
      ])
      expect(await followAdvanced(page, ['pagination/basic'])).toEqual([true])
      for (const anchor of [
        'basic-use',
        'controlled-state',
        'page-size',
        'page-links',
        'icons',
        'ellipsis',
        'api',
        'keyboard-and-focus',
        'themed-use',
        'see-also',
        'advanced-headless-composition',
      ]) {
        await expect(page.locator(`.vp-doc [id="${anchor}"]`)).toHaveCount(1)
      }
    } finally {
      await docs.close()
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    for (const { width, height } of [
      { width: 320, height: 800 },
      { width: 1280, height: 900 },
    ]) {
      test(`table regions and keyboard paging work in ${mode} mode at ${String(width)}px`, async ({
        page,
      }) => {
        const docs = await startStaticServer('apps/docs/.vitepress/dist')
        try {
          await page.setViewportSize({ width, height })

          await openGuide(page, docs.url, 'table', mode)
          await expectRowHeaders(preview(page, ROW_HEADERS_ID))
          const overflow = preview(page, OVERFLOW_ID)
          await overflow.scrollIntoViewIfNeeded()
          await panToLastColumn(page, overflow)
          await expectNoPageOverflow(page)
          const tableAxe = await new AxeBuilder({ page })
            .include(
              `[data-example-id="${ROW_HEADERS_ID}"] [data-testid="ghost-example-preview"]`,
            )
            .include(
              `[data-example-id="${OVERFLOW_ID}"] [data-testid="ghost-example-preview"]`,
            )
            .analyze()
          expect(tableAxe.violations).toEqual([])

          await openGuide(page, docs.url, 'pagination', mode)
          const pager = preview(page, PAGER_ID)
          await pager.scrollIntoViewIfNeeded()
          await pageWithKeyboard(pager, width < 600)
          await expectNoPageOverflow(page)
          const pagerAxe = await new AxeBuilder({ page })
            .include('.vp-doc [data-testid="ghost-example-preview"]')
            .analyze()
          expect(pagerAxe.violations).toEqual([])
        } finally {
          await docs.close()
        }
      })
    }
  }

  test('controlled page size keeps the first visible event on screen', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await openGuide(page, docs.url, 'pagination', 'light')
      const root = preview(page, 'pagination/controlled')
      const nav = root.getByRole('navigation', { name: 'Audit log pages' })
      const status = root.getByRole('status')
      await expect(status).toHaveText('Events 26–50 of 120 · page 2 of 5')

      await root.getByRole('button', { name: '10', exact: true }).click()
      await expect(status).toHaveText('Events 21–30 of 120 · page 3 of 12')
      await expect(nav.locator('[aria-current="page"]')).toHaveText('3')

      await nav.getByRole('button', { name: 'Last page' }).click()
      await expect(status).toHaveText('Events 111–120 of 120 · page 12 of 12')
      await root.getByRole('button', { name: '50', exact: true }).click()
      await expect(status).toHaveText('Events 101–120 of 120 · page 3 of 3')
    } finally {
      await docs.close()
    }
  })

  test('the standalone playground host runs the same examples at 320px', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.setViewportSize({ width: 320, height: 800 })

      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(OVERFLOW_ID)}`,
      )
      await panToLastColumn(page, page.getByTestId('ghost-example-preview'))
      await expectNoPageOverflow(page)

      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(ROW_HEADERS_ID)}`,
      )
      await expectRowHeaders(page.getByTestId('ghost-example-preview'))
      await expectNoPageOverflow(page)

      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(PAGER_ID)}`,
      )
      await pageWithKeyboard(page.getByTestId('ghost-example-preview'), true)
      await expectNoPageOverflow(page)
    } finally {
      await playground.close()
    }
  })

  test('the source disclosures teach the themed examples', async ({ page }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/table.html`)
      await openExampleSource(page, OVERFLOW_ID)
      const overflowSource = exampleSourceBlock(page, OVERFLOW_ID)
      await expect(overflowSource).toContainText("} from '@ghostvue/themes'")
      await expect(overflowSource).not.toContainText("from '@ghostvue/vue'")
      await expect(overflowSource).toContainText('contain-horizontal')
      await expect(overflowSource).toContainText(
        '<GhostTableCaption>Recent deployments</GhostTableCaption>',
      )

      await openExampleSource(page, ROW_HEADERS_ID)
      const rowSource = exampleSourceBlock(page, ROW_HEADERS_ID)
      await expect(rowSource).toContainText('scope="row"')
      await expect(rowSource).toContainText('--ghost-space-inset-xs')

      await page.goto(`${docs.url}/components/pagination.html`)
      await openExampleSource(page, PAGER_ID)
      const pagerSource = exampleSourceBlock(page, PAGER_ID)
      await expect(pagerSource).toContainText('GhostPagination')
      await expect(pagerSource).toContainText("from '@ghostvue/themes'")
      await expect(pagerSource).toContainText('invoices.slice(')
    } finally {
      await docs.close()
    }
  })
})
