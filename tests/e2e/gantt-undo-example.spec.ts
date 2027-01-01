import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support/examples'
import { ganttBar } from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The gantt/undo example: the page keeps the changes it accepted. The keys and
 * the buttons walk the same history, focus stays where it was, and a task that
 * a teammate changed is never overwritten.
 */

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(page, playgroundUrl, 'gantt/undo')
  await expect(
    preview.getByRole('treegrid', { name: 'Release plan with undo' }),
  ).toBeVisible()
  return preview
}

const row = (scope: Locator, title: string) =>
  scope.getByRole('row', { name: new RegExp(`^${title}`) })

/** Drags a bar by whole days, measured from the bar's own width. */
async function dragBar(
  page: Page,
  scope: Locator,
  title: string,
  spanDays: number,
  days: number,
): Promise<void> {
  const bar = ganttBar(scope.getByRole('treegrid'), title)
  await bar.scrollIntoViewIfNeeded()
  const box = await bar.boundingBox()
  if (!box) throw new Error(`${title} has no bar`)
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + (box.width / spanDays) * days, y, { steps: 6 })
  await page.mouse.up()
}

test('undo and redo walk the accepted changes with keys and buttons', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  const status = preview.locator('[data-part="status"]')
  await dragBar(page, preview, 'Design', 3, 1)
  await expect(row(preview, 'Design')).toContainText('June 2 to June 4')
  // The page derives the parent from its children.
  await expect(row(preview, 'Release')).toContainText('June 2 to June 9')
  await dragBar(page, preview, 'Build', 5, 2)
  await expect(row(preview, 'Build')).toContainText('June 6 to June 10')
  await expect(row(preview, 'Release')).toContainText('June 2 to June 10')

  // The drag left focus on Build's row, inside the page's key listener.
  await page.keyboard.press('Control+z')
  await expect(row(preview, 'Build')).toContainText('June 4 to June 8')
  await expect(row(preview, 'Release')).toContainText('June 2 to June 9')
  await expect(status).toHaveText('Undid the change to Build.')
  await expect(row(preview, 'Build')).toBeFocused()

  await page.keyboard.press('Control+Shift+z')
  await expect(row(preview, 'Build')).toContainText('June 6 to June 10')
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Control+y')
  await expect(row(preview, 'Build')).toContainText('June 6 to June 10')

  await preview.getByRole('button', { name: 'Undo Build' }).press('Enter')
  await preview.getByRole('button', { name: 'Undo Design' }).press('Enter')
  await expect(row(preview, 'Design')).toContainText('June 1 to June 3')
  // Nothing is left to undo, and the button still has focus.
  const undo = preview.getByRole('button', { name: 'Undo', exact: true })
  await expect(undo).toHaveAttribute('aria-disabled', 'true')
  await expect(undo).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(row(preview, 'Design')).toContainText('June 1 to June 3')

  // A new change clears what could be redone.
  await expect(
    preview.getByRole('button', { name: 'Redo Design' }),
  ).toBeVisible()
  await dragBar(page, preview, 'Design', 3, 2)
  await expect(
    preview.getByRole('button', { name: 'Redo', exact: true }),
  ).toHaveAttribute('aria-disabled', 'true')
})

test('undo never overwrites a change from a teammate', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  await dragBar(page, preview, 'Design', 3, 1)
  await dragBar(page, preview, 'Build', 5, 1)
  await expect(row(preview, 'Build')).toContainText('June 5 to June 9')
  await preview.getByRole('button', { name: 'Teammate moves Build' }).click()
  await expect(row(preview, 'Build')).toContainText('June 10 to June 14')

  await preview.getByRole('button', { name: 'Undo Build' }).click()
  await expect(preview.locator('.undo__status')).toHaveText(
    "Build has changed since, so it can't be undone.",
  )
  await expect(row(preview, 'Build')).toContainText('June 10 to June 14')

  // The refused step is gone, and the earlier one still works.
  await preview.getByRole('button', { name: 'Undo Design' }).click()
  await expect(row(preview, 'Design')).toContainText('June 1 to June 3')
  await expect(row(preview, 'Release')).toContainText('June 1 to June 14')
})

test('the undo keys in the date editor belong to its fields', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  await dragBar(page, preview, 'Design', 3, 1)
  await expect(row(preview, 'Design')).toContainText('June 2 to June 4')
  await page.keyboard.press('Enter')
  const editor = page.getByRole('dialog', { name: 'Edit dates: Design' })
  await expect(editor.getByRole('textbox', { name: 'Start' })).toBeFocused()
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Escape')
  await expect(editor).toBeHidden()
  await expect(row(preview, 'Design')).toBeFocused()
  await expect(row(preview, 'Design')).toContainText('June 2 to June 4')
})
