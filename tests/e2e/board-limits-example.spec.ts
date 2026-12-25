import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The board/limits example: one limit that the page applies to Move to…, a
 * drag, its own shortcut and its menu for selected cards. Each path is run
 * against a full column, and has to leave every card where it was.
 */

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'board/limits',
  )
  await expect(
    preview.getByRole('region', { name: 'Team board' }),
  ).toBeVisible()
  return preview
}

const moveTo = (scope: Locator, title: string) =>
  scope.getByRole('button', { name: `Move to… ${title}`, exact: true })

const cards = (scope: Locator, columnId: string) =>
  scope.locator(`[data-column-id="${columnId}"] [data-card-id]`)

async function expectCards(
  scope: Locator,
  columnId: string,
  ids: readonly string[],
): Promise<void> {
  await expect
    .poll(() =>
      cards(scope, columnId).evaluateAll((elements) =>
        elements.map((element) => element.getAttribute('data-card-id')),
      ),
    )
    .toEqual(ids)
}

const status = (scope: Locator) =>
  scope.locator('[data-ghost-board] > [data-part="status"]')

const full = 'In progress is full, with 2 cards. Move one out first.'

test('the shortcut moves the focused card and stops at a full column', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  await moveTo(preview, 'Fix login').focus()

  await page.keyboard.press('Alt+Shift+ArrowUp')
  await expectCards(preview, 'todo', ['login', 'docs', 'auth'])

  await page.keyboard.press('Alt+Shift+ArrowDown')
  await expectCards(preview, 'todo', ['docs', 'login', 'auth'])
  await expect(status(preview)).toHaveText('Fix login moved to To do, 2 of 3.')
  await page.keyboard.press('Alt+Shift+ArrowDown')
  await expectCards(preview, 'todo', ['docs', 'auth', 'login'])
  await page.keyboard.press('Alt+Shift+ArrowUp')
  await expectCards(preview, 'todo', ['docs', 'login', 'auth'])

  await page.keyboard.press('Alt+Shift+ArrowRight')
  await expectCards(preview, 'doing', ['vue', 'login'])
  await expect(status(preview)).toHaveText(
    'Fix login moved to In progress, 2 of 2.',
  )
  // The board follows the card by ID into its new column.
  await expect(moveTo(preview, 'Fix login')).toBeFocused()
  await expect(
    preview.getByRole('heading', { name: 'In progress 2 of 2 cards Full' }),
  ).toBeVisible()

  await moveTo(preview, 'Update docs').focus()
  await page.keyboard.press('Alt+Shift+ArrowRight')
  await expectCards(preview, 'todo', ['docs', 'auth'])
  await expect(status(preview)).toHaveText(full)
  await expect(preview.locator('.limits__refusal')).toHaveText(full)
  await expect(moveTo(preview, 'Update docs')).toBeFocused()

  // A reorder adds nothing, so a full column still allows it.
  await moveTo(preview, 'Fix login').focus()
  await page.keyboard.press('Alt+Shift+ArrowUp')
  await expectCards(preview, 'doing', ['login', 'vue'])
})

test('the shortcut follows the column order in right-to-left', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
  })
  await moveTo(preview, 'Fix login').focus()
  await page.keyboard.press('Alt+Shift+ArrowRight')
  await expectCards(preview, 'todo', ['login', 'docs', 'auth'])
  await page.keyboard.press('Alt+Shift+ArrowLeft')
  await expectCards(preview, 'doing', ['vue', 'login'])
})

test('Move to… and a drag warn about a full column and are rejected', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  await moveTo(preview, 'Fix login').focus()
  await page.keyboard.press('Alt+Shift+ArrowRight')
  await expectCards(preview, 'doing', ['vue', 'login'])

  await moveTo(preview, 'Update docs').focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Move Update docs' })
  await dialog.getByRole('combobox', { name: 'Column' }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('option', { name: 'In progress' }).press('Enter')
  await expect(dialog.locator('[data-board-part="move-notice"]')).toHaveText(
    full,
  )
  await dialog.locator('[data-board-part="move-confirm"]').press('Enter')
  await expect(dialog.locator('[data-board-part="move-error"]')).toHaveText(
    full,
  )
  await page.keyboard.press('Escape')
  await expect(moveTo(preview, 'Update docs')).toBeFocused()

  const card = preview.locator('[data-card-id="docs"]')
  const target = preview.locator('[data-column-id="doing"]')
  const from = await card.boundingBox()
  const to = await target.boundingBox()
  if (!from || !to) throw new Error('The card and the column must be rendered')
  // The card's padding: a press on its label or button does not drag.
  await page.mouse.move(from.x + from.width - 6, from.y + 6)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + 60, { steps: 8 })
  await expect(target).toHaveAttribute('data-drop-notice', 'warning')
  await page.mouse.up()
  await expect(card).toHaveAttribute('data-move-error', '')
  await expect(card.locator('[data-part="move-status"]')).toHaveText(full)
  await expectCards(preview, 'todo', ['docs', 'auth'])
})

test('the menu moves all selected cards or none', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  await expect(
    preview.getByRole('button', { name: 'Move 0 selected' }),
  ).toBeDisabled()
  for (const title of ['Fix login', 'Refactor auth']) {
    await preview
      .getByRole('checkbox', { name: `Select ${title}` })
      .press('Space')
  }
  const menu = preview.getByRole('button', { name: 'Move 2 selected' })

  await menu.press('Enter')
  await page.getByRole('menuitem', { name: 'In progress' }).press('Enter')
  const reason = 'In progress has room for only 1 more. Select fewer cards.'
  await expect(preview.locator('.limits__refusal')).toHaveText(reason)
  await expectCards(preview, 'todo', ['login', 'docs', 'auth'])
  await expect(menu).toBeFocused()

  await menu.press('Enter')
  await page.getByRole('menuitem', { name: 'Done' }).press('Enter')
  await expectCards(preview, 'done', ['login', 'auth'])
  await expectCards(preview, 'todo', ['docs'])
  await expect(status(preview)).toHaveText('2 cards moved to Done.')
  await expect(preview.locator('.limits__refusal')).toHaveCount(0)
  await expect(menu).toBeFocused()
})
