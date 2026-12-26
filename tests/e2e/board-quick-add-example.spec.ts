import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The board/quick-add example: the app's quick-add form in the columnFooter
 * slot (docs/components/board-spec.md, "Column footer") and its own move
 * shortcut. Each flow runs from the keyboard and asserts real focus, the
 * accessibility tree, the announcement and the order of card IDs. A refused
 * add or move has to leave every card where it was.
 */

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'board/quick-add',
  )
  await expect(
    preview.getByRole('region', { name: 'Team board' }),
  ).toBeVisible()
  return preview
}

const moveTo = (scope: Locator, title: string) =>
  scope.getByRole('button', { name: `Move to… ${title}`, exact: true })

const field = (scope: Locator, column: string) =>
  scope.getByRole('textbox', { name: `New card in ${column}` })

const column = (scope: Locator, name: string) =>
  scope.getByRole('region', { name: 'Team board' }).getByRole('region', {
    name: new RegExp(`^${name} `),
  })

async function expectCards(
  scope: Locator,
  columnId: string,
  ids: readonly string[],
): Promise<void> {
  await expect
    .poll(() =>
      scope
        .locator(`[data-column-id="${columnId}"] [data-card-id]`)
        .evaluateAll((elements) =>
          elements.map((element) => element.getAttribute('data-card-id')),
        ),
    )
    .toEqual(ids)
}

const status = (scope: Locator) =>
  scope.locator('[data-ghost-board] > [data-part="status"]')

const full = 'In progress is full, with 2 cards. Move one out first.'

test('adds a card from the footer, keeps focus in the field and moves the card by keyboard', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  const todo = column(preview, 'To do')
  const input = field(preview, 'To do')

  await input.focus()
  await page.keyboard.type('Write tests')
  await page.keyboard.press('Enter')
  await expectCards(preview, 'todo', ['login', 'docs', 'new-1'])
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('')
  await expect(status(preview)).toHaveText(
    'Write tests added to To do, 3 of 3.',
  )
  await expect(
    todo.getByRole('heading', { name: 'To do 3 cards' }),
  ).toBeVisible()
  // The footer is not a list item: the list count is the card count.
  await expect(todo.getByRole('list')).toHaveCount(1)
  await expect(todo.getByRole('listitem')).toHaveCount(3)

  // The footer comes after the column's last card in the Tab order.
  await page.keyboard.press('Shift+Tab')
  await expect(moveTo(preview, 'Write tests')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(input).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    preview.getByRole('button', { name: 'Add to To do', exact: true }),
  ).toBeFocused()

  await expectNoAxeViolations(page)

  // The new card moves like any other and keeps its ID and focus.
  await moveTo(preview, 'Write tests').focus()
  await page.keyboard.press('Alt+Shift+ArrowUp')
  await expectCards(preview, 'todo', ['login', 'new-1', 'docs'])
  await expect(status(preview)).toHaveText(
    'Write tests moved to To do, 2 of 3.',
  )
  await expect(moveTo(preview, 'Write tests')).toBeFocused()

  await page.keyboard.press('Alt+Shift+ArrowRight')
  await expectCards(preview, 'todo', ['login', 'docs'])
  await expectCards(preview, 'doing', ['vue', 'new-1'])
  await expect(status(preview)).toHaveText(
    'Write tests moved to In progress, 2 of 2.',
  )
  // The board follows the card by ID into its new column.
  await expect(moveTo(preview, 'Write tests')).toBeFocused()

  // A second card from the same field gets its own ID.
  await input.focus()
  await page.keyboard.type('Release notes')
  await page.keyboard.press('Enter')
  await expectCards(preview, 'todo', ['login', 'docs', 'new-2'])
  await expect(input).toBeFocused()
})

test('a refused add or move changes no records and keeps focus', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)
  const doing = field(preview, 'In progress')

  // Fill In progress from its own footer.
  await doing.focus()
  await page.keyboard.type('Write tests')
  await page.keyboard.press('Enter')
  await expectCards(preview, 'doing', ['vue', 'new-1'])

  // Adding to a full column shows the reason and adds nothing.
  await page.keyboard.type('One more')
  await page.keyboard.press('Enter')
  await expectCards(preview, 'doing', ['vue', 'new-1'])
  await expect(doing).toBeFocused()
  await expect(doing).toHaveValue('One more')
  await expect(doing).toHaveAttribute('aria-invalid', 'true')
  await expect(doing).toHaveAccessibleDescription(full)
  await expect(status(preview)).toHaveText(full)
  await expectNoAxeViolations(page)

  // The shortcut is refused: the card keeps its place and its focus.
  await moveTo(preview, 'Update docs').focus()
  await page.keyboard.press('Alt+Shift+ArrowLeft')
  await expectCards(preview, 'todo', ['login', 'docs'])
  await page.keyboard.press('Alt+Shift+ArrowRight')
  await expectCards(preview, 'todo', ['login', 'docs'])
  await expectCards(preview, 'doing', ['vue', 'new-1'])
  await expect(moveTo(preview, 'Update docs')).toBeFocused()

  // Move to… is rejected with the same reason; the dialog stays open.
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Move Update docs' })
  await expect(dialog.getByRole('combobox', { name: 'Column' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.getByRole('option', { name: 'In progress' }).press('Enter')
  const confirm = dialog.locator('[data-board-part="move-confirm"]')
  await confirm.focus()
  await page.keyboard.press('Enter')
  await expect(dialog.locator('[data-board-part="move-error"]')).toHaveText(
    full,
  )
  await expect(confirm).toBeFocused()
  await expectCards(preview, 'todo', ['login', 'docs'])
  await expectNoAxeViolations(page)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(moveTo(preview, 'Update docs')).toBeFocused()
  await expectCards(preview, 'todo', ['login', 'docs'])
  await expectCards(preview, 'doing', ['vue', 'new-1'])

  // A reorder adds no card, so a full column still allows it.
  await moveTo(preview, 'Write tests').focus()
  await page.keyboard.press('Alt+Shift+ArrowUp')
  await expectCards(preview, 'doing', ['new-1', 'vue'])
  await expect(moveTo(preview, 'Write tests')).toBeFocused()
})

test('a card dropped over a footer goes to the end of that column', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await openExample(page, playgroundUrl)

  async function dragTo(cardId: string, columnId: string) {
    const card = preview.locator(`[data-card-id="${cardId}"]`)
    const footer = preview.locator(
      `[data-column-id="${columnId}"] [data-part="column-footer"]`,
    )
    const from = await card.boundingBox()
    const to = await footer.boundingBox()
    if (!from || !to) throw new Error('The card and the footer must render')
    // The card's padding: a press on its button does not drag.
    await page.mouse.move(from.x + 4, from.y + 4)
    await page.mouse.down()
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
      steps: 8,
    })
    await expect(
      preview.locator(`[data-column-id="${columnId}"]`),
    ).toHaveAttribute('data-drop-end', '')
    await page.mouse.up()
  }

  // An empty column, then one with cards.
  await dragTo('login', 'done')
  await expectCards(preview, 'done', ['login'])
  await dragTo('vue', 'done')
  await expectCards(preview, 'done', ['login', 'vue'])
  await expectCards(preview, 'doing', [])

  // A press in the footer never starts a drag.
  const box = await field(preview, 'To do').boundingBox()
  if (!box) throw new Error('The field must render')
  await page.mouse.move(box.x + 4, box.y + 4)
  await page.mouse.down()
  await page.mouse.move(box.x + 200, box.y - 100, { steps: 8 })
  await expect(preview.locator('[data-ghost-board]')).not.toHaveAttribute(
    'data-dragging',
    '',
  )
  await page.mouse.up()
  await expectCards(preview, 'todo', ['docs'])
})

test('cards and the form stay inside their column in large text', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'board/quick-add',
  )
  // By default a text field is as wide as 20 characters of its font.
  await preview.locator('[data-ghost-board]').evaluate((element) => {
    element.style.fontSize = '1.5rem'
  })
  const overflow = await preview
    .locator('[data-part="column"]')
    .evaluateAll((columns) =>
      columns.map((column) => column.scrollWidth - column.clientWidth),
    )
  expect(overflow).toEqual([0, 0, 0])
})
