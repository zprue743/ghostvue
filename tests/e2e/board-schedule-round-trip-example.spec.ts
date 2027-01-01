import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The board/schedule-round-trip example: a planner goes from a scheduled
 * task to its linked board card and back. The app owns the task-to-card
 * link, both filters and a one-visit reveal of a card the board filter
 * hides. Every flow runs from the keyboard and asserts the focused element,
 * the visible card order, the active filters and when the reveal ends.
 */

async function openExample(
  page: Page,
  playgroundUrl: string,
): Promise<Locator> {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'board/schedule-round-trip',
  )
  await expect(schedule(preview)).toBeVisible()
  return preview
}

const schedule = (scope: Locator) =>
  scope.getByRole('treegrid', { name: 'Sprint schedule' })
const board = (scope: Locator) =>
  scope.getByRole('region', { name: 'Team board' })
const scheduleFilter = (scope: Locator) =>
  scope.getByRole('group', { name: 'Schedule filter' })
const boardFilter = (scope: Locator) =>
  scope.getByRole('group', { name: 'Board filter' })
const button = (scope: Locator, name: string) =>
  scope.getByRole('button', { name, exact: true })
const card = (scope: Locator, id: string) =>
  board(scope).locator(`[data-part="card"][data-card-id="${id}"]`)
const notice = (scope: Locator) => scope.locator('[data-link-notice]')

/** Card IDs in one column, in rendered order. */
async function cardIds(scope: Locator, column: string): Promise<string[]> {
  return board(scope)
    .locator(
      `[data-part="column"][data-column-id="${column}"] [data-part="card"]`,
    )
    .evaluateAll((cards) =>
      cards.map((el) => (el as HTMLElement).dataset['cardId'] ?? ''),
    )
}

async function boardColumns(scope: Locator): Promise<Record<string, string[]>> {
  return {
    todo: await cardIds(scope, 'todo'),
    doing: await cardIds(scope, 'doing'),
    done: await cardIds(scope, 'done'),
  }
}

/** Visible rows of the schedule, in order, by their title cells. */
async function scheduleTitles(scope: Locator): Promise<string[]> {
  const titles = await schedule(scope)
    .locator('[data-part="row"] [data-part="title"]')
    .allTextContents()
  return titles.map((title) => title.trim())
}

/** Focuses a row by title from the keyboard, selects it with Space, then Tabs to Show on board. */
async function selectAndShow(
  page: Page,
  scope: Locator,
  title: string,
): Promise<void> {
  const rows = schedule(scope).locator('[data-part="row"]')
  await rows.first().focus()
  const target = rows.filter({
    has: page.locator('[data-part="title"]', { hasText: title }),
  })
  for (let i = 0; i < 6; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press('ArrowDown')
  }
  await expect(target).toBeFocused()
  if ((await target.getAttribute('aria-selected')) !== 'true') {
    await page.keyboard.press('Space')
  }
  await expect(target).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Tab')
  await expect(
    scope.getByRole('separator', { name: 'Table width' }),
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button(scope, 'Show on board')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(board(scope)).toBeVisible()
}

/** Moves a segmented filter to the named option with arrow keys. */
async function chooseFilter(
  page: Page,
  group: Locator,
  option: string,
): Promise<void> {
  await group.getByRole('button', { pressed: true }).focus()
  const target = group.getByRole('button', { name: option, exact: true })
  for (let i = 0; i < 3; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press('ArrowRight')
  }
  await expect(target).toBeFocused()
  await page.keyboard.press('Space')
  await expect(target).toHaveAttribute('aria-pressed', 'true')
}

const mineColumns = {
  todo: ['card-207', 'card-209'],
  doing: ['card-208'],
  done: ['card-201'],
}

test.describe('Schedule to board round trip example @component:GhostBoard @component:GhostGantt', () => {
  test('reveals the linked card outside the filter and returns to the same task after a reorder', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(page, playgroundUrl)
    await expect(
      scheduleFilter(preview).getByRole('button', { name: 'This sprint' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(await scheduleTitles(preview)).toEqual([
      'Design review',
      'Fix login',
      'Add CSV export',
      'Update docs',
    ])
    await expect(button(preview, 'Show on board')).toBeDisabled()

    await selectAndShow(page, preview, 'Fix login')

    // Assigned to me hides Maya's card; Sam's own Fix login card is unrelated.
    await expect(
      boardFilter(preview).getByRole('button', { name: 'Assigned to me' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(await boardColumns(preview)).toEqual(mineColumns)
    await expect(card(preview, 'card-214')).toHaveCount(0)
    await expect(notice(preview)).toContainText(
      'Fix login is assigned to Maya, so the Assigned to me filter hides it.',
    )
    const reveal = button(preview, 'Show card anyway')
    await expect(reveal).toBeFocused()
    await expect(reveal).toHaveAccessibleDescription(
      'Fix login is assigned to Maya, so the Assigned to me filter hides it.',
    )
    await expect(preview.locator('[data-selected-count]')).toHaveText(
      '1 selected',
    )
    await expectNoAxeViolations(page)

    // Reveal: Maya's card in its real column and order, focused, details closed.
    await page.keyboard.press('Enter')
    expect(await boardColumns(preview)).toEqual({
      ...mineColumns,
      todo: ['card-207', 'card-214', 'card-209'],
    })
    const revealed = card(preview, 'card-214')
    await expect(revealed).toContainText('Shown outside filter')
    await expect(card(preview, 'card-201')).not.toContainText(
      'Shown outside filter',
    )
    const moveRevealed = revealed.getByRole('button', {
      name: 'Move to… Fix login',
    })
    await expect(moveRevealed).toBeFocused()
    await expect(moveRevealed).toBeInViewport()
    const details = revealed.getByRole('button', { name: /^Details/ })
    await expect(details).toHaveAttribute('aria-expanded', 'false')
    await expect(
      revealed.getByText('Sessions expire early on Safari.'),
    ).toBeHidden()
    await expect(
      boardFilter(preview).getByRole('button', { name: 'Assigned to me' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(card(preview, 'card-209').getByRole('checkbox')).toBeChecked()
    await expect(preview.locator('[data-selected-count]')).toHaveText(
      '1 selected',
    )
    await expectNoAxeViolations(page)

    // Opening and closing details keeps the reveal.
    await page.keyboard.press('Shift+Tab')
    await expect(details).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(details).toHaveAttribute('aria-expanded', 'true')
    await expect(
      revealed.getByText('Sessions expire early on Safari.'),
    ).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(details).toHaveAttribute('aria-expanded', 'false')
    expect(await cardIds(preview, 'todo')).toEqual([
      'card-207',
      'card-214',
      'card-209',
    ])

    // End reveal hides the card again and returns focus to the filter.
    await button(preview, 'End reveal').focus()
    await page.keyboard.press('Enter')
    expect(await boardColumns(preview)).toEqual(mineColumns)
    await expect(
      boardFilter(preview).getByRole('button', { name: 'Assigned to me' }),
    ).toBeFocused()
    await expect(button(preview, 'Show card anyway')).toBeVisible()

    // Another filter also ends a reveal.
    await button(preview, 'Show card anyway').focus()
    await page.keyboard.press('Enter')
    await expect(card(preview, 'card-214')).toContainText(
      'Shown outside filter',
    )
    await chooseFilter(page, boardFilter(preview), 'All cards')
    await expect(card(preview, 'card-214')).not.toContainText(
      'Shown outside filter',
    )
    await chooseFilter(page, boardFilter(preview), 'Assigned to me')
    expect(await boardColumns(preview)).toEqual(mineColumns)

    // Reveal once more, then leave the board after the schedule changes.
    await button(preview, 'Show card anyway').focus()
    await page.keyboard.press('Enter')
    await expect(card(preview, 'card-214')).toBeVisible()
    await button(preview, 'Teammate reorders the schedule').focus()
    await page.keyboard.press('Enter')
    await button(preview, 'Back to schedule').focus()
    await page.keyboard.press('Enter')

    await expect(board(preview)).toHaveCount(0)
    await expect(
      scheduleFilter(preview).getByRole('button', { name: 'This sprint' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(await scheduleTitles(preview)).toEqual([
      'Design review',
      'Add CSV export',
      'Update docs',
      'Fix login',
    ])
    const focusedRow = schedule(preview).locator('[data-part="row"]:focus')
    await expect(focusedRow).toHaveAttribute('aria-posinset', '4')
    await expect(focusedRow.locator('[data-part="title"]')).toHaveText(
      'Fix login',
    )

    // A new visit starts without the expired reveal.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(button(preview, 'Show on board')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(card(preview, 'card-214')).toHaveCount(0)
    await expect(button(preview, 'Show card anyway')).toBeFocused()
  })

  test('resolves the link by card ID after the card is renamed', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(page, playgroundUrl)
    const rename = button(preview, "Teammate renames Maya's Fix login card")
    await rename.focus()
    await page.keyboard.press('Enter')
    await expect(rename).toBeDisabled()

    await selectAndShow(page, preview, 'Fix login')
    await expect(notice(preview)).toContainText(
      'Fix login on Safari is assigned to Maya',
    )
    await page.keyboard.press('Enter')
    const revealed = card(preview, 'card-214')
    await expect(revealed).toContainText('Fix login on Safari')
    await expect(
      revealed.getByRole('button', { name: 'Move to… Fix login on Safari' }),
    ).toBeFocused()
    // Sam's card with the old title is untouched and not marked.
    await expect(card(preview, 'card-201')).toContainText('Fix login')
    await expect(card(preview, 'card-201')).not.toContainText(
      'Shown outside filter',
    )
  })

  test('focuses a linked card the filter already shows', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(page, playgroundUrl)
    await selectAndShow(page, preview, 'Add CSV export')
    await expect(notice(preview)).toHaveCount(0)
    await expect(
      card(preview, 'card-208').getByRole('button', {
        name: 'Move to… Add CSV export',
      }),
    ).toBeFocused()
  })
})
