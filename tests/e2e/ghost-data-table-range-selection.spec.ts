import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Shift range selection with real pointer and key events (DataTable spec
 * "Shift range selection") on apps/playground/data-table-virtual.html, where
 * INV-002 starts selected. The fixture prints how often the model was written.
 */

async function open(page: Page, playgroundUrl: string, query: string) {
  await page.goto(`${playgroundUrl}/data-table-virtual.html?${query}`)
  await expect(row(page, 1)).toBeVisible()
}

function row(page: Page, number: number): Locator {
  const id = `INV-${String(number).padStart(3, '0')}`
  return page.getByRole('checkbox', { name: `Select row ${id}`, exact: true })
}

/** `writes: ids`, with ids given as numbers. */
async function expectSelected(page: Page, writes: number, ids: number[]) {
  const text = ids.map((id) => `INV-${String(id).padStart(3, '0')}`).join(' ')
  await expect(page.getByTestId('selected')).toHaveText(
    `${String(writes)}: ${text}`,
  )
}

const status = (page: Page) => page.locator('[data-part="selection-status"]')

test.describe('GhostDataTablePreset range selection @component:GhostDataTablePreset', () => {
  test('Shift+click selects and clears a range once, in both directions @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'rows=off&range')
    await row(page, 4).click()
    // Shift+click must not extend the page's text selection from this caret.
    await page.getByRole('cell', { name: 'INV-003', exact: true }).click()
    await row(page, 7).click({ modifiers: ['Shift'] })
    await expectSelected(page, 2, [2, 4, 5, 6, 7])
    await expect(row(page, 7)).toBeFocused()
    await expect(status(page)).toHaveText('3 more rows selected')
    expect(await page.evaluate(() => getSelection()?.toString())).toBe('')

    await row(page, 5).click({ modifiers: ['Shift'] })
    await expectSelected(page, 3, [2, 4])
    await expect(status(page)).toHaveText('3 rows cleared')

    await row(page, 9).click()
    await expectSelected(page, 4, [2, 4, 9])
    await expect(status(page)).toHaveText('')
    await expectNoAxeViolations(page)
  })

  test('Shift+Space selects a range, also when Shift goes up first @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'rows=off&range')
    await row(page, 8).focus()
    await page.keyboard.press('Space')
    await row(page, 6).focus()
    await page.keyboard.press('Shift+Space')
    await expectSelected(page, 2, [2, 8, 6, 7])
    await expect(row(page, 6)).toBeFocused()

    await row(page, 10).focus()
    await page.keyboard.down('Shift')
    await page.keyboard.down('Space')
    await page.keyboard.up('Shift')
    await page.keyboard.up('Space')
    await expectSelected(page, 3, [2, 8, 6, 7, 9, 10])
    await expect(status(page)).toHaveText('2 more rows selected')

    // A Shift pressed only after Space went down is not part of the press.
    await row(page, 12).focus()
    await page.keyboard.down('Space')
    await page.keyboard.down('Shift')
    await page.keyboard.up('Space')
    await page.keyboard.up('Shift')
    await expectSelected(page, 4, [2, 8, 6, 7, 9, 10, 12])
  })

  test('announces two ranges of the same size as two changes', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'rows=off&range')
    await status(page).evaluate((element) => {
      const texts: string[] = []
      Object.assign(window, { announced: texts })
      new MutationObserver(() => {
        if (element.textContent) texts.push(element.textContent)
      }).observe(element, {
        childList: true,
        characterData: true,
        subtree: true,
      })
    })
    await row(page, 3).click()
    await row(page, 5).click({ modifiers: ['Shift'] })
    await row(page, 7).click({ modifiers: ['Shift'] })
    await expectSelected(page, 3, [2, 3, 4, 5, 6, 7])
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { announced: string[] }).announced,
        ),
      )
      .toEqual(['2 more rows selected', '2 more rows selected'])
  })

  test('leaves a row the app filters out unselected, by pointer and keyboard', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'rows=off&range&locked')
    await row(page, 4).click()
    await row(page, 8).click({ modifiers: ['Shift'] })
    await expectSelected(page, 2, [2, 4, 5, 7, 8])
    await expect(row(page, 6)).not.toBeChecked()
    await expect(status(page)).toHaveText('3 more rows selected')

    await row(page, 4).focus()
    await page.keyboard.press('Shift+Space')
    await expectSelected(page, 3, [2])
    await page.keyboard.press('Space')
    await row(page, 7).focus()
    await page.keyboard.press('Shift+Space')
    await expectSelected(page, 5, [2, 4, 5, 7])
    await expect(row(page, 6)).not.toBeChecked()
  })

  test('Shift changes one row and adds no region without the prop', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'rows=off')
    await row(page, 4).click()
    await row(page, 7).click({ modifiers: ['Shift'] })
    await row(page, 9).focus()
    await page.keyboard.press('Shift+Space')
    await expectSelected(page, 3, [2, 4, 7, 9])
    await expect(status(page)).toHaveCount(0)
  })

  test('spans rows that are not mounted in a virtual table', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'rows=fixed&range')
    await row(page, 1).click()
    await page.getByRole('button', { name: 'Go to INV-300' }).click()
    await expect(row(page, 1)).toHaveCount(0)
    await row(page, 300).click({ modifiers: ['Shift'] })
    // INV-002 was already selected.
    await expect(status(page)).toHaveText('298 more rows selected')
    const text = await page.getByTestId('selected').innerText()
    expect(text.split(' ')).toHaveLength(301)
    await page.getByRole('button', { name: 'Go to INV-300' }).click()
    await expect(row(page, 299)).toBeChecked()
    await expect(row(page, 301)).not.toBeChecked()
  })
})
