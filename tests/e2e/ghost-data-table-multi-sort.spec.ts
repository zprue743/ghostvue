import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import {
  expect,
  gotoPlaygroundSection,
  playgroundTest as test,
} from '../support/playground'

/*
 * Multi-column sort browser contract (DataTable spec "Keyboard and pointer
 * interaction contract" and "Secondary aria-sort and AT contract"). The
 * playground fixture uses the headless GhostDataTableTable with the default
 * Shift predicate; the themed example uses GhostDataTablePreset with
 * `:is-multi-sort-event="() => true"` and a Clear sorting button.
 */

const REFERENCE = '[data-testid="data-table-multi-sort-reference"]'

async function openReference(page: Page, playgroundUrl: string) {
  await gotoPlaygroundSection(page, playgroundUrl, 'DataTableMultiSort')
  const section = page.locator(REFERENCE)
  await section.scrollIntoViewIfNeeded()
  return section
}

function sortButton(scope: Locator, name: string): Locator {
  return scope.getByRole('button', { name, exact: true })
}

function headerFor(scope: Locator, page: Page, name: string): Locator {
  // `has` locators resolve inside each <th>, so they start from `page`.
  return scope.locator('th', {
    has: page.getByRole('button', { name, exact: true }),
  })
}

function state(scope: Locator): Locator {
  return scope.getByTestId('data-table-multi-sort-state')
}

function customers(scope: Locator): Locator {
  return scope.locator('tbody tr td:nth-child(2)')
}

test.describe('GhostDataTable multi-sort @component:GhostDataTable', () => {
  test('Shift+Enter, Shift+Space, and Shift+click add, flip, and remove sorts while focus stays put', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const status = sortButton(section, 'Status')
    const amount = sortButton(section, 'Amount')
    const customer = sortButton(section, 'Customer')
    const statusHeader = headerFor(section, page, 'Status')
    const amountHeader = headerFor(section, page, 'Amount')
    const customerHeader = headerFor(section, page, 'Customer')
    const live = section.locator('[data-part="sort-status"]')
    await expect(live).toHaveText('')
    await expectNoAxeViolations(page, { include: REFERENCE })

    await status.focus()
    await page.keyboard.press('Enter')
    await expect(status).toBeFocused()
    await expect(statusHeader).toHaveAttribute('aria-sort', 'ascending')

    // Shift+Enter adds Amount as the secondary sort.
    await amount.focus()
    await page.keyboard.press('Shift+Enter')
    await expect(amount).toBeFocused()
    await expect(state(section)).toHaveText('status:asc,amount:asc')
    await expect(statusHeader).toHaveAttribute('aria-sort', 'ascending')
    await expect(amountHeader).not.toHaveAttribute('aria-sort', /.*/)
    await expect(amountHeader).toHaveAttribute('data-sort-priority', '2')
    await expect(amount).toHaveAccessibleName('Amount')
    await expect(amount).toHaveAccessibleDescription(
      'Sorted ascending, priority 2 of 2',
    )
    await expect(status).toHaveAccessibleDescription(
      'Sorted ascending, priority 1 of 2',
    )
    // Header cells keep clean names: no description or badge text.
    await expect(
      section.getByRole('columnheader', { name: 'Amount', exact: true }),
    ).toBeVisible()
    await expect(live).toHaveText(
      'Sorted by Status ascending (1), then Amount ascending (2).',
    )
    await expect(customers(section)).toHaveText([
      'Globex',
      'Hooli',
      'Initech',
      'Umbrella',
      'ACME Corp',
    ])
    await expectNoAxeViolations(page, { include: REFERENCE })

    // Shift+Space flips the secondary in place without scrolling the page.
    const scrollBefore = await page.evaluate(() => window.scrollY)
    await page.keyboard.press('Shift+Space')
    await expect(amount).toBeFocused()
    await expect(state(section)).toHaveText('status:asc,amount:desc')
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore)

    // Shift+click adds Customer as the third sort.
    await customer.click({ modifiers: ['Shift'] })
    await expect(customer).toBeFocused()
    await expect(state(section)).toHaveText(
      'status:asc,amount:desc,customer:asc',
    )
    await expect(customerHeader).toHaveAttribute('data-sort-priority', '3')
    await expectNoAxeViolations(page, { include: REFERENCE })

    // Shift+Space on a descending secondary removes it; Customer moves up.
    await amount.focus()
    await page.keyboard.press('Shift+Space')
    await expect(amount).toBeFocused()
    await expect(state(section)).toHaveText('status:asc,customer:asc')
    await expect(amountHeader).not.toHaveAttribute('data-sort', /.*/)
    await expect(customerHeader).toHaveAttribute('data-sort-priority', '2')
    await expect(live).toHaveText(
      'Sorted by Status ascending (1), then Customer ascending (2).',
    )
  })

  test('keeps the Shift state when Shift is released before Space @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const status = sortButton(section, 'Status')
    const amount = sortButton(section, 'Amount')
    await status.focus()
    await page.keyboard.press('Space')
    await amount.focus()

    await page.keyboard.down('Shift')
    await page.keyboard.down(' ')
    await page.keyboard.up('Shift')
    await page.keyboard.up(' ')

    await expect(amount).toBeFocused()
    await expect(state(section)).toHaveText('status:asc,amount:asc')
    await expect(headerFor(section, page, 'Status')).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
  })

  test('plain Enter and Space follow the single-column rules and Escape keeps the sort', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const status = sortButton(section, 'Status')
    const amount = sortButton(section, 'Amount')
    const customer = sortButton(section, 'Customer')

    await status.focus()
    await page.keyboard.press('Enter')
    await amount.focus()
    await page.keyboard.press('Shift+Enter')
    await expect(state(section)).toHaveText('status:asc,amount:asc')

    // Escape is reserved for overlays and never clears sorts.
    await page.keyboard.press('Escape')
    await expect(amount).toBeFocused()
    await expect(state(section)).toHaveText('status:asc,amount:asc')

    // Plain activation on an ascending primary leaves it descending alone.
    await status.focus()
    await page.keyboard.press('Enter')
    await expect(status).toBeFocused()
    await expect(state(section)).toHaveText('status:desc')
    await expect(section.locator('th[data-sort]')).toHaveCount(1)
    await expect(status).not.toHaveAttribute('aria-describedby', /.*/)

    // On a descending primary it clears every sort.
    await amount.focus()
    await page.keyboard.press('Shift+Space')
    await expect(state(section)).toHaveText('status:desc,amount:asc')
    await status.focus()
    await page.keyboard.press('Space')
    await expect(status).toBeFocused()
    await expect(state(section)).toHaveText('')
    await expect(section.locator('th[data-sort]')).toHaveCount(0)
    await expect(section.locator('[data-part="sort-status"]')).toHaveText(
      'Sorting cleared.',
    )

    // On a secondary or unsorted column it starts that column alone, ascending.
    await page.keyboard.press('Enter')
    await amount.focus()
    await page.keyboard.press('Shift+Enter')
    await expect(state(section)).toHaveText('status:asc,amount:asc')
    await page.keyboard.press('Space')
    await expect(amount).toBeFocused()
    await expect(state(section)).toHaveText('amount:asc')
    await customer.focus()
    await page.keyboard.press('Enter')
    await expect(state(section)).toHaveText('customer:asc')
    await expectNoAxeViolations(page, { include: REFERENCE })
  })

  test('keeps native Tab order across sort buttons and ignores a fourth column at the cap', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const status = sortButton(section, 'Status')
    const customer = sortButton(section, 'Customer')
    const amount = sortButton(section, 'Amount')

    await status.focus()
    await page.keyboard.press('Tab')
    await expect(customer).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(amount).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(customer).toBeFocused()

    for (const button of [status, customer, amount]) {
      await button.focus()
      await page.keyboard.press('Shift+Enter')
    }
    await expect(state(section)).toHaveText(
      'status:asc,customer:asc,amount:asc',
    )
    await expect(section.locator('th[data-sort]')).toHaveCount(3)
    await expect(section.locator('th[aria-sort]')).toHaveCount(1)
    await expectNoAxeViolations(page, { include: REFERENCE })
  })

  test('a column of mixed types keeps one order and lets the next column break its ties', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const reference = sortButton(section, 'Reference')
    const customer = sortButton(section, 'Customer')

    // 2n (Initech) and 2 (Umbrella) tie, then 10, then the text '15', 'n/a'.
    await reference.focus()
    await page.keyboard.press('Enter')
    await expect(customers(section)).toHaveText([
      'Initech',
      'Umbrella',
      'Globex',
      'ACME Corp',
      'Hooli',
    ])

    await customer.focus()
    await page.keyboard.press('Shift+Enter')
    await page.keyboard.press('Shift+Enter')
    await expect(customer).toBeFocused()
    await expect(state(section)).toHaveText('reference:asc,customer:desc')
    await expect(headerFor(section, page, 'Reference')).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    await expect(customers(section)).toHaveText([
      'Umbrella',
      'Initech',
      'Globex',
      'ACME Corp',
      'Hooli',
    ])
    await expectNoAxeViolations(page, { include: REFERENCE })
  })

  test('themed sort rank and mark stay beside the label in start- and end-aligned columns', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=${encodeURIComponent('data-table/multi-sort-invoices')}`,
    )
    const root = page.locator('.ghost-data-table[data-themed]')

    // `Status` is start-aligned and `Amount` end-aligned in this example.
    for (const name of ['Status', 'Amount']) {
      const button = sortButton(root, name)
      await expect(button).toBeVisible()
      const gaps = await button.evaluate((node) => {
        const label = document.createRange()
        const text = Array.from(node.childNodes).find((child) =>
          child.textContent?.trim(),
        )
        if (text) label.selectNodeContents(text)
        const rank = node
          .querySelector('[data-part="sort-priority"]')
          ?.getBoundingClientRect()
        const style = getComputedStyle(node)
        const markEnd =
          node.getBoundingClientRect().right -
          Number.parseFloat(style.paddingRight)
        const markStart =
          markEnd - Number.parseFloat(getComputedStyle(node, '::after').width)
        return {
          labelToRank: rank
            ? rank.left - label.getBoundingClientRect().right
            : Number.NaN,
          rankToMark: rank ? markStart - rank.right : Number.NaN,
          // The lines of a label that wraps follow this.
          labelAlign: style.textAlign,
          // Chromium reports `flex-end` under more than one name, so read the
          // heading's alignment, which the example sets together with it.
          endAligned:
            getComputedStyle(node.closest('th') ?? node).textAlign === 'end',
        }
      })
      expect(gaps.labelToRank).toBeLessThanOrEqual(8)
      expect(gaps.endAligned).toBe(name === 'Amount')
      expect(gaps.labelAlign).toBe(gaps.endAligned ? 'end' : 'start')
      // Only an end-packed button puts its mark at the far edge, so only there
      // is the mark's place known without measuring the pseudo-element.
      if (gaps.endAligned) expect(gaps.rankToMark).toBeLessThanOrEqual(8)
    }
  })

  test('themed example adds columns without a modifier and clears them from the visible button', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=${encodeURIComponent('data-table/multi-sort-invoices')}`,
    )
    const table = page.getByRole('table', { name: 'Invoices by status' })
    await expect(table).toBeVisible()
    const root = page.locator('.ghost-data-table[data-themed]')
    const status = sortButton(root, 'Status')
    const amount = sortButton(root, 'Amount')
    const customer = sortButton(root, 'Customer')
    const live = root.locator('[data-part="sort-status"]')

    await expect(headerFor(root, page, 'Status')).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    await expect(root.locator('th[aria-sort]')).toHaveCount(1)
    await expect(amount).toHaveAccessibleDescription(
      'Sorted descending, priority 2 of 2',
    )
    await expect(amount).toHaveAccessibleName('Amount')
    await expect(
      root.locator('th [data-part="sort-priority"]').first(),
    ).toBeVisible()
    await expect(live).toHaveText('')
    await expectNoAxeViolations(page)

    // Touch and screen reader activation: a plain click adds a column.
    await customer.click()
    await expect(customer).toBeFocused()
    await expect(headerFor(root, page, 'Customer')).toHaveAttribute(
      'data-sort-priority',
      '3',
    )
    await expect(customer).toHaveAccessibleDescription(
      'Sorted ascending, priority 3 of 3',
    )
    await expect(live).toHaveText(
      'Sorted by Status ascending (1), then Amount descending (2), then Customer ascending (3).',
    )

    // Plain Enter without a modifier cycles an active column in place.
    await status.focus()
    await page.keyboard.press('Enter')
    await expect(status).toBeFocused()
    await expect(headerFor(root, page, 'Status')).toHaveAttribute(
      'aria-sort',
      'descending',
    )
    await expectNoAxeViolations(page)

    await page.getByRole('button', { name: 'Clear sorting' }).click()
    await expect(root.locator('th[data-sort]')).toHaveCount(0)
    await expect(live).toHaveText('Sorting cleared.')
    await expect(root.locator('[data-part="sort-priority"]')).toHaveCount(0)
    await expectNoAxeViolations(page)
  })
})
