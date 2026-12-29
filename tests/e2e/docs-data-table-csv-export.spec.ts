import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

import type { Download, Locator, Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { docsTest, waitForHydration } from '../support/docs'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The data-table/csv-export example against the worked examples of the
 * approved CSV export note (docs/plans/csv-export.md, section 7): each
 * download is compared byte for byte with the expected file, BOM included.
 * The rules behind the bytes are covered in
 * tests/integration/data-table-csv-export-example.test.ts.
 */

const EXAMPLE_ID = 'data-table/csv-export'
const PREVIEW = '[data-testid="ghost-example-preview"]'

const sha256 = (bytes: Buffer) =>
  createHash('sha256').update(bytes).digest('hex')

/** The 7.2 file (no BOM), from the 7.1 fixture rule and its special records. */
function filteredFile(skip: readonly number[] = []): string {
  const owners = ['Avery', 'Bo', 'Chen', 'Dia', 'Eli']
  const special: Record<number, string> = {
    7: 'Avery,"Fix export, then retry"',
    31: 'Bo,"Review ""Open issues"" label"',
    58: 'Chen,Follow up on print preview',
    92: 'Dia,Check date headings',
    120: 'Zoe,"\'=HYPERLINK(""http://example.test"",""Open"")"',
    121: "Avery,'-1 day offset in due dates",
    122: 'Bo,"Line one\nline two"',
    124: ',Triage unowned import — batch 2',
  }
  let text = 'Owner,Title\r\n'
  for (let n = 1; n <= 240; n += 1) {
    if (skip.includes(n)) continue
    text += `${special[n] ?? `${owners[(n - 1) % 5] ?? ''},Issue ${String(n)}`}\r\n`
  }
  return text
}

const SELECTED_BY_NUMBER =
  'Owner,Title\r\nAvery,"Fix export, then retry"\r\nBo,"Review ""Open issues"" label"\r\nChen,Follow up on print preview\r\nDia,Check date headings\r\n'
const SELECTED_BY_TITLE =
  'Owner,Title\r\nDia,Check date headings\r\nAvery,"Fix export, then retry"\r\nChen,Follow up on print preview\r\nBo,"Review ""Open issues"" label"\r\n'
const SELECTED_PARTIAL =
  'Owner,Title\r\nAvery,"Fix export, then retry"\r\nBo,"Review ""Open issues"" label"\r\nDia,Check date headings\r\n'

/** Asserts the download is the BOM plus `text` as UTF-8, with its size and hash. */
async function expectFile(
  download: Download,
  fileName: string,
  text: string,
  size: number,
  hash: string,
): Promise<void> {
  expect(download.suggestedFilename()).toBe(fileName)
  const bytes = await readFile(await download.path())
  expect(bytes.subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]))
  expect(bytes.subarray(3).toString('utf8')).toBe(text)
  expect(bytes.length).toBe(size)
  expect(sha256(bytes)).toBe(hash)
}

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
  const table = preview.getByRole('table', { name: 'Open issues' })
  await expect(table.locator('tbody tr')).toHaveCount(25)
  await expect(table).not.toHaveAttribute('aria-busy', 'true')
  return { preview, table }
}

function exportFiltered(preview: Locator): Locator {
  return preview.getByRole('button', { name: /^Export filtered/ })
}

function exportSelected(preview: Locator): Locator {
  return preview.getByRole('button', { name: /^Export selected/ })
}

function issueCheckbox(table: Locator, issue: number): Locator {
  return table.getByRole('checkbox', { name: `Select issue ${String(issue)}` })
}

/** Pages with Next and Previous and waits for the new server page. */
async function goToPage(
  preview: Locator,
  table: Locator,
  from: number,
  to: number,
): Promise<void> {
  const step = to > from ? 'Next page' : 'Previous page'
  const pager = preview.getByRole('navigation', { name: 'Open issues pages' })
  for (let page = from; page !== to; page += to > from ? 1 : -1) {
    await pager.getByRole('button', { name: step }).click()
  }
  await expect(issueCheckbox(table, (to - 1) * 25 + 1)).toBeVisible()
  await expect(table).not.toHaveAttribute('aria-busy', 'true')
}

/** Checks 92, 7, 58 and 31 on pages 4, 1, 3 and 2, in that order. */
async function selectFourIssues(preview: Locator, table: Locator) {
  await goToPage(preview, table, 1, 4)
  await issueCheckbox(table, 92).check()
  await goToPage(preview, table, 4, 1)
  await issueCheckbox(table, 7).check()
  await goToPage(preview, table, 1, 3)
  await issueCheckbox(table, 58).check()
  await goToPage(preview, table, 3, 2)
  await issueCheckbox(table, 31).check()
}

/** Presses the action from the keyboard and returns its download. */
async function pressExport(page: Page, action: Locator): Promise<Download> {
  const downloadPromise = page.waitForEvent('download')
  await action.focus()
  await page.keyboard.press('Enter')
  return downloadPromise
}

test.describe('DataTable CSV export example @component:GhostDataTablePreset', () => {
  test('exports 240 filtered records (7.2) while the action stays focused and busy', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview } = await openExample(page, playgroundUrl)
    const filtered = exportFiltered(preview)
    const selected = exportSelected(preview)
    await expect(filtered).toHaveText('Export filtered (240)')
    await expect(selected).toHaveText('Export selected (0)')
    // An empty `ids` selection has nothing to export.
    await expect(selected).toBeDisabled()
    await expectNoAxeViolations(page, { include: PREVIEW })

    const downloadPromise = page.waitForEvent('download')
    await filtered.focus()
    await page.keyboard.press('Enter')
    // Loading keeps the pressed action focusable and focused; the other waits.
    await expect(filtered).toHaveAttribute('aria-busy', 'true')
    await expect(filtered).toBeFocused()
    await expect(selected).toBeDisabled()
    const download = await downloadPromise
    await expectFile(
      download,
      'issues-filtered.csv',
      filteredFile(),
      3760,
      'cbf399f637b37e46d85fb0f8ce80f6d02a08ae94e6d3fa6e00571d80e0c44bfa',
    )
    await expect(preview.getByTestId('export-status')).toHaveText(
      'Exported 240 records.',
    )
    await expect(preview.getByTestId('export-status')).toHaveAttribute(
      'role',
      'status',
    )
    await expect(filtered).not.toHaveAttribute('aria-busy', 'true')
    await expect(filtered).toBeFocused()
  })

  test('exports four selected issues from four pages (7.3), then by title', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, table } = await openExample(page, playgroundUrl)
    await selectFourIssues(preview, table)
    const selected = exportSelected(preview)
    await expect(selected).toHaveText('Export selected (4)')
    await expect(selected).toBeEnabled()

    await expectFile(
      await pressExport(page, selected),
      'issues-selected.csv',
      SELECTED_BY_NUMBER,
      141,
      '775179e2b0ea49147062e413a2032025b8f9d901d208dd65026f4cebef9fcb09',
    )
    await expect(preview.getByTestId('export-status')).toHaveText(
      'Exported 4 records.',
    )

    // Sorting keeps the selection, and the export sends the new sort.
    await table.getByRole('button', { name: 'Title' }).click()
    await expect(
      table.getByRole('columnheader', { name: 'Title' }),
    ).toHaveAttribute('aria-sort', 'ascending')
    await expect(table).not.toHaveAttribute('aria-busy', 'true')
    await expect(selected).toHaveText('Export selected (4)')
    await expectFile(
      await pressExport(page, selected),
      'issues-selected.csv',
      SELECTED_BY_TITLE,
      141,
      '6b1549687aefff9dc0caa370c7fbebe542f89bfbd28815fd7fefa895901bfa91',
    )
  })

  test('reports a partial result after issue 58 is deleted on the server', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, table } = await openExample(page, playgroundUrl)
    await selectFourIssues(preview, table)
    const remove = preview.getByRole('button', {
      name: 'Delete issue 58 on the server',
    })
    await remove.click()
    await expect(remove).toBeDisabled()
    await expect(table).not.toHaveAttribute('aria-busy', 'true')
    const selected = exportSelected(preview)
    // The selection is kept: issue 58 is still listed until the server answers.
    await expect(selected).toHaveText('Export selected (4)')

    await expectFile(
      await pressExport(page, selected),
      'issues-selected.csv',
      SELECTED_PARTIAL,
      108,
      'e8ca3a9365899a3b5eedef9e3f61fd91545d2652053168c166908af18cf7c8d6',
    )
    await expect(preview.getByTestId('export-status')).toHaveText(
      'Exported 3 of 4 selected records. 1 is no longer available.',
    )
  })

  test('exports a query selection minus two exclusions (7.4)', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, table } = await openExample(page, playgroundUrl)
    await table
      .getByRole('checkbox', { name: 'Select all issues on this page' })
      .check()
    await preview
      .getByRole('button', { name: 'Select all 240 open issues' })
      .click()
    const selected = exportSelected(preview)
    await expect(selected).toHaveText('Export selected (240)')

    await issueCheckbox(table, 7).uncheck()
    await goToPage(preview, table, 1, 5)
    await issueCheckbox(table, 120).uncheck()
    await expect(selected).toHaveText('Export selected (at least 238)')
    await expectNoAxeViolations(page, { include: PREVIEW })

    await expectFile(
      await pressExport(page, selected),
      'issues-selected.csv',
      filteredFile([7, 120]),
      3675,
      '4b24c97d7bac5ee5dd34244505bff45dc257d29cd31e80ed163150db81cbeea8',
    )
    await expect(preview.getByTestId('export-status')).toHaveText(
      'Exported 238 records.',
    )

    // Drift: membership changed since the opt-in, and the file still downloads.
    await preview
      .getByRole('button', { name: 'Delete issue 58 on the server' })
      .click()
    await expect(table).not.toHaveAttribute('aria-busy', 'true')
    const drifted = await pressExport(page, selected)
    expect(drifted.suggestedFilename()).toBe('issues-selected.csv')
    await expect(preview.getByTestId('export-status')).toHaveText(
      'Exported 237 records. 238 were selected when you chose all matching.',
    )
  })
})

docsTest(
  'renders the CSV export recipe in the DataTable guide with its source',
  async ({ page, docsUrl }) => {
    await page.goto(`${docsUrl}/components/data-table.html#csv-export`)
    // The server renders an empty table; the rows load once Vue takes over,
    // which on this long page can take longer than one assertion waits.
    await waitForHydration(page)
    const example = page.locator(`[data-example-id="${EXAMPLE_ID}"]`)
    const table = example.getByRole('table', { name: 'Open issues' })
    await expect(table.locator('tbody tr')).toHaveCount(25)
    await expect(
      example.getByRole('button', { name: 'Export filtered (240)' }),
    ).toBeVisible()

    await openExampleSource(page, EXAMPLE_ID)
    const source = exampleSourceBlock(page, EXAMPLE_ID)
    await expect(source).toContainText('export function toCsv')
    await expect(source).toContainText('<script setup lang="ts">')
  },
)
