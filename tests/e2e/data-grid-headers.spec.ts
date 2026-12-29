import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Controls in data grid headers (docs/components/data-grid-spec.md, "Header
 * controls"). The fixture page apps/playground/data-grid-headers.html sorts
 * and filters one grid beside a data table of the same rows. Every case
 * presses the documented key and asserts real focus.
 */

interface HeadersPage {
  grid: Locator
  header: (name: string) => Locator
  cell: (task: string, column: string) => Locator
  button: (name: string) => Locator
  titles: Locator
}

function headersIn(page: Page, name: string): HeadersPage {
  const grid = page.getByRole('grid', { name, exact: true })
  return {
    grid,
    header: (label) =>
      grid.getByRole('columnheader', { name: label, exact: true }),
    cell: (task, column) =>
      grid
        .getByRole('row')
        .filter({
          has: page.getByRole('rowheader', { name: task, exact: true }),
        })
        .locator(`[data-part="cell"][data-column-id="${column}"]`),
    button: (label) => page.getByRole('button', { name: label, exact: true }),
    titles: grid.getByRole('rowheader'),
  }
}

async function openHeaders(
  page: Page,
  playgroundUrl: string,
): Promise<HeadersPage> {
  await page.goto(`${playgroundUrl}/data-grid-headers.html`)
  const headers = headersIn(page, 'Tasks')
  await expect(headers.grid).toBeVisible()
  return headers
}

test.describe('Data grid header controls @component:GhostDataGrid', () => {
  test('Tab crosses a grid with header controls in one step @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, header, cell, button } = await openHeaders(
      page,
      playgroundUrl,
    )
    await button('Before grid').focus()
    await page.keyboard.press('Tab')
    // The first stop is still the first data cell.
    await expect(cell('Design', 'title')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button('After grid')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(cell('Design', 'title')).toBeFocused()

    await page.keyboard.press('ArrowUp')
    await expect(header('Task')).toBeFocused()
    await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)
    await page.keyboard.press('Tab')
    await expect(button('After grid')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(header('Task')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(button('Before grid')).toBeFocused()
  })

  test('the arrow keys move along the headers, and the other keys stay in the rows @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { header, cell } = await openHeaders(page, playgroundUrl)
    await cell('Design', 'code').focus()
    await page.keyboard.press('PageUp')
    await expect(cell('Design', 'code')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(header('Code')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(header('Code')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(header('Owner')).toBeFocused()
    await page.keyboard.press('End')
    await expect(header('ID')).toBeFocused()
    // A header without controls stays where it is.
    await page.keyboard.press('Enter')
    await expect(header('ID')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(header('Task')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(header('Task')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    await expect(cell('Design', 'code')).toBeFocused()

    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Control+Home')
    await expect(cell('Design', 'title')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Control+End')
    await expect(cell('Plan', 'id')).toBeFocused()
  })

  test('Enter, F2, Tab and Escape work on header controls as in a cell @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { header, cell, button } = await openHeaders(page, playgroundUrl)
    await cell('Design', 'owner').focus()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.down('Enter')
    await expect(button('Sort by Owner')).toBeFocused()
    // The held key never presses the button it moved to.
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
    await expect(header('Owner')).toHaveAttribute('aria-sort', 'none')
    await page.keyboard.press('Tab')
    await expect(button('Filter Owner')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(header('Owner')).toBeFocused()
    await page.keyboard.press('F2')
    await expect(button('Sort by Owner')).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(button('After grid')).toBeFocused()
  })

  test('sorting by keyboard gives mixed values the order of the data table and keeps focus', async ({
    page,
    playgroundUrl,
  }) => {
    const { header, cell, button, titles } = await openHeaders(
      page,
      playgroundUrl,
    )
    const table = page.getByRole('table', { name: 'Reference tasks' })
    const tableTitles = table.locator('tbody tr td:first-child')
    const tableSort = table.getByRole('button', { name: 'Code' })
    await cell('Design', 'code').focus()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect(button('Sort by Code')).toBeFocused()

    for (const sort of ['ascending', 'descending']) {
      await page.keyboard.press('Enter')
      await expect(header('Code')).toHaveAttribute('aria-sort', sort)
      await expect(button('Sort by Code')).toBeFocused()
      await tableSort.click()
      await expect(
        table.getByRole('columnheader', { name: 'Code' }),
      ).toHaveAttribute('aria-sort', sort)
      const order = await tableTitles.allTextContents()
      await expect(titles).toHaveText(order.map((title) => title.trim()))
      await button('Sort by Code').focus()
    }
    // Numbers by value, not by their text.
    await page.keyboard.press('Enter')
    const codes = await page
      .getByRole('grid', { name: 'Tasks', exact: true })
      .locator('[data-part="cell"][data-column-id="code"]')
      .allTextContents()
    const trimmed = codes.map((code) => code.trim())
    expect(trimmed.indexOf('2')).toBeLessThan(trimmed.indexOf('10'))
  })

  test('filtering to nothing and back by keyboard never loses focus', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, header, cell, button, titles } = await openHeaders(
      page,
      playgroundUrl,
    )
    await cell('Design', 'owner').focus()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    const input = page.getByRole('textbox', { name: 'Owner contains' })
    await expect(input).toBeFocused()

    // The active row, Design, goes away. The next row that is left, Build, is
    // the remembered one.
    await page.keyboard.type('Gr')
    await expect(titles).toHaveText(['Build', 'Plan'])
    await expect(input).toBeFocused()
    await expect(cell('Build', 'owner')).toHaveAttribute('data-active', 'true')

    await page.keyboard.type('x')
    await expect(grid).toContainText('No tasks.')
    await expect(input).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(button('Filter Owner')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(header('Owner')).toBeFocused()

    // The header stays the Tab stop, and ArrowDown and ArrowUp cross over.
    await page.keyboard.press('Tab')
    await expect(button('After grid')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(header('Owner')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(grid).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button('After grid')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(grid).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(header('Owner')).toBeFocused()

    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(input).toBeFocused()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('Delete')
    await expect(titles).toHaveCount(5)
    await page.keyboard.press('Escape')
    await expect(button('Filter Owner')).toBeFocused()
    await page.keyboard.press('Escape')
    await page.keyboard.press('ArrowDown')
    await expect(cell('Design', 'owner')).toBeFocused()
  })

  test('pressing a header control drops an open draft @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, header, cell, button } = await openHeaders(
      page,
      playgroundUrl,
    )
    const requests = page.getByRole('status', { name: 'Edit requests' })
    for (const target of [button('Sort by Code'), header('ID')]) {
      await cell('Build', 'title').focus()
      await page.keyboard.press('Enter')
      await expect(grid.getByRole('textbox')).toBeFocused()
      await page.keyboard.type('Draft')
      await target.click()
      await expect(grid.getByRole('textbox')).toHaveCount(0)
      await expect(cell('Build', 'title')).toHaveText('Build')
      await expect(requests).toHaveText('0')
    }
    await expect(header('Code')).toHaveAttribute('aria-sort', 'ascending')
    // A press on a header makes it active, as a press on a cell does.
    await expect(header('ID')).toBeFocused()
  })

  test('headers scroll into view sideways and leave a sticky header alone @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openHeaders(page, playgroundUrl)
    const { header, button, cell } = headersIn(page, 'Many tasks')
    const scroller = page.getByRole('region', { name: 'Scrolled tasks' })
    await scroller.evaluate((element) => {
      element.scrollTop = 300
    })
    await header('Column 0').click({ position: { x: 2, y: 2 } })
    await expect(header('Column 0')).toBeFocused()
    await page.keyboard.press('End')
    await expect(header('Column 11')).toBeFocused()
    await expect(header('Column 11')).toBeInViewport({ ratio: 0.99 })
    await page.keyboard.press('Home')
    await expect(header('Column 0')).toBeInViewport({ ratio: 0.99 })
    await page.keyboard.press('Enter')
    await expect(button('Use Column 0')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(header('Column 0')).toBeFocused()
    expect(await scroller.evaluate((element) => element.scrollTop)).toBe(300)

    // A cell that the header covers comes out from under it.
    await cell('Task 20', 'c0').focus()
    for (let row = 19; row >= 5; row -= 1) await page.keyboard.press('ArrowUp')
    const active = cell('Task 5', 'c0')
    await expect(active).toBeFocused()
    const [headerBox, cellBox] = await Promise.all([
      header('Column 0').boundingBox(),
      active.boundingBox(),
    ])
    expect((cellBox?.y ?? 0) + 0.5).toBeGreaterThan(
      (headerBox?.y ?? 0) + (headerBox?.height ?? 0),
    )
  })

  test('the header controls example has no axe violations at rest, in a header and with its filter open', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=${encodeURIComponent('data-grid/header-controls')}`,
    )
    const { grid, header, button, titles } = headersIn(page, 'Release tasks')
    await expect(grid).toBeVisible()
    await expectNoAxeViolations(page)

    await titles.first().focus()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowRight')
    await expect(header('Owner')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(button('Filter Owner')).toBeFocused()
    await expectNoAxeViolations(page)

    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Filter Owner' })
    await expect(dialog.getByRole('checkbox').first()).toBeFocused()
    // The open popover is portaled outside the page's landmarks.
    await expectNoAxeViolations(page, {
      include: ['[role="dialog"]', '[role="grid"]'],
    })
  })
})
