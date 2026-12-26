import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The board/columns example: collapsed columns bound with v-model, and an
 * app-owned column order changed by buttons in the columnFooter slot
 * (docs/components/board-spec.md, "0.9.0 additions"). Each flow asserts real
 * focus, the announcement and the rendered order of column IDs.
 */

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'board/columns',
  )
  await expect(
    preview.getByRole('region', { name: 'Team board' }),
  ).toBeVisible()
  return preview
}

const button = (scope: Locator, name: string) =>
  scope.getByRole('button', { name, exact: true })

const status = (scope: Locator) =>
  scope.locator('[data-ghost-board] > [data-part="status"]')

const order = (scope: Locator) =>
  scope
    .locator('[data-part="column"]')
    .evaluateAll((columns) =>
      columns.map((element) => element.getAttribute('data-column-id')),
    )

test('footer buttons reorder the columns from the keyboard and keep focus at the edge @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  expect(await order(preview)).toEqual(['triage', 'todo', 'doing', 'done'])

  const earlier = button(preview, 'Move In progress earlier')
  await earlier.focus()
  await page.keyboard.press('Enter')
  await expect
    .poll(() => order(preview))
    .toEqual(['triage', 'doing', 'todo', 'done'])
  await expect(earlier).toBeFocused()
  await expect(status(preview)).toHaveText('In progress is now column 2 of 4.')

  await page.keyboard.press('Space')
  await expect
    .poll(() => order(preview))
    .toEqual(['doing', 'triage', 'todo', 'done'])
  // The button of the first column is only aria-disabled, so focus stays.
  await expect(earlier).toBeFocused()
  await expect(earlier).toHaveAttribute('aria-disabled', 'true')
  await expect(status(preview)).toHaveText('In progress is now column 1 of 4.')
  await page.keyboard.press('Enter')
  expect(await order(preview)).toEqual(['doing', 'triage', 'todo', 'done'])

  // A collapsed column has no footer.
  await button(preview, 'Cards in Triage').click()
  await button(preview, 'Move Triage later').click()
  await expect
    .poll(() => order(preview))
    .toEqual(['doing', 'todo', 'triage', 'done'])

  await button(preview, 'Reset columns').click()
  await expect
    .poll(() => order(preview))
    .toEqual(['triage', 'todo', 'doing', 'done'])
  await expect(button(preview, 'Cards in Done')).toHaveAttribute(
    'aria-expanded',
    'true',
  )
})

test('a collapsed column is as wide as its heading, takes a card and expands from its toggle or a link', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  const done = button(preview, 'Cards in Done')
  await expect(done).toHaveAttribute('aria-expanded', 'false')
  await expectNoAxeViolations(page)
  const width = (id: string) =>
    preview
      .locator(`[data-column-id="${id}"]`)
      .evaluate((element) => element.getBoundingClientRect().width)
  expect(await width('done')).toBeLessThan((await width('todo')) / 2)

  // Move to… lists the collapsed column; focus ends on its toggle.
  await button(preview, 'Move to… Fix login').focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox', { name: 'Column' }).click()
  await page.getByRole('option', { name: 'Done', exact: true }).click()
  await dialog.locator('[data-board-part="move-confirm"]').click()
  await expect(dialog).toBeHidden()
  await expect(done).toBeFocused()
  await expect(done).toHaveAttribute('aria-expanded', 'false')
  await expect(status(preview)).toHaveText('Fix login moved to Done, 2 of 2.')

  await page.keyboard.press('Enter')
  await expect(done).toHaveAttribute('aria-expanded', 'true')
  await expect(done).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button(preview, 'Move to… Add CSV export')).toBeFocused()
  await expectNoAxeViolations(page)
  await done.click()
  await expect(done).toHaveAttribute('aria-expanded', 'false')

  // The app expands the column first, because focusCard never does.
  await button(preview, 'Go to Add CSV export').click()
  await expect(done).toHaveAttribute('aria-expanded', 'true')
  await expect(button(preview, 'Move to… Add CSV export')).toBeFocused()
})
