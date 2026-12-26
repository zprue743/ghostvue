import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/*
 * Focus and ARIA behaviour is shared by both builds of the billing screen: the
 * themed one and the `@ghostvue/vue` rebuild with its own stylesheet. The
 * tests that walk keyboard focus through the drawer, dialog and row menus run
 * the same steps against each page; only the axe scopes use each build's own
 * class names.
 */
const builds = [
  {
    name: 'themed',
    path: '/examples/billing',
    gallery: '.billing-gallery',
    inspector: '.billing-inspector',
    refund: '.billing-refund',
  },
  {
    name: 'headless',
    path: '/examples/billing-headless',
    gallery: '.ledger-gallery',
    inspector: '.ledger-inspector',
    refund: '.ledger-refund',
  },
] as const

async function openBilling(
  page: Page,
  docsUrl: string,
  path = '/examples/billing',
) {
  await page.goto(`${docsUrl}${path}`)
  const table = page.getByRole('table', { name: 'Invoices', exact: true })
  await expect(table).toBeVisible()
  return table
}

test.describe('Billing & Invoices showcase', () => {
  test('sorts and combines customer search, status and inclusive date filters', async ({
    page,
    docsUrl,
  }) => {
    const table = await openBilling(page, docsUrl)
    const amount = table.getByRole('button', { name: 'Amount' })
    const amountHeading = table.getByRole('columnheader', { name: 'Amount' })
    await amount.focus()
    await page.keyboard.press('Enter')
    await expect(amount).toBeFocused()
    await expect(amountHeading).toHaveAttribute('aria-sort', 'ascending')
    await expect(table.getByRole('row').nth(1)).toContainText('INV-1042')
    await page.keyboard.press('Space')
    await expect(amountHeading).toHaveAttribute('aria-sort', 'descending')
    await expect(table.getByRole('row').nth(1)).toContainText('INV-1034')
    await expect(
      page.getByText('Sorted by Amount, descending', { exact: false }),
    ).toBeVisible()

    const status = page.getByRole('group', { name: 'Invoice status' })
    await status.getByRole('button', { name: 'All', exact: true }).focus()
    await page.keyboard.press('ArrowRight')
    const paid = status.getByRole('button', { name: 'Paid', exact: true })
    await expect(paid).toBeFocused()
    await page.keyboard.press('Space')
    await expect(paid).toHaveAttribute('aria-pressed', 'true')
    // One button names the range and opens the range calendar.
    const dates = page.getByRole('button', { name: 'Issued Any date' })
    await expect(dates).toHaveAttribute('aria-haspopup', 'dialog')
    await dates.press('Enter')
    const calendar = page.getByRole('dialog')
    await expect(calendar).toBeVisible()
    await expect(dates).toHaveAttribute('aria-expanded', 'true')
    await expectNoAxeViolations(page, { include: '.billing-gallery' })
    await page.keyboard.press('Escape')
    await expect(calendar).toBeHidden()
    await expect(dates).toBeFocused()

    // The calendar opens on today (Nov 18); pick Nov 14 to Nov 18.
    await dates.press('Enter')
    await expect(calendar).toBeVisible()
    for (let day = 0; day < 4; day += 1) await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Enter')
    for (let day = 0; day < 4; day += 1) await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(calendar).toBeHidden()
    const range = page.getByRole('button', { name: 'Issued Nov 14 to Nov 18' })
    await expect(range).toBeFocused()
    await expect(table.getByRole('row')).toHaveCount(3)
    await expect(table.getByText('Northstar Studio')).toBeVisible()
    await expect(table.getByText('Canopy Digital')).toBeVisible()

    const search = page.getByRole('searchbox', { name: 'Search invoices' })
    await search.fill('Canopy')
    await expect(table.getByRole('row')).toHaveCount(2)
    await expect(table.getByText('Canopy Digital')).toBeVisible()
    await search.fill('missing')
    // The empty state names every active filter and holds Clear filters.
    // `has` resolves inside each cell, so the title locator starts at `page`.
    const emptyTitle = page.getByRole('heading', {
      name: 'No Paid invoices issued Nov 14 to Nov 18 match “missing”',
    })
    await expect(emptyTitle).toBeVisible()
    await table
      .getByRole('cell')
      .filter({ has: emptyTitle })
      .getByRole('button', { name: 'Clear filters' })
      .press('Enter')
    await expect(search).toHaveValue('')
    await expect(search).toBeFocused()
    // The heading row plus a full page of ten invoices.
    await expect(table.getByRole('row')).toHaveCount(11)
    await expect(dates).toBeVisible()
  })

  test('filters by status from a metric and follows the Issued range', async ({
    page,
    docsUrl,
  }) => {
    const table = await openBilling(page, docsUrl)
    // The metrics state their period: every invoice when no range is set.
    const metrics = page.getByRole('group', {
      name: 'Invoices issued Aug 1 to Nov 18',
    })
    const pastDue = metrics.getByRole('button', {
      name: 'Past due $30,430.00 across 7 invoices',
    })
    await expect(pastDue).toHaveAttribute('aria-pressed', 'false')
    await expect(pastDue).toContainText('7 invoices')
    await expect(
      metrics.getByRole('button', {
        name: 'Drafts $26,745.00 across 5 invoices',
      }),
    ).toBeVisible()

    await pastDue.focus()
    await page.keyboard.press('Enter')
    await expect(pastDue).toBeFocused()
    await expect(pastDue).toHaveAttribute('aria-pressed', 'true')
    const status = page.getByRole('group', { name: 'Invoice status' })
    await expect(
      status.getByRole('button', { name: 'Past due', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(metrics.getByRole('status')).toHaveText(
      'Showing Past due invoices',
    )
    // The heading row plus the seven past due invoices.
    await expect(table.getByRole('row')).toHaveCount(8)
    await expectNoAxeViolations(page, { include: '.billing-gallery' })

    // Activating the selected metric again returns to every status.
    await page.keyboard.press('Space')
    await expect(pastDue).toHaveAttribute('aria-pressed', 'false')
    await expect(
      status.getByRole('button', { name: 'All', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(metrics.getByRole('status')).toHaveText('Showing all invoices')

    // The status filter and the metrics share one selection.
    await status.getByRole('button', { name: 'Paid', exact: true }).click()
    await expect(
      metrics.getByRole('button', { name: /^Paid \$/ }),
    ).toHaveAttribute('aria-pressed', 'true')

    // A committed range narrows the totals and the stated period.
    const dates = page.getByRole('button', { name: 'Issued Any date' })
    await dates.press('Enter')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(
      page
        .getByRole('group', { name: 'Invoices issued Nov 18' })
        .getByRole('button', { name: 'Past due $0.00 across 0 invoices' }),
    ).toBeVisible()
  })

  test('clears the date range from the calendar', async ({ page, docsUrl }) => {
    const table = await openBilling(page, docsUrl)
    const dates = page.getByRole('button', { name: 'Issued Any date' })
    await dates.press('Enter')
    const calendar = page.getByRole('dialog')
    // Nothing to clear until a range is committed.
    await expect(
      calendar.getByRole('button', { name: 'Clear dates' }),
    ).toHaveCount(0)
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(calendar).toBeHidden()
    const oneDay = page.getByRole('button', { name: 'Issued Nov 18' })
    await expect(oneDay).toBeFocused()
    await expect(table.getByRole('row')).toHaveCount(2)

    await oneDay.press('Enter')
    await calendar.getByRole('button', { name: 'Clear dates' }).click()
    await expect(calendar).toBeHidden()
    await expect(dates).toBeFocused()
    // The heading row plus a full page of ten invoices.
    await expect(table.getByRole('row')).toHaveCount(11)
  })

  test('keeps the toolbar controls on one row at one height', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1000 })
    await openBilling(page, docsUrl)
    const boxes = await page
      .locator('.billing-workspace [data-part="header"]')
      .evaluate((header) =>
        [
          '[role="group"][aria-label="Invoice status"]',
          'input[type="search"]',
          '.billing-date-button',
        ].map((selector) => {
          const control = header.querySelector(selector)
          if (!control) throw new Error(`Expected ${selector}`)
          const { top, height } = control.getBoundingClientRect()
          return { top, height }
        }),
      )
    const tops = boxes.map((box) => box.top)
    const heights = boxes.map((box) => box.height)
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1)
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1)
  })

  test('lines up row content, column headings and the Amount column', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1000 })
    const table = await openBilling(page, docsUrl)
    const layout = await table.evaluate((node) => {
      /** Line box of the first visible text in a cell. */
      function firstLine(cell: Element) {
        const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
        for (
          let text = walker.nextNode();
          text !== null;
          text = walker.nextNode()
        ) {
          if (!text.textContent?.trim()) continue
          const range = document.createRange()
          range.selectNodeContents(text)
          const [rect] = range.getClientRects()
          if (rect) return rect
        }
        return undefined
      }
      function row(selector: string) {
        const cells = [...node.querySelectorAll(selector)]
        return cells.map((cell) => {
          const box = cell.getBoundingClientRect()
          // The row menu trigger is an icon, so its cell has no text line.
          const line =
            firstLine(cell) ??
            cell.querySelector('svg')?.getBoundingClientRect()
          return {
            width: box.width,
            left: line ? line.left : Number.NaN,
            right: line ? line.right : Number.NaN,
            top: line ? line.top : Number.NaN,
            bottom: line ? line.bottom : Number.NaN,
          }
        })
      }
      const selection = node.querySelector('thead th')
      const checkbox = selection?.querySelector('input')
      if (!selection || !checkbox)
        throw new Error('Expected a selection column')
      const style = getComputedStyle(selection)
      return {
        head: row('thead tr > th'),
        body: row('tbody tr:first-child > td'),
        selectionWidth: selection.getBoundingClientRect().width,
        selectionContent:
          checkbox.getBoundingClientRect().width +
          Number.parseFloat(style.paddingInlineStart) +
          Number.parseFloat(style.paddingInlineEnd) +
          Number.parseFloat(style.borderInlineStartWidth) +
          Number.parseFloat(style.borderInlineEndWidth),
      }
    })

    // Column order: selection, Invoice, Customer, Issued, Status, Amount, Actions.
    const spread = (values: number[]) =>
      Math.max(...values) - Math.min(...values)
    const cell = (cells: typeof layout.head, column: number) => {
      const found = cells[column]
      if (!found) throw new Error(`Expected a cell in column ${String(column)}`)
      return found
    }
    const headLines = layout.head.slice(1).map((entry) => entry.bottom)
    const bodyLines = layout.body.slice(1, 6).map((entry) => entry.bottom)
    // Sortable headings and the plain Actions heading sit on one line.
    expect(spread(headLines)).toBeLessThanOrEqual(1)
    // Plain text, the ghost button and the badge share a line.
    expect(spread(bodyLines)).toBeLessThanOrEqual(1.5)
    // The menu trigger's icon is centred on that line.
    const middle = (entry: (typeof layout.body)[number]) =>
      (entry.top + entry.bottom) / 2
    expect(
      Math.abs(middle(cell(layout.body, 6)) - middle(cell(layout.body, 1))),
    ).toBeLessThanOrEqual(1.5)
    // The icon starts under the Actions heading; the ghost button's padding
    // and the glyph's inset leave a small gap.
    expect(
      Math.abs(cell(layout.head, 6).left - cell(layout.body, 6).left),
    ).toBeLessThanOrEqual(3)

    // Each start-aligned heading starts on the same edge as its cell text.
    for (const column of [1, 2, 3]) {
      expect(
        Math.abs(
          cell(layout.head, column).left - cell(layout.body, column).left,
        ),
      ).toBeLessThanOrEqual(1)
    }
    // The Amount heading sits over the end-aligned amounts.
    const amountHeading = table.getByRole('columnheader', { name: 'Amount' })
    await expect(amountHeading).toHaveCSS('text-align', 'end')
    expect(cell(layout.head, 5).right).toBeLessThanOrEqual(
      cell(layout.body, 5).right,
    )
    expect(cell(layout.head, 5).left).toBeGreaterThan(
      cell(layout.body, 5).left - 1,
    )

    // The sort mark follows its label instead of the far edge of the column.
    await expect(table.getByRole('button', { name: 'Customer' })).not.toHaveCSS(
      'justify-content',
      'space-between',
    )
    // The selection column is as wide as its checkbox and the cell padding.
    expect(layout.selectionWidth).toBeLessThanOrEqual(
      layout.selectionContent + 1,
    )
  })

  test('keeps selections across pages and exports the filtered invoice list', async ({
    page,
    docsUrl,
  }) => {
    const table = await openBilling(page, docsUrl)
    // INV-1050 is already paid, so Mark paid only changes the page 2 invoice.
    const first = table.getByRole('checkbox', { name: 'Select row INV-1050' })
    await first.focus()
    await page.keyboard.press('Space')
    await expect(first).toBeFocused()
    await expect(first).toBeChecked()
    const pages = page.getByRole('navigation', { name: 'Invoice pages' })
    const next = pages.getByRole('button', { name: 'Page 2' })
    await next.focus()
    await page.keyboard.press('Enter')
    await expect(next).toBeFocused()
    await expect(next).toHaveAttribute('aria-current', 'page')
    const second = table.getByRole('checkbox', { name: 'Select row INV-1031' })
    await second.press('Space')
    await expect(second).toBeChecked()
    await expect(page.getByText('2 selected', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Mark paid' }).press('Enter')
    await expect(
      table
        .getByRole('row', { name: /INV-1031/ })
        .getByText('Paid', { exact: true }),
    ).toBeVisible()
    await expect(
      page
        .getByRole('region', { name: 'Notifications' })
        .getByText('Invoice marked paid', { exact: true }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Clear selection' }).press('Enter')
    await expect(
      table.getByRole('checkbox', { name: 'Select all rows' }),
    ).toBeFocused()

    await page
      .getByRole('searchbox', { name: 'Search invoices' })
      .fill('Harbor')
    // The heading row plus Harbor & Co.'s four monthly invoices.
    await expect(table.getByRole('row')).toHaveCount(5)
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export CSV' }).press('Enter')
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('invoices.csv')
    const stream = await download.createReadStream()
    let csv = ''
    for await (const chunk of stream) {
      csv += String(chunk)
    }
    expect(csv).toContain(
      '"INV-1031","Harbor & Co.","2026-10-12","Paid","1030.00"',
    )
    // Every Harbor & Co. invoice is exported, not only the visible page.
    expect(csv.trim().split('\r\n')).toHaveLength(5)
    expect(csv).not.toContain('INV-1050')
  })

  test('names the active filters in an empty state that clears them and says when selected rows are hidden', async ({
    page,
    docsUrl,
  }) => {
    const table = await openBilling(page, docsUrl)
    const search = page.getByRole('searchbox', { name: 'Search invoices' })
    const clearFilters = page.getByRole('button', { name: 'Clear filters' })
    const pages = page.getByRole('navigation', { name: 'Invoice pages' })
    // Clear filters exists only while the table is empty.
    await expect(clearFilters).toHaveCount(0)
    await search.fill('zzz')
    await expect(
      table.getByRole('heading', { name: 'No invoices match “zzz”' }),
    ).toBeVisible()
    const status = page.getByRole('group', { name: 'Invoice status' })
    await status.getByRole('button', { name: 'Past due', exact: true }).click()
    const emptyTitle = page.getByRole('heading', {
      name: 'No Past due invoices match “zzz”',
    })
    await expect(emptyTitle).toBeVisible()
    // The one Clear filters button sits in the empty state with its title,
    // and the footer keeps only the count: no second copy, no pagination.
    const emptyState = table.getByRole('cell').filter({ has: emptyTitle })
    await expect(clearFilters).toHaveCount(1)
    await expect(
      emptyState.getByRole('button', { name: 'Clear filters' }),
    ).toBeVisible()
    await expect(pages).toHaveCount(0)
    await expect(page.getByText('0 invoices', { exact: true })).toBeVisible()
    await expectNoAxeViolations(page, { include: '.billing-gallery' })
    // The empty state follows the column headers in Tab order.
    await table.getByRole('button', { name: 'Amount', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(clearFilters).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(search).toHaveValue('')
    await expect(search).toBeFocused()
    await expect(
      status.getByRole('button', { name: 'All', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(emptyTitle).toHaveCount(0)
    await expect(clearFilters).toHaveCount(0)

    // A filter keeps the selection and the bulk bar says it is out of view.
    await table.getByRole('checkbox', { name: 'Select row INV-1050' }).check()
    await search.fill('Harbor')
    await expect(page.getByText('1 selected, hidden by filters')).toBeVisible()
    await search.fill('')
    await expect(page.getByText('1 selected', { exact: true })).toBeVisible()
    await pages.getByRole('button', { name: 'Page 2' }).click()
    await table.getByRole('checkbox', { name: 'Select row INV-1031' }).check()
    await search.fill('Harbor')
    await expect(
      page.getByText('2 selected, 1 hidden by filters'),
    ).toBeVisible()
    await search.fill('zzz')
    await expect(page.getByText('2 selected, hidden by filters')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Mark paid' })).toBeVisible()
  })

  for (const build of builds) {
    test(`restores focus from the inspector and the nested refund dialog, ${build.name} build @cross-browser`, async ({
      page,
      docsUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const table = await openBilling(page, docsUrl, build.path)
      await expectNoAxeViolations(page, { include: build.gallery })
      const invoice = table.getByRole('button', {
        name: 'INV-1050',
        exact: true,
      })
      const drawer = page.getByRole('dialog', { name: 'Invoice INV-1050' })
      await invoice.press('Enter')
      await expect(drawer).toBeVisible()
      await expect(
        drawer.getByRole('button', { name: 'Close', exact: true }),
      ).toBeFocused()
      await expectNoAxeViolations(page, { include: build.inspector })
      await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
      await expect(invoice).toBeFocused()

      await invoice.press('Enter')
      await expect(drawer).toBeVisible()

      const refund = drawer.getByRole('button', { name: 'Issue refund' })
      const dialog = page.getByRole('dialog', { name: 'Refund INV-1050?' })
      await refund.press('Enter')
      await expect(dialog).toBeVisible()
      const reason = dialog.getByRole('textbox', { name: 'Refund reason' })
      await expect(reason).toBeFocused()
      await expectNoAxeViolations(page, { include: build.refund })
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(refund).toBeFocused()

      await refund.press('Enter')
      await reason.fill('Duplicate payment')
      await dialog
        .getByRole('button', { name: 'Confirm refund' })
        .press('Enter')
      await expect(dialog).toBeHidden()
      await expect(drawer.getByText('Refunded', { exact: true })).toBeVisible()
      // The refund removes Issue refund, so focus moves to Close.
      await expect(refund).toHaveCount(0)
      await expect(
        drawer.getByRole('button', { name: 'Close', exact: true }),
      ).toBeFocused()
      await expect(
        drawer.getByRole('listitem').filter({ hasText: 'Duplicate payment' }),
      ).toHaveText(/Refunded: Duplicate payment\s*Nov 18, 2026/)
      await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
      await expect(invoice).toBeFocused()
      await expect(
        table.getByRole('row', { name: /INV-1050/ }).getByText('Refunded'),
      ).toBeVisible()
      await expect(
        page
          .getByRole('region', { name: 'Notifications' })
          .getByText('Refund recorded', { exact: true }),
      ).toBeVisible()
    })
  }
  test('shows the invoice lines, totals, payment and activity', async ({
    page,
    docsUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const table = await openBilling(page, docsUrl)
    await table.getByRole('button', { name: 'INV-1050', exact: true }).click()
    const drawer = page.getByRole('dialog', { name: 'Invoice INV-1050' })
    await expect(drawer).toBeVisible()
    await expect(drawer).toHaveAccessibleDescription(
      'Issued Nov 18, 2026 · Paid Nov 18, 2026',
    )

    // The title keeps heading weight although it shares a row with the badge.
    const title = drawer.getByRole('heading', { name: 'Invoice INV-1050' })
    expect(
      Number(await title.evaluate((el) => getComputedStyle(el).fontWeight)),
    ).toBeGreaterThanOrEqual(600)
    // The badge sits after the title on the same centre line.
    const [titleBox, badgeBox] = await Promise.all(
      [title, drawer.getByText('Paid', { exact: true })].map((locator) =>
        locator.evaluate((el) => {
          const { right, left, top, height } = el.getBoundingClientRect()
          return { right, left, middle: top + height / 2 }
        }),
      ),
    )
    expect(badgeBox?.left).toBeGreaterThan(titleBox?.right ?? Infinity)
    expect(
      Math.abs((badgeBox?.middle ?? 0) - (titleBox?.middle ?? Infinity)),
    ).toBeLessThanOrEqual(2)

    const billedTo = drawer.getByRole('region', { name: 'Billed to' })
    await expect(billedTo).toContainText('Northstar Studio')
    await expect(billedTo).toContainText('Billing contact: Maya Okafor')
    await expect(billedTo).toContainText('billing@northstar.example')

    const lines = drawer.getByRole('table', { name: 'Invoice line items' })
    const rows = lines.getByRole('row')
    await expect(rows).toHaveText([
      /Description\s*Amount/,
      /Team plan\s*18 seats × \$90\.00\s*\$1,620\.00/,
      /Priority support\s*\$250\.00 per month\s*\$250\.00/,
      /Build minutes\s*\$420\.99/,
      /Subtotal\s*\$2,290\.99/,
      /Tax \(8\.25%\)\s*\$189\.01/,
      /Total\s*\$2,480\.00/,
    ])
    // Every amount, from the heading down to the total, ends on one edge
    // and uses tabular figures.
    const amounts = lines.locator('.billing-amount')
    await expect(amounts).toHaveCount(7)
    const edges = await amounts.evaluateAll((cells) =>
      cells.map((cell) => {
        const range = document.createRange()
        range.selectNodeContents(cell)
        return {
          right: Math.round(range.getBoundingClientRect().right),
          numeric: getComputedStyle(cell).fontVariantNumeric,
        }
      }),
    )
    expect(new Set(edges.map((edge) => edge.right)).size).toBe(1)
    for (const edge of edges) expect(edge.numeric).toContain('tabular-nums')

    await expect(
      drawer.getByRole('region', { name: 'Payment method' }),
    ).toContainText('Visa ending in 4242')
    await expect(
      drawer.getByRole('region', { name: 'Activity' }).getByRole('listitem'),
    ).toHaveText([
      /Invoice created\s*Nov 18, 2026/,
      /Sent to billing@northstar\.example\s*Nov 18, 2026/,
      /Charged to Visa ending in 4242\s*Nov 18, 2026/,
    ])
    await expectNoAxeViolations(page, { include: '.billing-inspector' })
  })

  test('keeps the drawer and dialog actions in view in a low window', async ({
    page,
    docsUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const table = await openBilling(page, docsUrl)
    await page
      .getByRole('searchbox', { name: 'Search invoices' })
      .fill('INV-1050')
    await table.getByRole('button', { name: 'INV-1050', exact: true }).click()
    await page.setViewportSize({ width: 1024, height: 500 })
    const drawer = page.getByRole('dialog', { name: 'Invoice INV-1050' })
    const close = drawer.getByRole('button', { name: 'Close', exact: true })
    await expect(close).toBeFocused()

    // The body before the footer holds only text and scrolls with the keys.
    await page.keyboard.press('Shift+Tab')
    const body = drawer.getByRole('region', { name: 'Invoice details' })
    await expect(body).toBeFocused()
    await page.keyboard.press('End')
    await expect(
      drawer.getByRole('heading', { name: 'Activity' }),
    ).toBeInViewport()
    await expect(
      drawer.getByRole('heading', { name: 'Invoice INV-1050' }),
    ).toBeInViewport({ ratio: 1 })
    const refund = drawer.getByRole('button', { name: 'Issue refund' })
    await expect(refund).toBeInViewport({ ratio: 1 })

    await refund.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Refund INV-1050?' })
    await expect(
      dialog.getByRole('form', { name: 'Refund details' }),
    ).toBeVisible()
    await expect(
      dialog.getByRole('button', { name: 'Confirm refund' }),
    ).toBeInViewport({ ratio: 1 })
  })

  test('offers one footer action for each invoice status', async ({
    page,
    docsUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const table = await openBilling(page, docsUrl)
    const search = page.getByRole('searchbox', { name: 'Search invoices' })
    const toasts = page.getByRole('region', { name: 'Notifications' })

    async function open(id: string) {
      await search.fill(id)
      await table.getByRole('button', { name: id, exact: true }).click()
      const drawer = page.getByRole('dialog', { name: `Invoice ${id}` })
      await expect(drawer).toBeVisible()
      return drawer
    }
    async function close(drawer: ReturnType<typeof page.getByRole>) {
      await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
    }
    const footer = (drawer: ReturnType<typeof page.getByRole>) =>
      drawer.locator('[data-part="footer"]').getByRole('button')

    // Paid: refund.
    let drawer = await open('INV-1050')
    await expect(footer(drawer)).toHaveText(['Close', 'Issue refund'])
    await close(drawer)

    // Past due: send a reminder, which is added to the activity.
    drawer = await open('INV-1038')
    await expect(footer(drawer)).toHaveText(['Close', 'Send reminder'])
    const reminders = drawer
      .getByRole('listitem')
      .filter({ hasText: 'Payment reminder sent' })
    await expect(reminders).toHaveCount(0)
    const remind = drawer.getByRole('button', { name: 'Send reminder' })
    await remind.press('Enter')
    await expect(reminders).toHaveText([/Nov 18, 2026/])
    await expect(remind).toBeFocused()
    await expect(
      toasts.getByText('Reminder sent', { exact: true }),
    ).toBeVisible()
    await close(drawer)

    // Draft: mark paid, after which the invoice can be refunded.
    drawer = await open('INV-1049')
    await expect(footer(drawer)).toHaveText(['Close', 'Mark paid'])
    await drawer.getByRole('button', { name: 'Mark paid' }).press('Enter')
    await expect(drawer.getByText('Paid', { exact: true })).toBeVisible()
    await expect(
      drawer.getByRole('button', { name: 'Close', exact: true }),
    ).toBeFocused()
    await expect(footer(drawer)).toHaveText(['Close', 'Issue refund'])
    await expect(
      drawer.getByRole('region', { name: 'Activity' }).getByRole('listitem'),
    ).toHaveText([/Draft created/, /Marked paid\s*Nov 18, 2026/])
    await close(drawer)
    await expect(
      table.getByRole('row', { name: /INV-1049/ }).getByText('Paid'),
    ).toBeVisible()

    // Refunded: nothing left to do but close.
    drawer = await open('INV-1030')
    await expect(footer(drawer)).toHaveText(['Close'])
    await expect(
      drawer.getByRole('listitem').filter({ hasText: 'Refunded:' }),
    ).toHaveText(/Billed twice for the October region fee/)
    await close(drawer)
  })

  for (const build of builds) {
    test(`returns focus to search when a refund removes the drawer opener, ${build.name} build`, async ({
      page,
      docsUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const table = await openBilling(page, docsUrl, build.path)
      await page
        .getByRole('group', { name: 'Invoice status' })
        .getByRole('button', { name: 'Paid', exact: true })
        .press('Enter')
      const opener = table.getByRole('button', {
        name: 'INV-1050',
        exact: true,
      })
      await opener.press('Enter')
      const drawer = page.getByRole('dialog', { name: 'Invoice INV-1050' })
      await drawer.getByRole('button', { name: 'Issue refund' }).press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Refund INV-1050?' })
      await dialog
        .getByRole('textbox', { name: 'Refund reason' })
        .fill('Duplicate payment')
      await dialog
        .getByRole('button', { name: 'Confirm refund' })
        .press('Enter')
      await expect(dialog).toBeHidden()
      await expect(drawer.getByText('Refunded', { exact: true })).toBeVisible()
      await expect(opener).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
      await expect(
        page.getByRole('searchbox', { name: 'Search invoices' }),
      ).toBeFocused()
    })
  }
  for (const build of builds) {
    test(`offers row menu actions that fit each invoice status, ${build.name} build`, async ({
      page,
      docsUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const table = await openBilling(page, docsUrl, build.path)
      const search = page.getByRole('searchbox', { name: 'Search invoices' })
      const toasts = page.getByRole('region', { name: 'Notifications' })
      const menu = page.getByRole('menu')
      const actionsFor = (id: string) =>
        table.getByRole('button', { name: `Actions for ${id}`, exact: true })
      async function openMenu(id: string) {
        await search.fill(id)
        await actionsFor(id).press('Enter')
        await expect(menu).toBeVisible()
      }
      async function choose(item: string) {
        await menu.getByRole('menuitem', { name: item }).press('Enter')
        await expect(menu).toBeHidden()
      }

      // The trigger is an icon: its name comes from aria-label, not text.
      await search.fill('INV-1050')
      await expect(actionsFor('INV-1050')).toHaveText('')

      const expected = {
        'INV-1050': ['Download PDF', 'Refund…'],
        'INV-1038': ['Send reminder', 'Mark paid', 'Download PDF'],
        'INV-1049': ['Mark paid', 'Download PDF'],
        'INV-1030': ['Download PDF'],
      }
      for (const [id, items] of Object.entries(expected)) {
        await openMenu(id)
        await expect(menu.getByRole('menuitem')).toHaveText(items)
        if (id === 'INV-1038')
          await expectNoAxeViolations(page, {
            include: [build.gallery, '[role="menu"]'],
          })
        await page.keyboard.press('Escape')
        await expect(menu).toBeHidden()
        await expect(actionsFor(id)).toBeFocused()
      }

      // Sample download: a toast, then focus back on the trigger.
      await openMenu('INV-1030')
      await choose('Download PDF')
      await expect(
        toasts.getByText('INV-1030.pdf', { exact: true }),
      ).toBeVisible()
      await expect(actionsFor('INV-1030')).toBeFocused()

      // Past due: remind, then mark paid; the row stays and keeps focus.
      await openMenu('INV-1038')
      await choose('Send reminder')
      await expect(
        toasts.getByText('Reminder sent', { exact: true }),
      ).toBeVisible()
      await expect(actionsFor('INV-1038')).toBeFocused()
      await openMenu('INV-1038')
      await choose('Mark paid')
      await expect(
        table.getByRole('row', { name: /INV-1038/ }).getByText('Paid'),
      ).toBeVisible()
      await expect(actionsFor('INV-1038')).toBeFocused()

      // Refund confirms first: cancelling changes nothing.
      await openMenu('INV-1050')
      await choose('Refund…')
      const dialog = page.getByRole('dialog', { name: 'Refund INV-1050?' })
      await expect(dialog).toBeVisible()
      const reason = dialog.getByRole('textbox', { name: 'Refund reason' })
      await expect(reason).toBeFocused()
      await expectNoAxeViolations(page, { include: build.refund })
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(actionsFor('INV-1050')).toBeFocused()
      const row = table.getByRole('row', { name: /INV-1050/ })
      await expect(row.getByText('Paid', { exact: true })).toBeVisible()

      await openMenu('INV-1050')
      await choose('Refund…')
      await reason.fill('Duplicate payment')
      await dialog
        .getByRole('button', { name: 'Confirm refund' })
        .press('Enter')
      await expect(dialog).toBeHidden()
      await expect(row.getByText('Refunded', { exact: true })).toBeVisible()
      await expect(actionsFor('INV-1050')).toBeFocused()
    })
  }
  for (const build of builds) {
    test(`returns focus to search when a row action filters out its row, ${build.name} build`, async ({
      page,
      docsUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const table = await openBilling(page, docsUrl, build.path)
      const search = page.getByRole('searchbox', { name: 'Search invoices' })
      const status = page.getByRole('group', { name: 'Invoice status' })
      const menu = page.getByRole('menu')

      await status
        .getByRole('button', { name: 'Past due', exact: true })
        .click()
      const pastDue = table.getByRole('button', {
        name: 'Actions for INV-1038',
      })
      await pastDue.press('Enter')
      await menu.getByRole('menuitem', { name: 'Mark paid' }).press('Enter')
      await expect(pastDue).toHaveCount(0)
      await expect(search).toBeFocused()

      await status.getByRole('button', { name: 'Paid', exact: true }).click()
      const paid = table.getByRole('button', { name: 'Actions for INV-1050' })
      await paid.press('Enter')
      await menu.getByRole('menuitem', { name: 'Refund…' }).press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Refund INV-1050?' })
      await dialog
        .getByRole('textbox', { name: 'Refund reason' })
        .fill('Duplicate payment')
      await dialog
        .getByRole('button', { name: 'Confirm refund' })
        .press('Enter')
      await expect(dialog).toBeHidden()
      await expect(paid).toHaveCount(0)
      await expect(search).toBeFocused()
    })
  }
  test('navigates from docs and switches themes and source files', async ({
    page,
    docsUrl,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto(`${docsUrl}/getting-started`)
    await page
      .getByRole('navigation', { name: 'Main Navigation' })
      .getByRole('link', { name: 'Examples', exact: true })
      .click()
    // Examples opens the gallery index; its billing card leads to the app.
    await expect(page).toHaveURL(/\/examples\/?$/)
    await page
      .getByTestId('example-card')
      .getByRole('link', { name: 'Billing & Invoices', exact: true })
      .click()
    await expect(page).toHaveURL(/\/examples\/billing$/)
    await expect(
      page.getByRole('heading', { name: 'Billing & Invoices' }),
    ).toBeVisible()
    // The gallery index has the same heading, so wait for something only the
    // app page has. The docs move focus to the skip link when the new page
    // arrives, which would swallow a key pressed before then.
    await expect(
      page.getByRole('button', { name: 'View source' }),
    ).toBeVisible()
    // A click before hydration loads the page instead of routing to it, and a
    // key pressed before that page hydrates is lost too.
    await page.waitForFunction(() =>
      Boolean(
        (document.querySelector('#app') as { __vue_app__?: unknown } | null)
          ?.__vue_app__,
      ),
    )
    const html = page.locator('html')
    const themes = page.getByRole('radiogroup', { name: 'Documentation theme' })
    for (const name of ['Calm', 'Vibrant', 'Mono', 'Default']) {
      await themes.getByRole('radio', { name, exact: true }).press('Space')
      await expect(html).toHaveAttribute('data-ghost-theme', name.toLowerCase())
    }
    const appearance = page.getByRole('switch', {
      name: /Switch to (light|dark) theme/i,
    })
    const initial = await html.getAttribute('data-ghost-mode')
    await appearance.press('Space')
    await expect(html).toHaveAttribute(
      'data-ghost-mode',
      initial === 'dark' ? 'light' : 'dark',
    )

    await page.getByRole('button', { name: 'View source' }).press('Enter')
    const source = page.getByRole('region', { name: 'Source' })
    const workspace = source.getByRole('radio', {
      name: 'BillingWorkspace.vue',
      exact: true,
    })
    await workspace.focus()
    await page.keyboard.press('ArrowRight')
    const inspector = source.getByRole('radio', {
      name: 'InvoiceInspector.vue',
      exact: true,
    })
    await expect(inspector).toBeFocused()
    await expect(inspector).toBeChecked()
    await source
      .getByRole('button', { name: 'Copy vue code', exact: true })
      .press('Enter')
    await expect(source.getByRole('status')).toHaveText('Copied')
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toContain('GhostDrawerContent')
  })

  test('contains horizontal scrolling in a narrow forced-colors viewport', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 820 })
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
    const table = await openBilling(page, docsUrl)
    const region = page.getByRole('region', {
      name: 'Invoices table scroll region',
    })
    await region.focus()
    await expect(region).toBeFocused()
    await expect(table.getByText('Draft').first()).toBeVisible()
    await page.getByRole('button', { name: 'View source' }).press('Enter')
    await expect(
      page
        .getByRole('region', { name: 'Source' })
        .getByRole('button', { name: 'Copy vue code', exact: true }),
    ).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320)
    await expectNoAxeViolations(page, { include: '.billing-gallery' })
  })

  for (const width of [360, 390] as const) {
    for (const mode of ['light', 'dark'] as const) {
      test(`fits a ${String(width)}px ${mode} phone without sideways scrolling`, async ({
        page,
        docsUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ colorScheme: mode })
        const table = await openBilling(page, docsUrl)
        await expect(page.locator('html')).toHaveAttribute(
          'data-ghost-mode',
          mode,
        )
        const region = page.getByRole('region', {
          name: 'Invoices table scroll region',
        })
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          ),
        ).toBeLessThanOrEqual(0)
        expect(
          await region.evaluate((node) => node.scrollWidth - node.clientWidth),
        ).toBeLessThanOrEqual(0)

        // The status filter is a one-line select; no label breaks.
        await expect(
          page.getByRole('group', { name: 'Invoice status' }),
        ).toBeHidden()
        const status = page.getByRole('combobox', {
          name: 'Status',
          exact: true,
        })
        await expect(status).toBeVisible()
        await status.press('Enter')
        await page.getByRole('option', { name: 'Past due' }).click()
        await expect(status).toHaveText('Past due')
        // Line boxes of the label text only; the chevron icon sits apart.
        const statusLines = await status.evaluate((node) => {
          const tops = new Set<number>()
          const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
          for (
            let text = walker.nextNode();
            text !== null;
            text = walker.nextNode()
          ) {
            if (!text.textContent?.trim()) continue
            const range = document.createRange()
            range.selectNodeContents(text)
            for (const rect of range.getClientRects())
              tops.add(Math.round(rect.top))
          }
          return tops.size
        })
        expect(statusLines).toBe(1)
        await expect(table.getByRole('row')).toHaveCount(8)

        // In every row, customer and amount share the top line and ID, date
        // and status share the line below, all inside the visible table.
        // Past due has the widest badge.
        const rows = await table.locator('tbody tr').evaluateAll((nodes) =>
          nodes.map((node) => {
            /** Box of the cell's control or, for plain text, its first line. */
            function contentBox(cell: Element) {
              const control = cell.querySelector('button, input, .ghost-badge')
              if (control) return control.getBoundingClientRect()
              const range = document.createRange()
              range.selectNodeContents(cell)
              return range.getClientRects()[0] ?? cell.getBoundingClientRect()
            }
            const container = node.closest('[role="region"]')
            if (!container) throw new Error('Expected the scroll region')
            const bounds = container.getBoundingClientRect()
            const cells = [...node.children].map((cell) => {
              const { top, bottom, left, right } = contentBox(cell)
              return { top, bottom, left, right }
            })
            return { cells, left: bounds.left, right: bounds.right }
          }),
        )
        expect(rows).toHaveLength(7)
        const middle = (box: { top: number; bottom: number }) =>
          (box.top + box.bottom) / 2
        for (const layout of rows) {
          const [, id, customer, issued, badge, amount, actions] = layout.cells
          if (!id || !customer || !issued || !badge || !amount || !actions)
            throw new Error('Expected seven cells')
          expect(Math.abs(customer.top - amount.top)).toBeLessThanOrEqual(4)
          for (const second of [id, issued, badge]) {
            expect(second.top).toBeGreaterThanOrEqual(amount.bottom)
            expect(Math.abs(middle(second) - middle(id))).toBeLessThanOrEqual(2)
          }
          for (const cell of layout.cells) {
            expect(cell.left).toBeGreaterThanOrEqual(layout.left - 1)
            expect(cell.right).toBeLessThanOrEqual(layout.right + 1)
          }
        }

        const row = table.getByRole('row').filter({ hasText: 'INV-1037' })
        // Row actions stay one Tab after the invoice ID.
        const invoiceId = row.getByRole('button', {
          name: 'INV-1037',
          exact: true,
        })
        await invoiceId.focus()
        await page.keyboard.press('Tab')
        const menuButton = row.getByRole('button', {
          name: 'Actions for INV-1037',
        })
        await expect(menuButton).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(
          page.getByRole('menuitem', { name: 'Send reminder' }),
        ).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(menuButton).toBeFocused()
        await expectNoAxeViolations(page, { include: '.billing-gallery' })
      })
    }
  }

  test('renders one fixed-height app frame that scrolls its rows on desktop', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    const table = await openBilling(page, docsUrl)

    // The page title names the example on the docs scale; the app's own
    // header carries "Invoices" one level down.
    await expect(
      page.getByRole('heading', { level: 1, name: 'Billing & Invoices' }),
    ).toBeVisible()
    await expect(
      page
        .locator('.billing-workspace')
        .getByRole('heading', { level: 2, name: 'Invoices', exact: true }),
    ).toBeVisible()

    const frame = page.locator('.billing-workspace')
    const height = await frame.evaluate(
      (node) => node.getBoundingClientRect().height,
    )
    expect(Math.abs(height - 720)).toBeLessThanOrEqual(2)

    // No second card inside the frame: the table and metrics draw no border
    // or fill of their own.
    const surfaces = await frame.evaluate((node) =>
      [
        node.querySelector('.ghost-data-table'),
        ...node.querySelectorAll('.billing-metrics__item'),
      ].map((element) => {
        if (!element) throw new Error('Expected the table and metrics')
        const style = getComputedStyle(element)
        return {
          background: style.backgroundColor,
          border: style.borderTopWidth,
        }
      }),
    )
    for (const surface of surfaces) {
      expect(surface.background).toBe('rgba(0, 0, 0, 0)')
      expect(surface.border).toBe('0px')
    }

    // The rows scroll inside the frame; the footer stays in view.
    const region = page.getByRole('region', {
      name: 'Invoices table scroll region',
    })
    const scroll = await region.evaluate((node) => {
      node.scrollTop = 200
      return {
        overflow: node.scrollHeight - node.clientHeight,
        top: node.scrollTop,
      }
    })
    expect(scroll.overflow).toBeGreaterThan(0)
    expect(scroll.top).toBeGreaterThan(0)
    const footer = frame.locator('[data-part="footer"]')
    const [frameBox, footerBox] = await Promise.all([
      frame.boundingBox(),
      footer.boundingBox(),
    ])
    if (!frameBox || !footerBox) throw new Error('Expected frame boxes')
    expect(footerBox.y + footerBox.height).toBeLessThanOrEqual(
      frameBox.y + frameBox.height + 1,
    )
    await expect(
      table.getByRole('columnheader', { name: 'Amount' }),
    ).toBeInViewport()

    // A pressed metric keeps a non-color cue: its bottom bar.
    const paid = page.getByRole('button', { name: /^Paid \$/ })
    await paid.click()
    await expect(paid).toHaveAttribute('aria-pressed', 'true')
    expect(
      await paid.evaluate((node) => getComputedStyle(node).borderBottomWidth),
    ).toBe('3px')
    await expectNoAxeViolations(page, { include: '.billing-gallery' })
  })

  test('keeps the natural frame height on a phone', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await openBilling(page, docsUrl)
    const region = page.getByRole('region', {
      name: 'Invoices table scroll region',
    })
    expect(
      await region.evaluate((node) => node.scrollHeight - node.clientHeight),
    ).toBeLessThanOrEqual(0)
  })

  test('closes the phone status select when the workspace widens', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await openBilling(page, docsUrl)
    const select = page.getByRole('combobox', { name: 'Status', exact: true })
    await select.press('Enter')
    await expect(page.getByRole('listbox')).toBeVisible()

    // As when a phone rotates past the breakpoint.
    await page.setViewportSize({ width: 1280, height: 900 })
    await expect(page.getByRole('listbox')).toBeHidden()
    await expect(
      page
        .getByRole('group', { name: 'Invoice status' })
        .getByRole('button', { name: 'All', exact: true }),
    ).toBeFocused()
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`renders the ${mode} showcase @visual`, async ({ page, docsUrl }) => {
      await page.setViewportSize(
        mode === 'light'
          ? { width: 1280, height: 1200 }
          : { width: 390, height: 1440 },
      )
      await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
      await openBilling(page, docsUrl)
      await expect(page.locator('html')).toHaveAttribute(
        'data-ghost-mode',
        mode,
      )
      // The recovery section below the workspace loads its rows after mount.
      await expect(
        page.getByText('2,300 unpaid invoices', { exact: true }),
      ).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => {
        window.scrollTo(0, 0)
      })
      await expect(page.locator('.billing-gallery')).toHaveScreenshot(
        `billing-ops-${mode}.png`,
      )
    })
  }
})
