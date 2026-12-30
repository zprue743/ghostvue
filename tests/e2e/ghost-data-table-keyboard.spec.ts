import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'
import { waitForExamplePreview } from '../support'

/*
 * Keyboard evidence for the GhostDataTable, GhostDataTableTable, and
 * GhostDataTablePreset manifests. Each test presses the documented keys on a
 * registered example and asserts real focus (`toBeFocused()`) and ARIA state.
 * Native <table> semantics only: Tab and Shift+Tab move between the controls
 * in DOM order, with no grid or roving cell focus. Multi-sort chords with
 * `enableMultiSort` are covered in ghost-data-table-multi-sort.spec.ts; these
 * examples leave it off, so Shift+Enter and Shift+Space act like Enter.
 */

async function pressAndExpectFocus(
  page: Page,
  key: string,
  target: Locator,
): Promise<void> {
  await page.keyboard.press(key)
  await expect(target).toBeFocused()
}

test.describe('GhostDataTable keyboard @component:GhostDataTable', () => {
  test('Tab and Shift+Tab walk the full composition in DOM order; Space toggles checkboxes, Enter and Space activate sort and expand @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'data-table/full-invoices')
    const table = page.getByRole('table', { name: 'Invoices' })
    await expect(table).toBeVisible()

    const search = page.getByRole('searchbox', { name: 'Search' })
    const selectAll = table.getByRole('checkbox', {
      name: 'Select all invoices matching filters',
    })
    const customerSort = table.getByRole('button', { name: 'Customer sort' })
    const amountSort = table.getByRole('button', { name: 'Amount sort' })
    const customerHeader = table.getByRole('columnheader', {
      name: 'Customer sort',
    })
    const check = (id: string) =>
      table.getByRole('checkbox', { name: `Select invoice ${id}` })
    const expand = (id: string) =>
      table.getByRole('button', { name: `Show details for ${id}` })

    // Tab order: search, the region that scrolls the table, select-all, sort
    // buttons, then per row its checkbox and expand button. The open inv-2
    // detail row has no controls.
    const order = [
      page.getByRole('region', { name: 'All invoices' }),
      selectAll,
      customerSort,
      amountSort,
      check('inv-1'),
      expand('inv-1'),
      check('inv-2'),
      expand('inv-2'),
      check('inv-3'),
      expand('inv-3'),
    ]
    await search.focus()
    for (const control of order) await pressAndExpectFocus(page, 'Tab', control)
    for (const control of order.slice(0, -1).reverse())
      await pressAndExpectFocus(page, 'Shift+Tab', control)
    await pressAndExpectFocus(page, 'Shift+Tab', search)

    // Enter and Space activate a sort button; focus stays and aria-sort moves
    // on the <th>.
    await customerSort.focus()
    await page.keyboard.press('Enter')
    await expect(customerSort).toBeFocused()
    await expect(customerHeader).toHaveAttribute('aria-sort', 'ascending')
    await page.keyboard.press('Space')
    await expect(customerSort).toBeFocused()
    await expect(customerHeader).toHaveAttribute('aria-sort', 'descending')

    // Space toggles a selection checkbox; Enter does not.
    const inv1 = check('inv-1')
    await inv1.focus()
    await expect(inv1).not.toBeChecked()
    await page.keyboard.press('Enter')
    await expect(inv1).not.toBeChecked()
    await page.keyboard.press('Space')
    await expect(inv1).toBeChecked()
    await expect(inv1).toBeFocused()
    await expect(table.locator('tbody tr[data-selected]')).toHaveCount(2)
    await expect(selectAll).toHaveJSProperty('indeterminate', true)

    // Space on select-all selects every filtered row.
    await selectAll.focus()
    await page.keyboard.press('Space')
    await expect(selectAll).toBeChecked()
    await expect(selectAll).toBeFocused()
    await expect(table.locator('tbody tr[data-selected]')).toHaveCount(3)

    // Enter and Space toggle an expand button and keep focus on it.
    const inv1Expand = expand('inv-1')
    await inv1Expand.focus()
    await expect(inv1Expand).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('Enter')
    await expect(inv1Expand).toHaveAttribute('aria-expanded', 'true')
    await expect(inv1Expand).toBeFocused()
    await expect(table.getByText('Details for inv-1')).toBeVisible()
    await page.keyboard.press('Space')
    await expect(inv1Expand).toHaveAttribute('aria-expanded', 'false')
    await expect(inv1Expand).toBeFocused()
    await expect(table.getByText('Details for inv-1')).toHaveCount(0)
    await expectNoAxeViolations(page)
  })

  test('without enableMultiSort, Shift+Enter and Shift+Space sort like Enter, and Escape keeps the sort @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'data-table/full-invoices')
    const table = page.getByRole('table', { name: 'Invoices' })
    const customerSort = table.getByRole('button', { name: 'Customer sort' })
    const amountSort = table.getByRole('button', { name: 'Amount sort' })
    const customerHeader = table.getByRole('columnheader', {
      name: 'Customer sort',
    })
    const amountHeader = table.getByRole('columnheader', {
      name: 'Amount sort',
    })
    const sortedHeaders = table.locator('th[aria-sort]')

    await customerSort.focus()
    await page.keyboard.press('Shift+Enter')
    await expect(customerSort).toBeFocused()
    await expect(customerHeader).toHaveAttribute('aria-sort', 'ascending')

    // On another column a Shift chord starts that column alone.
    await amountSort.focus()
    await page.keyboard.press('Shift+Space')
    await expect(amountSort).toBeFocused()
    await expect(amountHeader).toHaveAttribute('aria-sort', 'ascending')
    await expect(sortedHeaders).toHaveCount(1)
    await page.keyboard.press('Shift+Enter')
    await expect(amountHeader).toHaveAttribute('aria-sort', 'descending')

    // Escape is reserved for overlays and never clears the sort.
    await page.keyboard.press('Escape')
    await expect(amountSort).toBeFocused()
    await expect(amountHeader).toHaveAttribute('aria-sort', 'descending')
    await expect(sortedHeaders).toHaveCount(1)
  })
})

test.describe('GhostDataTableTable keyboard @component:GhostDataTableTable', () => {
  test('Tab and Shift+Tab move between sort buttons; Enter, Space, and Shift chords sort; Escape keeps it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/basic-invoices',
    )
    const table = page.getByRole('table', { name: 'Invoices' })
    const customerSort = table.getByRole('button', { name: 'Customer' })
    const amountSort = table.getByRole('button', { name: 'Amount' })
    const customerHeader = table.getByRole('columnheader', { name: 'Customer' })
    const amountHeader = table.getByRole('columnheader', { name: 'Amount' })

    await customerSort.focus()
    await pressAndExpectFocus(page, 'Tab', amountSort)
    await pressAndExpectFocus(page, 'Shift+Tab', customerSort)

    await page.keyboard.press('Enter')
    await expect(customerSort).toBeFocused()
    await expect(customerHeader).toHaveAttribute('aria-sort', 'ascending')
    await page.keyboard.press('Space')
    await expect(customerHeader).toHaveAttribute('aria-sort', 'descending')

    // The default renderer has no multi-sort here: Shift chords sort alone.
    await amountSort.focus()
    await page.keyboard.press('Shift+Enter')
    await expect(amountSort).toBeFocused()
    await expect(amountHeader).toHaveAttribute('aria-sort', 'ascending')
    await expect(customerHeader).not.toHaveAttribute('aria-sort', /.*/)
    await page.keyboard.press('Shift+Space')
    await expect(amountSort).toBeFocused()
    await expect(amountHeader).toHaveAttribute('aria-sort', 'descending')

    await page.keyboard.press('Escape')
    await expect(amountSort).toBeFocused()
    await expect(amountHeader).toHaveAttribute('aria-sort', 'descending')
  })
})

test.describe('GhostDataTablePreset keyboard @component:GhostDataTablePreset', () => {
  test('Tab and Shift+Tab walk search, checkboxes, sort, and expand; every documented key acts on the focused control @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/preset-invoices',
    )
    const table = page.getByRole('table', { name: 'Invoices' })
    const search = page.getByRole('searchbox', { name: 'Search invoices' })
    const selectAll = table.getByRole('checkbox').first()
    const customerSort = table.getByRole('button', { name: 'Customer' })
    const amountSort = table.getByRole('button', { name: 'Amount' })
    const customerHeader = table.getByRole('columnheader', { name: 'Customer' })
    const amountHeader = table.getByRole('columnheader', { name: 'Amount' })
    const inv1 = table.getByRole('checkbox', { name: 'Select row inv-1' })
    const inv1Expand = table.getByRole('button', {
      name: 'Show details for inv-1',
    })

    await search.focus()
    const order = [selectAll, customerSort, amountSort, inv1, inv1Expand]
    for (const control of order) await pressAndExpectFocus(page, 'Tab', control)
    for (const control of order.slice(0, -1).reverse())
      await pressAndExpectFocus(page, 'Shift+Tab', control)
    await pressAndExpectFocus(page, 'Shift+Tab', search)

    // Sort: Enter, Space, and (without enableMultiSort) Shift chords.
    await customerSort.focus()
    await page.keyboard.press('Enter')
    await expect(customerSort).toBeFocused()
    await expect(customerHeader).toHaveAttribute('aria-sort', 'ascending')
    await page.keyboard.press('Space')
    await expect(customerHeader).toHaveAttribute('aria-sort', 'descending')
    await amountSort.focus()
    await page.keyboard.press('Shift+Enter')
    await expect(amountSort).toBeFocused()
    await expect(amountHeader).toHaveAttribute('aria-sort', 'ascending')
    await expect(customerHeader).not.toHaveAttribute('aria-sort', /.*/)
    await page.keyboard.press('Shift+Space')
    await expect(amountHeader).toHaveAttribute('aria-sort', 'descending')
    await page.keyboard.press('Escape')
    await expect(amountSort).toBeFocused()
    await expect(amountHeader).toHaveAttribute('aria-sort', 'descending')

    // Space toggles a row checkbox; Enter does not.
    await inv1.focus()
    const wasChecked = await inv1.isChecked()
    await page.keyboard.press('Enter')
    await expect(inv1).toBeChecked({ checked: wasChecked })
    await page.keyboard.press('Space')
    await expect(inv1).toBeChecked({ checked: !wasChecked })
    await expect(inv1).toBeFocused()

    // Enter and Space toggle the expand button and keep focus on it.
    await inv1Expand.focus()
    const expanded = await inv1Expand.getAttribute('aria-expanded')
    const toggled = expanded === 'true' ? 'false' : 'true'
    await page.keyboard.press('Enter')
    await expect(inv1Expand).toHaveAttribute('aria-expanded', toggled)
    await expect(inv1Expand).toBeFocused()
    await page.keyboard.press('Space')
    await expect(inv1Expand).toHaveAttribute('aria-expanded', expanded ?? '')
    await expect(inv1Expand).toBeFocused()
    await expectNoAxeViolations(page, { include: '.preset-invoices' })
  })
})
