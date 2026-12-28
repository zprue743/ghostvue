import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * `useGhostDataTableColumnLayout` (DataTable spec "Column layout helper") on
 * the `data-table/column-chooser` example, and what hiding a column does to a
 * virtualized preset on its own fixture page
 * (apps/playground/data-table-columns.html).
 */

const STORAGE_KEY = 'ghostvue-example:invoice-columns'

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'data-table/column-chooser',
  )
  return {
    table: preview.getByRole('table', { name: 'Invoices with chosen columns' }),
    trigger: preview.getByRole('button', { name: 'Columns', exact: true }),
    chooser: page.getByRole('dialog', { name: 'Columns' }),
  }
}

async function expectColumns(table: Locator, names: string[]): Promise<void> {
  await expect(table.locator('thead th')).toHaveText(names)
}

test.describe('DataTable column chooser @component:GhostDataTablePreset', () => {
  test('hides and moves columns by keyboard, keeps focus, and restores them after a reload @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { table, trigger, chooser } = await openExample(page, playgroundUrl)
    await expectColumns(table, [
      'Customer',
      'Invoice',
      'Status',
      'Due',
      'Amount',
    ])

    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(chooser).toBeVisible()
    await expectNoAxeViolations(page)

    // Customer always shows, and Amount is the sorted column.
    await expect(
      chooser.getByRole('checkbox', { name: 'Customer' }),
    ).toBeDisabled()
    await expect(
      chooser.getByRole('checkbox', { name: 'Amount' }),
    ).toBeDisabled()

    const status = chooser.getByRole('checkbox', { name: 'Status' })
    await status.focus()
    await page.keyboard.press('Space')
    await expect(status).not.toBeChecked()
    await expect(status).toBeFocused()
    await expectColumns(table, ['Customer', 'Invoice', 'Due', 'Amount'])

    // The button that moves a column keeps focus at every step, also once it
    // has nothing left to do.
    const earlier = chooser.getByRole('button', { name: 'Move Due earlier' })
    await earlier.focus()
    for (const place of [3, 2, 1]) {
      await page.keyboard.press('Enter')
      await expect(chooser.getByRole('status')).toHaveText(
        `Due, column ${String(place)} of 5`,
      )
      await expect(earlier).toBeFocused()
    }
    await expect(earlier).toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Space')
    await expect(earlier).toBeFocused()
    await expectColumns(table, ['Due', 'Customer', 'Invoice', 'Amount'])

    const later = chooser.getByRole('button', { name: 'Move Customer later' })
    await later.focus()
    await page.keyboard.press('Space')
    await expect(later).toBeFocused()
    await expectColumns(table, ['Due', 'Invoice', 'Customer', 'Amount'])
    // Cells follow their headers.
    await expect(table.locator('tbody tr').first().locator('td')).toHaveText([
      '2026-12-31',
      'INV-2057',
      'Orbit Analytics',
      '$4,200.00',
    ])
    await expectNoAxeViolations(page)

    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()

    const reopened = await openExample(page, playgroundUrl)
    await expectColumns(reopened.table, [
      'Due',
      'Invoice',
      'Customer',
      'Amount',
    ])

    await reopened.trigger.click()
    await reopened.chooser
      .getByRole('button', { name: 'Reset columns' })
      .click()
    await expectColumns(reopened.table, [
      'Customer',
      'Invoice',
      'Status',
      'Due',
      'Amount',
    ])
  })

  test('resizes and pins columns without dragging, and stores a drag once it ends @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { table, trigger, chooser } = await openExample(page, playgroundUrl)
    const headers = table.locator('thead th')
    const widths = (): Promise<number[]> =>
      headers.evaluateAll((cells) =>
        cells.map((cell) => Math.round(cell.getBoundingClientRect().width)),
      )
    const stored = (): Promise<unknown> =>
      page.evaluate(
        (key): unknown => JSON.parse(localStorage.getItem(key) ?? 'null'),
        STORAGE_KEY,
      )

    const [customer = 0, ...others] = await widths()
    await trigger.click()
    await chooser.getByRole('button', { name: 'Make Customer wider' }).click()
    await expect.poll(async () => (await widths())[0]).toBe(customer + 32)
    const after = (await widths()).slice(1)
    others.forEach((width, index) => {
      expect(Math.abs((after[index] ?? 0) - width)).toBeLessThanOrEqual(1)
    })
    await expect(chooser.getByRole('status')).toHaveText(
      `Customer, ${String(customer + 32)} pixels wide`,
    )

    // Pinning moves the column to the edge and keeps focus on the button.
    const pin = chooser.getByRole('button', { name: 'Pin Status' })
    await pin.focus()
    await page.keyboard.press('Enter')
    await expect(pin).toBeFocused()
    await expect(pin).toHaveAttribute('aria-pressed', 'true')
    await expect(chooser.getByRole('status')).toHaveText(
      'Status, column 1 of 5, pinned',
    )
    await expect(headers.first()).toHaveText('Status')
    await expect(headers.first()).toHaveAttribute('data-pinned', 'start')
    await expect(
      chooser.getByRole('button', { name: 'Move Status later' }),
    ).toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Escape')

    const handle = table.getByRole('separator', { name: 'Width of Customer' })
    const box = await handle.boundingBox()
    if (!box) throw new Error('The handle is not drawn')
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + 12, y)
    await page.mouse.down()
    await page.mouse.move(box.x - 8, y)
    await expect(handle).toHaveAttribute('aria-valuenow', String(customer + 12))
    expect(await stored()).toMatchObject({
      widths: { customer: customer + 32 },
    })
    await page.mouse.up()
    expect(await stored()).toMatchObject({
      widths: { customer: customer + 12 },
      pinned: { status: 'start' },
    })

    const reopened = await openExample(page, playgroundUrl)
    await expect(
      reopened.table.getByRole('separator', { name: 'Width of Customer' }),
    ).toHaveAttribute('aria-valuenow', String(customer + 12))
    await expect(reopened.table.locator('thead th').first()).toHaveText(
      'Status',
    )
  })

  test('clearing the sort of a column saved as hidden keeps the column and its focus', async ({
    page,
    playgroundUrl,
  }) => {
    await page.addInitScript((key) => {
      localStorage.setItem(key, '{"order":[],"hidden":["amount","due"]}')
    }, STORAGE_KEY)
    const { table, trigger, chooser } = await openExample(page, playgroundUrl)
    const columns = ['Customer', 'Invoice', 'Status', 'Amount']
    await expectColumns(table, columns)

    const amount = table.getByRole('button', { name: 'Amount' })
    await amount.focus()
    await page.keyboard.press('Enter')
    await expect(table.locator('th[aria-sort]')).toHaveCount(0)
    await expect(amount).toBeFocused()
    await expectColumns(table, columns)

    // Unsorted, it can be hidden like the others.
    await trigger.click()
    await chooser.getByRole('checkbox', { name: 'Amount' }).uncheck()
    await expectColumns(table, ['Customer', 'Invoice', 'Status'])
  })
})

test.describe('column layout in a virtualized preset @component:GhostDataTablePreset', () => {
  async function openFixture(page: Page, playgroundUrl: string) {
    await page.goto(`${playgroundUrl}/data-table-columns.html`)
    const viewport = page.locator('[data-part="viewport"]')
    await expect(
      viewport.locator('tr[data-virtual-spacer]').first(),
    ).toBeAttached()
    return viewport
  }

  test('reveals an unmounted row in place after a wrapping column is hidden', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openFixture(page, playgroundUrl)
    const row = (id: string) =>
      viewport.locator('tbody tr', {
        has: page.getByRole('cell', { name: id, exact: true }),
      })
    // Measure tall rows along the way, so stale heights would add up.
    for (let top = 0; top <= 6000; top += 300) {
      await viewport.evaluate((element, offset) => {
        element.scrollTop = offset
      }, top)
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(resolve))
          }),
      )
    }

    await page.getByRole('checkbox', { name: 'Notes' }).uncheck()
    // 1,000 one-line rows. The tall rows seen above must not count any more,
    // or the spacers and the scrollbar keep room for them.
    await expect
      .poll(() => viewport.evaluate((element) => element.scrollHeight))
      .toBeLessThan(25_000)
    await page.getByRole('button', { name: 'Go to shp-800' }).click()
    await expect(row('shp-800')).toBeInViewport()
    const gap = await row('shp-800').evaluate((element) => {
      const region = element.closest('[data-part="viewport"]')
      return (
        element.getBoundingClientRect().top -
        (region?.getBoundingClientRect().top ?? 0)
      )
    })
    expect(Math.abs(gap)).toBeLessThan(3)
    await expect(viewport.locator('thead th')).toHaveText(['Shipment'])
  })

  test('Tab reaches the buttons of a column shown after the rows were searched', async ({
    page,
    playgroundUrl,
  }) => {
    const viewport = await openFixture(page, playgroundUrl)
    const after = page.getByRole('button', { name: 'After the table' })
    await viewport.focus()
    // No row has a control yet. Tab searches them all, keeps focus on the
    // viewport while it does, and a later press leaves the table.
    await expect(async () => {
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused({ timeout: 1000 })
    }).toPass()

    await page.getByRole('checkbox', { name: 'Actions' }).check()
    await viewport.focus()
    await page.keyboard.press('Tab')
    const track = page.getByRole('button', { name: 'Track shp-39' })
    await expect(track).toBeFocused()
    await expect(track).toBeInViewport()

    // Hiding another column leaves focus on the row's control. A script click
    // stands in for an app control that does not take focus.
    await page
      .getByRole('checkbox', { name: 'Notes' })
      .evaluate((input: HTMLElement) => {
        input.click()
      })
    await expect(viewport.locator('thead th')).toHaveText([
      'Shipment',
      'Actions',
    ])
    await expect(track).toBeFocused()
    await expectNoAxeViolations(page)
  })
})
