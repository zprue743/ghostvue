import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Query-wide server selection in the data-table/select-all-matching example
 * (DataTable spec "Query-wide server selection amendment", acceptance case
 * 9). Every step runs from the keyboard and asserts real focus, the
 * checkbox names and states, and the polite selection region at the
 * page-only, query-wide, and partially excluded states.
 */

const EXAMPLE_ID = 'data-table/select-all-matching'
const PREVIEW = '[data-testid="ghost-example-preview"]'

/**
 * Shift+Tab from the select-all checkbox: the table's horizontal scroll
 * region is a Tab stop of its own, then the last control in the bar.
 */
async function shiftTabToBar(page: Page, preview: Locator): Promise<void> {
  await page.keyboard.press('Shift+Tab')
  await expect(
    preview.getByRole('region', { name: 'Invoices to send table' }),
  ).toBeFocused()
  await page.keyboard.press('Shift+Tab')
}

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
  const table = preview.getByRole('table', { name: 'Invoices to send' })
  await expect(table).toBeVisible()
  // Server examples fetch on mount; wait for the first page.
  await expect(table.locator('tbody tr')).toHaveCount(10)
  await expect(table).not.toHaveAttribute('aria-busy', 'true')
  return { preview, table }
}

function selectAll(table: Locator): Locator {
  return table.getByRole('checkbox', {
    name: 'Select all invoices on this page',
  })
}

function rowCheckbox(table: Locator, id: string): Locator {
  return table.getByRole('checkbox', { name: `Select invoice ${id}` })
}

function region(preview: Locator): Locator {
  return preview.locator('[data-part="selection-status"]')
}

test.describe('DataTable query-wide selection @component:GhostDataTablePreset', () => {
  test('selects every match from the keyboard, excludes rows on two pages, and sends the description', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, table } = await openExample(page, playgroundUrl)
    const live = region(preview)
    await expect(live).toHaveAttribute('aria-live', 'polite')
    await expect(live).toHaveText('')
    await expectNoAxeViolations(page, { include: PREVIEW })

    // Page-only: Space on the select-all checkbox.
    const header = selectAll(table)
    await header.focus()
    await page.keyboard.press('Space')
    await expect(header).toBeChecked()
    await expect(header).toBeFocused()
    await expect(live).toHaveText(
      '10 rows selected. All 2,300 matching rows can be selected.',
    )
    const bar = preview.locator('[data-part="bulk-actions"]')
    await expect(bar).toContainText('10 selected')
    await expectNoAxeViolations(page, { include: PREVIEW })

    // Shift+Tab reaches the opt-in, the last control in the bar.
    await shiftTabToBar(page, preview)
    const optIn = preview.getByRole('button', {
      name: 'Select all 2,300 unpaid invoices',
    })
    await expect(optIn).toBeFocused()
    await page.keyboard.press('Enter')

    // Query-wide: the same button stays focused and becomes Clear selection.
    const clear = preview.getByRole('button', { name: 'Clear selection' })
    await expect(clear).toBeFocused()
    await expect(live).toHaveText('All 2,300 matching rows selected.')
    await expect(bar).toContainText('2,300 selected')
    await expect(header).toBeChecked()
    await expectNoAxeViolations(page, { include: PREVIEW })

    // Partially excluded: Space on a row on page 1, then on page 3.
    const first = rowCheckbox(table, 'INV-0004')
    await first.focus()
    await page.keyboard.press('Space')
    await expect(first).not.toBeChecked()
    await expect(first).toBeFocused()
    await expect(header).toHaveJSProperty('indeterminate', true)
    await expect(header).not.toBeChecked()
    await expect(live).toHaveText('')
    await expect(bar).toContainText('At least 2,299 selected')

    const next = preview.getByRole('button', { name: 'Next page' })
    await next.focus()
    await page.keyboard.press('Enter')
    await expect(rowCheckbox(table, 'INV-0011')).toBeChecked()
    await next.focus()
    await page.keyboard.press('Enter')
    const second = rowCheckbox(table, 'INV-0025')
    await expect(second).toBeChecked()
    await expect(header).toBeChecked()
    await second.focus()
    await page.keyboard.press('Space')
    await expect(second).not.toBeChecked()
    await expect(bar).toContainText('At least 2,298 selected')
    await expectNoAxeViolations(page, { include: PREVIEW })

    // Mark sent posts the filter and both exclusions, not 2,298 ids.
    const markSent = preview.getByRole('button', { name: 'Mark sent' })
    await markSent.focus()
    await page.keyboard.press('Enter')
    await expect(preview.getByTestId('bulk-status')).toContainText(
      '2,298 invoices marked sent',
    )
    const body = JSON.parse(
      (await preview.getByTestId('last-request').textContent()) ?? '',
    ) as unknown
    expect(body).toEqual({
      filter: {
        columnFilters: [{ id: 'status', value: 'unpaid' }],
        globalFilter: null,
      },
      excludeIds: ['INV-0004', 'INV-0025'],
      expectedCount: 2300,
      expectedCountExact: true,
    })
    await expect(table.locator('tbody tr')).toHaveCount(2)
    // The bar closed while focus was in it: focus returns to select-all.
    await expect(header).toBeFocused()
  })

  test('Clear selection returns focus to select-all and announces', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, table } = await openExample(page, playgroundUrl)
    const header = selectAll(table)
    await header.focus()
    await page.keyboard.press('Space')
    await shiftTabToBar(page, preview)
    await page.keyboard.press('Space')
    const clear = preview.getByRole('button', { name: 'Clear selection' })
    await expect(clear).toBeFocused()
    await page.keyboard.press('Space')
    await expect(header).toBeFocused()
    await expect(header).not.toBeChecked()
    await expect(preview.locator('[data-part="bulk-actions"]')).toHaveCount(0)
    await expect(region(preview)).toHaveText('Selection cleared.')
    await expectNoAxeViolations(page, { include: PREVIEW })
  })

  test('announces page-selected once when rows are checked one by one', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, table } = await openExample(page, playgroundUrl)
    const live = region(preview)
    for (let index = 1; index <= 10; index += 1) {
      const box = rowCheckbox(table, `INV-${String(index).padStart(4, '0')}`)
      await box.focus()
      await page.keyboard.press('Space')
      await expect(box).toBeChecked()
      if (index < 10) await expect(live).toHaveText('')
    }
    await expect(live).toHaveText(
      '10 rows selected. All 2,300 matching rows can be selected.',
    )
  })

  test('a rejected action keeps the selection, and a filter change clears it with focus kept', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, table } = await openExample(page, playgroundUrl)
    const status = preview.getByRole('group', { name: 'Invoice status' })
    const unpaid = status.getByRole('button', { name: 'Unpaid' })
    const disputed = status.getByRole('button', { name: 'Disputed' })
    await unpaid.focus()
    await page.keyboard.press('ArrowRight')
    await expect(disputed).toBeFocused()
    await page.keyboard.press('Space')
    await expect(preview.getByTestId('bulk-status')).toContainText(
      '140 disputed invoices',
    )

    await selectAll(table).focus()
    await page.keyboard.press('Space')
    await shiftTabToBar(page, preview)
    await page.keyboard.press('Enter')
    await preview.getByRole('button', { name: 'Mark sent' }).focus()
    await page.keyboard.press('Enter')
    await expect(preview.getByTestId('bulk-action-error')).toContainText(
      '140 of the selected invoices are disputed',
    )
    await expect(preview.locator('[data-part="bulk-actions"]')).toContainText(
      '140 selected',
    )

    // Back to Unpaid: the query selection clears and focus stays in the control.
    await disputed.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(unpaid).toBeFocused()
    await page.keyboard.press('Space')
    await expect(region(preview)).toHaveText(
      'Selection cleared because the filter changed.',
    )
    await expect(preview.locator('[data-part="bulk-actions"]')).toHaveCount(0)
    await expect(unpaid).toBeFocused()
    await expectNoAxeViolations(page, { include: PREVIEW })
  })

  test('a filter that is still loading cannot send the previous total', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    const { preview, table } = await openExample(page, playgroundUrl)
    await page.clock.pauseAt(Date.now() + 60_000)
    const header = selectAll(table)
    await header.focus()
    await page.keyboard.press('Space')
    await expect(header).toBeChecked()

    // The demo server is held: ten unpaid rows stay on screen.
    const status = preview.getByRole('group', { name: 'Invoice status' })
    await status.getByRole('button', { name: 'Unpaid' }).focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Space')
    await expect(table).toHaveAttribute('aria-busy', 'true')
    const scope = preview.getByTestId('selection-scope')
    await scope.focus()
    await page.keyboard.press('Enter')
    await expect(scope).toBeFocused()
    await expect(scope).toHaveAttribute('aria-disabled', 'true')
    const markSent = preview.getByRole('button', { name: 'Mark sent' })
    await markSent.focus()
    await page.keyboard.press('Enter')
    await expect(markSent).toBeFocused()
    await expect(preview.getByTestId('selected-count')).toHaveText(
      '10 selected',
    )
    await expect(preview.getByTestId('last-request')).toHaveCount(0)

    await page.clock.resume()
    await expect(table).not.toHaveAttribute('aria-busy', 'true')
    await expect(preview.getByTestId('bulk-status')).toHaveText(
      '140 disputed invoices',
    )
    // Ten ids from the unpaid filter are still selected, none of them visible.
    await expectNoAxeViolations(page, { include: PREVIEW })
    await header.focus()
    await page.keyboard.press('Space')
    await expect(region(preview)).toHaveText(
      '20 rows selected. All 140 matching rows can be selected.',
    )
    await shiftTabToBar(page, preview)
    await expect(scope).toBeFocused()
    await expect(scope).toHaveText('Select all 140 disputed invoices')
    await page.keyboard.press('Enter')
    await markSent.focus()
    await page.keyboard.press('Enter')
    const body = JSON.parse(
      (await preview.getByTestId('last-request').textContent()) ?? '',
    ) as unknown
    expect(body).toEqual({
      filter: {
        columnFilters: [{ id: 'status', value: 'disputed' }],
        globalFilter: null,
      },
      excludeIds: [],
      expectedCount: 140,
      expectedCountExact: true,
    })
  })
})
