import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The `rowHeader` column (DataTable spec "Row header column amendment") on the
 * pinned `data-table/column-chooser` example and on the themed preset.
 */

/** The example starts sorted by amount, largest first. */
const customers = [
  'Orbit Analytics',
  'Summit Supply',
  'Lumen Works',
  'Harbor & Co.',
  'Juniper Health',
]

/** Where the cell's text starts, whatever padding its controls add. */
const textStart = (cell: Locator): Promise<number> =>
  cell.evaluate((node) => {
    const walker = node.ownerDocument.createTreeWalker(
      node,
      NodeFilter.SHOW_TEXT,
    )
    let text = walker.nextNode()
    while (text && !text.textContent?.trim()) text = walker.nextNode()
    if (!text) return Number.NaN
    const range = node.ownerDocument.createRange()
    range.selectNodeContents(text)
    // Leading white space of the template takes no room in a cell.
    return Math.round(range.getBoundingClientRect().left)
  })

const background = (cell: Locator): Promise<string> =>
  cell.evaluate((node) => getComputedStyle(node).backgroundColor)

async function openThemed(
  page: Page,
  playgroundUrl: string,
  mode: 'light' | 'dark',
): Promise<Locator> {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'data-table/themed-invoices',
    { mode },
  )
  const table = preview.getByRole('table', { name: 'Invoices' })
  await expect(table.getByRole('rowheader')).toHaveCount(4)
  return table
}

test.describe('DataTable row header @component:GhostDataTablePreset', () => {
  test('names every row by role, also once the column is pinned @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/column-chooser',
    )
    const table = preview.getByRole('table', {
      name: 'Invoices with chosen columns',
    })
    const headers = table.getByRole('rowheader')
    await expect(headers).toHaveText(customers)

    await preview.getByRole('button', { name: 'Columns', exact: true }).click()
    const chooser = page.getByRole('dialog', { name: 'Columns' })
    // Moved away from the first place, then pinned there again.
    await chooser.getByRole('button', { name: 'Move Customer later' }).click()
    await expect(table.locator('thead th').first()).toHaveText('Invoice')
    await expect(headers).toHaveCount(5)
    await chooser.getByRole('button', { name: 'Pin Customer' }).click()
    await expect(headers.first()).toHaveAttribute('data-pinned', 'start')
    await expect(headers).toHaveText(customers)

    await chooser.getByRole('checkbox', { name: 'Invoice' }).click()
    await expect(headers).toHaveCount(5)
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`lines up with its heading and takes the row background in ${mode} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const table = await openThemed(page, playgroundUrl, mode)
      const headers = table.getByRole('rowheader')
      const heading = table.getByRole('columnheader', { name: 'Customer' })
      expect(await textStart(headers.first())).toBe(
        await textStart(heading.getByRole('button')),
      )
      await expect(headers.first()).toHaveCSS('font-weight', '600')

      const selected = table.locator('tbody tr[data-selected="true"]').first()
      expect(await background(selected.getByRole('rowheader'))).toBe(
        await background(selected.getByRole('cell').last()),
      )

      const plain = table
        .locator('tbody tr:not([data-selected], [data-detail-row])')
        .first()
      const resting = await background(plain.getByRole('rowheader'))
      await plain.getByRole('rowheader').hover()
      await expect
        .poll(() => background(plain.getByRole('rowheader')))
        .not.toBe(resting)
      expect(await background(plain.getByRole('rowheader'))).toBe(
        await background(plain.getByRole('cell').last()),
      )
    })
  }

  // One row is hovered and two are selected in each picture.
  for (const look of ['light', 'dark', 'forced'] as const) {
    test(`keeps the row look in ${look} colors @visual`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({
        forcedColors: look === 'forced' ? 'active' : 'none',
        reducedMotion: 'reduce',
      })
      const table = await openThemed(
        page,
        playgroundUrl,
        look === 'dark' ? 'dark' : 'light',
      )
      await expectNoAxeViolations(page, {
        include: '.ghost-data-table[data-themed]',
      })
      await table
        .locator('tbody tr:not([data-selected], [data-detail-row])')
        .first()
        .getByRole('rowheader')
        .hover()
      await expect(table).toHaveScreenshot(`data-table-row-header-${look}.png`)
    })
  }
})
