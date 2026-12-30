import type { CDPSession, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

const phone = { width: 360, height: 800 }
const desktop = { width: 1200, height: 800 }

async function openList(page: Page, playgroundUrl: string) {
  await page.goto(`${playgroundUrl}/examples.html?id=data-table/phone-list`)
  const table = page.getByRole('table', { name: 'Invoices' })
  await expect(table).toBeVisible()
  return table
}

/** Invoice numbers in row order, read from the row checkboxes. */
async function order(page: Page): Promise<string[]> {
  const boxes = page.getByRole('checkbox', { name: /^Select invoice / })
  const names = await boxes.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('aria-label') ?? ''),
  )
  return names.map((name) => name.replace('Select invoice ', ''))
}

/** The roles in Chromium's own accessibility tree, which follows the CSS. */
async function chromiumRoles(session: CDPSession) {
  const { nodes } = await session.send('Accessibility.getFullAXTree')
  const count = (role: string) =>
    nodes.filter((node) => !node.ignored && node.role?.value === role).length
  return {
    table: count('table'),
    row: count('row'),
    columnheader: count('columnheader'),
    cell: count('cell'),
  }
}

test.describe('data-table/phone-list @component:GhostDataTable', () => {
  test('labels every value without sideways scrolling at 360px @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(phone)
    const table = await openList(page, playgroundUrl)

    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBe(0)
    expect(
      await table.evaluate((node) => node.scrollWidth - node.clientWidth),
    ).toBe(0)
    const first = table.getByRole('row').nth(1)
    for (const label of ['Customer', 'Due', 'Status', 'Amount']) {
      await expect(first.getByText(label, { exact: true })).toBeVisible()
    }
    await expect(table.getByRole('columnheader')).toHaveCount(5)
    await expect(table.getByRole('cell')).toHaveCount(20)
    await expectNoAxeViolations(page)
  })

  test('keeps the table in the accessibility tree of Chromium', async ({
    page,
    playgroundUrl,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Reads the tree over CDP')
    await page.setViewportSize(phone)
    await openList(page, playgroundUrl)
    const session = await page.context().newCDPSession(page)
    expect(await chromiumRoles(session)).toEqual({
      table: 1,
      row: 5,
      columnheader: 5,
      cell: 20,
    })
  })

  test('sorts by touch @cross-browser', async ({ browser, playgroundUrl }) => {
    const context = await browser.newContext({
      hasTouch: true,
      viewport: phone,
    })
    const page = await context.newPage()
    await openList(page, playgroundUrl)
    expect(await order(page)).toEqual([
      'INV-1045',
      'INV-1047',
      'INV-1046',
      'INV-1048',
    ])

    await page.getByRole('button', { name: 'Ascending' }).tap()
    expect(await order(page)).toEqual([
      'INV-1048',
      'INV-1046',
      'INV-1047',
      'INV-1045',
    ])
    await page.getByRole('combobox', { name: 'Sort by' }).tap()
    await page.getByRole('option', { name: 'Amount' }).tap()
    expect(await order(page)).toEqual([
      'INV-1047',
      'INV-1048',
      'INV-1046',
      'INV-1045',
    ])
    await context.close()
  })

  test('sorts by keyboard, from the controls and the headers @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(phone)
    const table = await openList(page, playgroundUrl)
    const column = page.getByRole('combobox', { name: 'Sort by' })

    await column.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('option', { name: 'Due' })).toBeFocused()
    await page.keyboard.press('Home')
    await page.keyboard.press('Enter')
    await expect(column).toBeFocused()
    await expect(column).toHaveText('Customer')

    const heading = table.getByRole('columnheader', { name: 'Customer' })
    await expect(heading).toHaveAttribute('aria-sort', 'ascending')
    // Off screen until a keyboard user reaches the header row.
    await expect(heading).toHaveCSS('position', 'absolute')
    const button = heading.getByRole('button')
    await button.focus()
    await expect(heading).not.toHaveCSS('position', 'absolute')
    await button.press('Enter')
    await expect(heading).toHaveAttribute('aria-sort', 'descending')
    await expect(page.getByRole('button', { name: 'Descending' })).toBeVisible()
  })

  test('keeps sorting, selection and focus across the breakpoint @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(phone)
    const table = await openList(page, playgroundUrl)
    await page.getByRole('button', { name: 'Ascending' }).click()
    const sorted = await order(page)
    const row = table.getByRole('checkbox', { name: 'Select invoice INV-1048' })
    await row.focus()
    await row.press('Space')

    await page.setViewportSize(desktop)
    await expect(row).toBeFocused()
    await expect(row).toBeChecked()
    expect(await order(page)).toEqual(sorted)
    await expect(
      table.getByRole('columnheader', { name: 'Due' }),
    ).toHaveAttribute('aria-sort', 'descending')
    await expect(page.getByRole('combobox', { name: 'Sort by' })).toBeHidden()

    await page.setViewportSize(phone)
    await expect(row).toBeFocused()
    const direction = page.getByRole('button', { name: 'Descending' })
    await direction.focus()
    await page.setViewportSize(desktop)
    await expect(direction).toBeFocused()
  })

  test('keeps the rows in place when Select all is tapped', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(phone)
    const table = await openList(page, playgroundUrl)
    const first = table.getByRole('row').nth(1)
    const before = await first.boundingBox()
    await page.getByRole('checkbox', { name: 'Select all invoices' }).click()
    expect(await first.boundingBox()).toEqual(before)
  })

  test('keeps an open sort list and its focus when the box widens @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(phone)
    await openList(page, playgroundUrl)
    const column = page.getByRole('combobox', { name: 'Sort by' })
    await column.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('option', { name: 'Due' })).toBeFocused()

    await page.setViewportSize(desktop)
    await expect(column).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(column).toBeFocused()
  })

  test('looks like a list on a phone @visual', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize(phone)
    await openList(page, playgroundUrl)
    await expect(page.locator('.phone-list')).toHaveScreenshot(
      'data-table-phone-list.png',
    )
  })
})
