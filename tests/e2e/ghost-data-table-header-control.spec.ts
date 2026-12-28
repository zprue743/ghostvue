import type { Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * `#headerControl` (DataTable spec "Header filter-control amendment",
 * acceptance cases 4, 7, 8 and 10) on the `data-table/header-date-range`
 * example. Slot ownership, multi-sort and server mode are covered in
 * tests/integration/ghost-data-table-header-control.test.ts.
 */

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'data-table/header-date-range',
  )
  const table = preview.getByRole('table', {
    name: 'Invoices with a date filter',
  })
  const issued = table.getByRole('columnheader', {
    name: 'Issued',
    exact: true,
  })
  return {
    table,
    issued,
    sort: issued.getByRole('button', { name: 'Issued', exact: true }),
    filter: issued.getByRole('button', { name: /^Filter Issued/ }),
    dialog: page.getByRole('dialog', { name: 'Filter Issued' }),
    status: preview.locator('[data-part=footer] [role=status]'),
  }
}

test.describe('DataTable header control @component:GhostDataTablePreset', () => {
  test('filters from the header by keyboard and leaves the sort alone @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { table, issued, sort, filter, dialog, status } = await openExample(
      page,
      playgroundUrl,
    )
    const amount = table.getByRole('columnheader', { name: 'Amount' })
    const amountSort = amount.getByRole('button', { name: 'Amount' })
    await amountSort.click()
    await expect(amount).toHaveAttribute('aria-sort', 'ascending')

    // Sort button, filter button, next column, and back.
    await sort.focus()
    await page.keyboard.press('Tab')
    await expect(filter).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(amountSort).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(filter).toBeFocused()

    for (const key of ['Enter', 'Space']) {
      await page.keyboard.press(key)
      await expect(dialog).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(filter).toBeFocused()
    }

    await filter.click()
    await dialog.getByLabel('Issued from').fill('2026-11-14')
    await dialog.getByLabel('Issued to').fill('2026-11-24')
    await dialog.getByRole('button', { name: 'Apply' }).focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(filter).toBeFocused()
    await expect(filter).toHaveAccessibleName(
      'Filter Issued, Nov 14, 2026 to Nov 24, 2026',
    )
    await expect(status).toContainText('4 invoices')
    await expect(amount).toHaveAttribute('aria-sort', 'ascending')
    await expect(issued).not.toHaveAttribute('aria-sort', /.+/)

    // No match: the header and its focus stay.
    await page.keyboard.press('Enter')
    await expect(dialog.getByLabel('Issued from')).toHaveValue('2026-11-14')
    await dialog.getByLabel('Issued from').fill('2020-01-01')
    await dialog.getByLabel('Issued to').fill('2020-01-02')
    await dialog.getByRole('button', { name: 'Apply' }).focus()
    await page.keyboard.press('Enter')
    await expect(status).toContainText('0 invoices')
    await expect(filter).toBeFocused()

    // The heading sorts, and carries the state, beside the control.
    await sort.click()
    await expect(issued).toHaveAttribute('aria-sort', 'ascending')
    await expect(issued.locator('[aria-sort]')).toHaveCount(0)
  })

  test('has no axe violations with the popover open and closed', async ({
    page,
    playgroundUrl,
  }) => {
    const { filter, dialog } = await openExample(page, playgroundUrl)
    await expectNoAxeViolations(page)
    await filter.click()
    await expect(dialog).toBeVisible()
    await expectNoAxeViolations(page)
  })
})
