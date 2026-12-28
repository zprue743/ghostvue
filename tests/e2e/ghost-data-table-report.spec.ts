import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Total row, nested rows and filter choices (DataTable spec "Report and layout
 * amendment", evidence tables) on apps/playground/data-table-report.html and
 * on the examples of the guide.
 */

interface ReportFixture {
  insert: () => Promise<void>
}

declare global {
  interface Window {
    reportFixture: ReportFixture
  }
}

async function open(page: Page, url: string, query: string): Promise<Locator> {
  await page.goto(`${url}/data-table-report.html?${query}`)
  const table = page.getByRole('table', { name: 'Report' })
  await expect(table.locator('tfoot')).toBeVisible()
  return table
}

/** Pixels between the edges of the total's cells and of their headers. */
const footShift = (table: Locator): Promise<number> =>
  table.evaluate((element) => {
    const headers = [...element.querySelectorAll('thead tr:last-child th')]
    const cells = [...element.querySelectorAll('tfoot td')]
    if (headers.length !== cells.length) return Number.POSITIVE_INFINITY
    return Math.max(
      ...headers.map((header, index) => {
        const head = header.getBoundingClientRect()
        const foot = cells[index]?.getBoundingClientRect()
        return Math.max(
          Math.abs(head.left - (foot?.left ?? 0)),
          Math.abs(head.right - (foot?.right ?? 0)),
        )
      }),
    )
  })

/** Pixels between the bottom of the total and of the viewport's inside. */
const footGap = (page: Page): Promise<number> =>
  page.locator('[data-part=viewport]').evaluate((viewport) => {
    const foot = viewport.querySelector('tfoot td')?.getBoundingClientRect()
    const box = viewport.getBoundingClientRect()
    const inside = box.top + viewport.clientTop + viewport.clientHeight
    return Math.abs(inside - (foot?.bottom ?? 0))
  })

/** Pixels of the focused control that lie below the total row. */
const coveredByTotal = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const target = document.activeElement
    const foot = target?.closest('table')?.querySelector('tfoot td')
    if (!target?.closest('tbody') || !foot) return 0
    return (
      target.getBoundingClientRect().bottom - foot.getBoundingClientRect().top
    )
  })

test.describe('DataTable total row @component:GhostDataTablePreset', () => {
  for (const query of ['virtual', 'virtual&headless', 'virtual&pins&rtl']) {
    test(`stays in view with its cells below their headers on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const table = await open(page, playgroundUrl, query)
      const viewport = page.locator('[data-part=viewport]')
      const expectInPlace = async (): Promise<void> => {
        await expect.poll(() => footGap(page)).toBeLessThan(1)
        await expect.poll(() => footShift(table)).toBeLessThan(0.6)
      }
      await expectInPlace()
      // The checkbox column goes with the one that is pinned to the start.
      await expect(table.locator('tfoot [data-pinned]')).toHaveCount(
        query.includes('pins') ? 3 : 0,
      )

      await viewport.evaluate((element) => {
        element.scrollTop = 3000
      })
      await expectInPlace()
      await viewport.evaluate((element) => {
        const isRtl = getComputedStyle(element).direction === 'rtl'
        element.scrollLeft = isRtl ? -80 : 80
      })
      await expectInPlace()

      const handle = page.getByRole('separator', { name: 'Width of Name' })
      await handle.focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await expectInPlace()

      // Nothing shows through: each cell is opaque and above the rows.
      expect(
        await table.locator('tfoot td').evaluateAll((cells) => {
          const right = cells[0]
            ?.closest('[data-part=viewport]')
            ?.getBoundingClientRect().right
          return cells.flatMap((cell) => {
            const box = cell.getBoundingClientRect()
            const x = box.left + box.width / 2
            if (x < 0 || x > (right ?? 0)) return []
            const hit = document.elementFromPoint(x, box.top + 2)
            const color = getComputedStyle(cell).backgroundColor
            return hit?.closest('tfoot') && color.startsWith('rgb(')
              ? []
              : [`${cell.textContent} ${color} ${hit?.tagName ?? ''}`]
          })
        }),
      ).toEqual([])

      // The last row ends above the total.
      await viewport.evaluate((element) => {
        element.scrollTop = element.scrollHeight
      })
      const last = table.getByRole('cell', { name: 'Customer 200' })
      await expect(last).toBeVisible()
      await expect
        .poll(() =>
          last.evaluate((cell) => {
            const foot = cell.closest('table')?.querySelector('tfoot td')
            return (
              cell.getBoundingClientRect().bottom -
              (foot?.getBoundingClientRect().top ?? 0)
            )
          }),
        )
        .toBeLessThan(1)
    })
  }

  for (const query of ['virtual', 'virtual&headless', 'virtual&nested']) {
    test(`Tab never stops below it on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const table = await open(page, playgroundUrl, query)
      const viewport = page.locator('[data-part=viewport]')
      // A row that the total covers in part. Chromium leaves a control there.
      await viewport.evaluate((element) => {
        element.scrollTop = 30
      })
      await table.getByRole('checkbox').nth(1).focus()

      for (const key of ['Tab', 'Shift+Tab']) {
        for (let index = 0; index < 14; index += 1) {
          await page.keyboard.press(key)
          await expect.poll(() => coveredByTotal(page)).toBeLessThan(1)
        }
      }
    })
  }

  test('Tab reaches the last checkbox above the total and leaves the table @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const table = await open(page, playgroundUrl, 'virtual')
    await page.locator('[data-part=viewport]').evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await expect(
      table.getByRole('cell', { name: 'Customer 200' }),
    ).toBeVisible()
    const boxes = table.locator('tbody').getByRole('checkbox')
    await boxes.nth((await boxes.count()) - 2).focus()
    await page.keyboard.press('Tab')
    await expect(boxes.last()).toBeFocused()
    await expect.poll(() => coveredByTotal(page)).toBeLessThan(1)
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused()
  })
})

test.describe('DataTable nested rows @component:GhostDataTablePreset', () => {
  for (const query of ['nested', 'nested&virtual', 'nested&headless']) {
    test(`Enter and Space open and close a row and keep focus on ?${query} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const table = await open(page, playgroundUrl, query)
      const first = table.getByRole('button', {
        name: 'Invoices of Customer 1',
        exact: true,
      })
      const invoice = table.getByRole('cell', { name: 'Invoice 1.2' })
      await table.getByRole('checkbox').nth(1).focus()
      await page.keyboard.press('Tab')
      await expect(first).toBeFocused()

      for (const key of ['Enter', 'Space']) {
        await page.keyboard.press(key)
        await expect(first).toHaveAttribute('aria-expanded', 'true')
        await expect(invoice).toBeVisible()
        await expect(first).toBeFocused()
        await page.keyboard.press(key)
        await expect(first).toHaveAttribute('aria-expanded', 'false')
        await expect(invoice).toHaveCount(0)
        await expect(first).toBeFocused()
      }
    })
  }

  test('sorting and new rows keep the open rows @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const table = await open(page, playgroundUrl, 'nested')
    const names = (): Promise<string[]> =>
      table
        .locator('tbody tr')
        .evaluateAll((rows) =>
          rows.slice(0, 5).map((row) => row.children[2]?.textContent ?? ''),
        )
    const toggle = table.getByRole('button', {
      name: 'Invoices of Customer 1',
      exact: true,
    })
    await toggle.click()
    await expect
      .poll(names)
      .toEqual(['C-001', 'C-001-2', 'C-001-1', 'C-001-3', 'C-002'])

    // Invoices sort within their customer.
    await table.getByRole('button', { name: 'Number', exact: true }).click()
    await expect
      .poll(names)
      .toEqual(['C-001', 'C-001-1', 'C-001-2', 'C-001-3', 'C-002'])

    await toggle.focus()
    await page.evaluate(() => window.reportFixture.insert())
    await expect(
      table.getByRole('button', { name: 'Invoices of Customer 999' }),
    ).toHaveAttribute('aria-expanded', 'false')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(toggle).toBeFocused()
  })

  for (const query of ['nested', 'nested&virtual', 'nested&virtual&headless']) {
    test(`has no axe violations with an open row on ?${query}`, async ({
      page,
      playgroundUrl,
    }) => {
      const table = await open(page, playgroundUrl, query)
      await table
        .getByRole('button', { name: 'Invoices of Customer 1', exact: true })
        .click()
      await expect(
        table.getByRole('cell', { name: 'Invoice 1.2' }),
      ).toBeVisible()
      await expectNoAxeViolations(page)
    })
  }

  test('the example adds up what the search leaves, open or not', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/nested-invoices',
    )
    const table = preview.getByRole('table', { name: 'Invoices by customer' })
    const total = table.locator('tfoot')
    await expect(total).toContainText('$14,511.25')

    await preview.getByRole('button', { name: 'Open all' }).click()
    await expect(table.locator('tbody tr')).toHaveCount(10)
    await expect(total).toContainText('$14,511.25')
    await preview.getByRole('button', { name: 'Close all' }).click()
    await expect(table.locator('tbody tr')).toHaveCount(3)
    await expect(total).toContainText('$14,511.25')

    // A match in a closed customer shows below it.
    await preview.getByRole('searchbox').fill('INV-2966')
    await expect(table.locator('tbody tr')).toHaveCount(2)
    await expect(table.locator('tbody tr').first()).toContainText(
      'Orbit Analytics',
    )
    await expect(total).toContainText('$645.75')
    await expectNoAxeViolations(page)

    await preview.getByRole('searchbox').fill('')
    await expect(table.locator('tbody tr')).toHaveCount(3)
  })
})

test.describe('DataTable filter choices @component:GhostDataTablePreset', () => {
  test('filter by keyboard with counts that follow the other filter @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/header-filter-choices',
    )
    const table = preview.getByRole('table', {
      name: 'Invoices with counted filters',
    })
    const status = preview.locator('[data-part=footer] [role=status]')
    const openFilter = async (label: string): Promise<Locator> => {
      const button = table.getByRole('button', {
        name: new RegExp(`^Filter ${label}`),
      })
      await button.focus()
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('dialog', { name: `Filter ${label}` })
      await expect(dialog).toBeVisible()
      return dialog
    }
    const close = async (label: string): Promise<void> => {
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(
        table.getByRole('button', { name: new RegExp(`^Filter ${label}`) }),
      ).toBeFocused()
    }
    const choice = (dialog: Locator, name: string): Locator =>
      dialog.getByRole('checkbox', { name, exact: true })

    const statuses = await openFilter('Status')
    await expect(statuses.getByRole('checkbox')).toHaveCount(4)
    await expect(choice(statuses, 'No status, 1 row')).toBeVisible()
    await choice(statuses, 'Paid, 4 rows').focus()
    await page.keyboard.press('Space')
    await expect(status).toHaveText('4 invoices of 8')
    // Its own filter does not count, so the other choices stay.
    await expect(choice(statuses, 'Open, 2 rows')).toBeVisible()
    await close('Status')
    await expect(
      table.getByRole('button', { name: 'Filter Status, Paid' }),
    ).toBeFocused()

    // Only the regions of paid invoices are left.
    const regions = await openFilter('Region')
    await expect(regions.getByRole('checkbox')).toHaveCount(2)
    await choice(regions, 'East, 2 rows').focus()
    await page.keyboard.press('Space')
    await expect(status).toHaveText('2 invoices of 8')
    await close('Region')

    // Clearing brings the choices back and keeps focus.
    await openFilter('Status')
    const clear = statuses.getByRole('button', { name: 'Clear' })
    await clear.focus()
    await page.keyboard.press('Enter')
    await expect(clear).toBeFocused()
    await expect(clear).toHaveAttribute('aria-disabled', 'true')
    await expect(status).toHaveText('3 invoices of 8')
    await close('Status')
    await openFilter('Region')
    await expect(regions.getByRole('checkbox')).toHaveCount(3)
  })

  test('has no axe violations with the choices closed and open', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/header-filter-choices',
    )
    await expectNoAxeViolations(page)
    await preview.getByRole('button', { name: /^Filter Status/ }).click()
    await expect(
      page.getByRole('dialog', { name: 'Filter Status' }),
    ).toBeVisible()
    await expectNoAxeViolations(page)
  })
})

test.describe('DataTable rows that move @component:GhostDataTablePreset', () => {
  test('focus stays on the pressed button up to the last place @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/move-rows',
    )
    const table = preview.getByRole('table', { name: 'Approval steps' })
    const approvers = (): Promise<string[]> =>
      table
        .locator('tbody tr')
        .evaluateAll((rows) =>
          rows.map((row) => row.children[1]?.textContent.trim() ?? ''),
        )
    const down = table.getByRole('button', { name: 'Move Procurement down' })
    const status = preview.locator('.approval__status')
    await down.focus()

    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Procurement is now step 4 of 5')
    await expect(down).toBeFocused()
    await page.keyboard.press('Space')
    await expect(status).toHaveText('Procurement is now step 5 of 5')
    await expect(down).toBeFocused()
    await expect(down).toHaveAttribute('aria-disabled', 'true')

    // Nothing below it: the order and focus stay.
    await page.keyboard.press('Enter')
    await expect(down).toBeFocused()
    expect(await approvers()).toEqual([
      'Team manager',
      'Budget owner',
      'Finance lead',
      'Legal',
      'Procurement',
    ])

    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Procurement is now step 4 of 5')
    await expect(
      table.getByRole('button', { name: 'Move Procurement up' }),
    ).toBeFocused()
  })
})
