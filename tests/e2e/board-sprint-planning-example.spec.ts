import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The board/sprint-planning example: a planner assigns backlog issues to
 * Sprint 12 and returns them with Move to… (docs/components/board-spec.md,
 * "Suggested placement and move notice"). Every flow runs from the keyboard
 * and asserts real focus, the suggested and final positions, the notices a
 * screen reader hears, and the app's own records in the workload table.
 */

interface Example {
  readonly region: Locator
  readonly preview: Locator
  readonly workload: Locator
}

async function openExample(
  page: Page,
  playgroundUrl: string,
): Promise<Example> {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'board/sprint-planning',
  )
  const region = preview.getByRole('region', { name: 'Sprint planning board' })
  await expect(region).toBeVisible()
  const workload = preview.getByRole('table', {
    name: 'Sprint 12 workload, ends June 19',
  })
  await expect(workload).toBeVisible()
  return { region, preview, workload }
}

const moveTo = (scope: Locator, title: string) =>
  scope.getByRole('button', { name: `Move to… ${title}`, exact: true })

function column(scope: Locator, title: string): Locator {
  return scope.getByRole('region', {
    name: new RegExp(`^${title} \\d+ cards?$`),
  })
}

async function cardIds(scope: Locator, title: string): Promise<string[]> {
  return column(scope, title)
    .locator('[data-part="card"]')
    .evaluateAll((cards) =>
      cards.map((card) => (card as HTMLElement).dataset['cardId'] ?? ''),
    )
}

/** Owner, issues and hours cells of one workload row. */
async function expectWorkload(
  workload: Locator,
  owner: 'maya' | 'sam' | 'unassigned',
  cells: readonly [string, string, string],
): Promise<void> {
  const row = workload.locator(`tbody tr[data-owner="${owner}"]`)
  const [name, issues, hours] = cells
  await expect(row.locator('th')).toHaveText(name)
  await expect(row.locator('td').nth(0)).toHaveText(issues)
  await expect(row.locator('td').nth(1)).toContainText(hours)
}

const dialog = (page: Page) => page.getByRole('dialog')
const columnField = (page: Page) =>
  dialog(page).getByRole('combobox', { name: 'Column' })
const positionField = (page: Page) =>
  dialog(page).getByRole('combobox', { name: 'Position' })
const moveButton = (page: Page) =>
  dialog(page).locator('[data-board-part="move-confirm"]')
const notice = (page: Page) =>
  dialog(page).locator('[data-board-part="move-notice"]')
const dialogStatus = (page: Page) =>
  dialog(page).locator('[data-part="status"]')
/** The root status element of the board that owns `region`. */
const boardStatus = (region: Locator) =>
  region.locator('xpath=../*[@data-part="status"]')

async function pickWithKeys(
  page: Page,
  field: Locator,
  label: string,
): Promise<void> {
  await field.focus()
  await page.keyboard.press('Enter')
  const list = page.getByRole('listbox')
  await expect(list).toBeVisible()
  const option = list.getByRole('option', { name: label, exact: true })
  // Walk with ArrowDown from the top until the wanted option has focus.
  await page.keyboard.press('Home')
  for (let i = 0; i < 8; i += 1) {
    if (await option.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press('ArrowDown')
  }
  await expect(option).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(list).toBeHidden()
  await expect(field).toBeFocused()
}

/** Opens the Position list from the keyboard, reads its options, and closes it. */
async function positionOptions(page: Page): Promise<string[]> {
  await positionField(page).focus()
  await page.keyboard.press('Enter')
  const list = page.getByRole('listbox')
  await expect(list).toBeVisible()
  const labels = await list.getByRole('option').allTextContents()
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  await expect(dialog(page)).toBeVisible()
  await expect(positionField(page)).toBeFocused()
  return labels.map((label) => label.trim())
}

/** Opens a card's More menu with Enter and activates one item with Enter. */
async function menuAction(
  page: Page,
  region: Locator,
  card: string,
  item: string,
): Promise<void> {
  await region
    .getByRole('button', { name: `More actions for ${card}`, exact: true })
    .focus()
  await page.keyboard.press('Enter')
  const action = page.getByRole('menuitem', { name: item, exact: true })
  await expect(action).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toBeVisible()
}

const capacityAndDates =
  'Maya would have 14 of 12 hours this sprint (2 hours over). Its Reporting beta milestone targets June 12, and Sprint 12 ends June 19. Review the dates.'

/** Assigns Add CSV export to the end of Sprint 12 from its Move to… button. */
async function assignCsv(page: Page, region: Locator): Promise<void> {
  await moveTo(region, 'Add CSV export').focus()
  await page.keyboard.press('Enter')
  await pickWithKeys(page, columnField(page), 'Sprint 12')
  await expect(positionField(page)).toHaveText('End of column')
  await moveButton(page).focus()
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toBeHidden()
  expect(await cardIds(region, 'Sprint 12')).toEqual(['auth', 'csv'])
  await expect(moveTo(region, 'Add CSV export')).toBeFocused()
}

test.describe('Sprint planning board example @component:GhostBoard', () => {
  test('assigns Add CSV export over capacity, cancels, confirms, and returns it before its former neighbor', async ({
    page,
    playgroundUrl,
  }) => {
    const { region, workload } = await openExample(page, playgroundUrl)
    expect(await cardIds(region, 'Backlog')).toEqual(['csv', 'login', 'docs'])
    expect(await cardIds(region, 'Sprint 12')).toEqual(['auth'])
    await expectWorkload(workload, 'maya', [
      'Maya',
      'Refactor auth',
      '10 of 12 h',
    ])
    await expectWorkload(workload, 'unassigned', [
      'Unassigned work',
      'None',
      '0 h',
    ])
    await expect(region.locator('[data-card-id="csv"]')).toContainText(
      'Reporting beta targets June 12.',
    )

    await moveTo(region, 'Add CSV export').focus()
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toHaveAccessibleName('Move Add CSV export')
    await expect(dialog(page)).toHaveAccessibleDescription(
      'Currently in Backlog, 1 of 3.',
    )
    await expect(columnField(page)).toBeFocused()

    // Sprint 12 defaults to the end; a named issue is offered too.
    await pickWithKeys(page, columnField(page), 'Sprint 12')
    await expect(positionField(page)).toHaveText('End of column')
    expect(await positionOptions(page)).toEqual([
      'Before Refactor auth',
      'End of column',
    ])

    // The overage and the date review are explained, readable and announced.
    await expect(notice(page)).toHaveText(capacityAndDates)
    await expect(notice(page)).toHaveAttribute('data-tone', 'warning')
    await expect(dialogStatus(page)).toHaveText(capacityAndDates)
    await expect(moveButton(page)).toBeEnabled()
    await expect(moveButton(page)).toHaveAccessibleDescription(
      new RegExp(capacityAndDates.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
    )
    expect(capacityAndDates).not.toMatch(/miss|late/i)
    await expectNoAxeViolations(page)

    // Cancel leaves membership, order and workload as they were.
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(moveTo(region, 'Add CSV export')).toBeFocused()
    expect(await cardIds(region, 'Backlog')).toEqual(['csv', 'login', 'docs'])
    expect(await cardIds(region, 'Sprint 12')).toEqual(['auth'])
    await expectWorkload(workload, 'maya', [
      'Maya',
      'Refactor auth',
      '10 of 12 h',
    ])

    // Confirm the same move: allowed without any override.
    await assignCsv(page, region)
    await expect(boardStatus(region)).toHaveText(
      'Add CSV export moved to Sprint 12, 2 of 2.',
    )
    expect(await cardIds(region, 'Backlog')).toEqual(['login', 'docs'])
    await expectWorkload(workload, 'maya', [
      'Maya',
      'Refactor auth, Add CSV export',
      '14 of 12 h',
    ])
    await expect(
      workload.locator('tbody tr[data-owner="maya"] td').nth(1),
    ).toContainText('2 h over')
    const csv = region.locator('[data-card-id="csv"]')
    await expect(csv.locator('[data-date-review]')).toHaveText(
      /Review dates\s*Reporting beta targets June 12; Sprint 12 ends June 19\./,
    )
    await expect(csv).not.toContainText(/miss|late/i)
    await expectNoAxeViolations(page)

    // Return to backlog from the card's menu suggests the former neighbor.
    await menuAction(page, region, 'Add CSV export', 'Return to backlog…')
    await expect(columnField(page)).toBeFocused()
    await expect(columnField(page)).toHaveText('Backlog')
    await expect(positionField(page)).toHaveText('Before Fix login')
    await expect(notice(page)).toHaveCount(0)
    // The planner can change the suggestion, then keeps it.
    await pickWithKeys(page, positionField(page), 'End of column')
    await expect(positionField(page)).toHaveText('End of column')
    await pickWithKeys(page, positionField(page), 'Before Fix login')
    await page.keyboard.press('Tab')
    await expect(moveButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toBeHidden()
    expect(await cardIds(region, 'Backlog')).toEqual(['csv', 'login', 'docs'])
    expect(await cardIds(region, 'Sprint 12')).toEqual(['auth'])
    await expect(moveTo(region, 'Add CSV export')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Add CSV export moved to Backlog, 1 of 3.',
    )
    await expectWorkload(workload, 'maya', [
      'Maya',
      'Refactor auth',
      '10 of 12 h',
    ])
    await expect(csv.locator('[data-date-review]')).toHaveCount(0)
  })

  test('an unassigned issue joins the Unassigned work row and leaves it on return', async ({
    page,
    playgroundUrl,
  }) => {
    const { region, workload } = await openExample(page, playgroundUrl)

    await moveTo(region, 'Update docs').focus()
    await page.keyboard.press('Space')
    await expect(columnField(page)).toBeFocused()
    await pickWithKeys(page, columnField(page), 'Sprint 12')
    await expect(positionField(page)).toHaveText('End of column')
    const info =
      'Update docs has no assignee, so it will be listed under Unassigned work.'
    await expect(notice(page)).toHaveText(info)
    await expect(notice(page)).toHaveAttribute('data-tone', 'info')
    await expect(dialogStatus(page)).toHaveText(info)
    // Placement before a named issue in the sprint.
    await pickWithKeys(page, positionField(page), 'Before Refactor auth')
    await page.keyboard.press('Tab')
    await expect(moveButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toBeHidden()
    expect(await cardIds(region, 'Sprint 12')).toEqual(['docs', 'auth'])
    await expect(moveTo(region, 'Update docs')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Update docs moved to Sprint 12, 1 of 2.',
    )
    await expectWorkload(workload, 'unassigned', [
      'Unassigned work',
      'Update docs',
      '2 h',
    ])
    await expectWorkload(workload, 'maya', [
      'Maya',
      'Refactor auth',
      '10 of 12 h',
    ])

    // It was last in Backlog, so the return suggests the end.
    await page.keyboard.press('Enter')
    await pickWithKeys(page, columnField(page), 'Backlog')
    await expect(positionField(page)).toHaveText('End of column')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(moveButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toBeHidden()
    expect(await cardIds(region, 'Backlog')).toEqual(['csv', 'login', 'docs'])
    await expect(moveTo(region, 'Update docs')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Update docs moved to Backlog, 3 of 3.',
    )
    await expectWorkload(workload, 'unassigned', [
      'Unassigned work',
      'None',
      '0 h',
    ])
  })

  test('a former neighbor that already left Backlog falls back to the end', async ({
    page,
    playgroundUrl,
  }) => {
    const { region, preview } = await openExample(page, playgroundUrl)
    await assignCsv(page, region)

    const teammate = preview.getByRole('button', {
      name: 'Teammate moves Fix login to Sprint 12',
    })
    await teammate.focus()
    await page.keyboard.press('Enter')
    expect(await cardIds(region, 'Sprint 12')).toEqual(['auth', 'csv', 'login'])
    await expect(boardStatus(region)).toHaveText(
      'A teammate moved Fix login to Sprint 12.',
    )
    await expect(teammate).toBeDisabled()

    await menuAction(page, region, 'Add CSV export', 'Return to backlog…')
    await expect(columnField(page)).toHaveText('Backlog')
    await expect(positionField(page)).toHaveText('End of column')
    await moveButton(page).focus()
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toBeHidden()
    expect(await cardIds(region, 'Backlog')).toEqual(['docs', 'csv'])
    await expect(moveTo(region, 'Add CSV export')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Add CSV export moved to Backlog, 2 of 2.',
    )

    // The teammate's move records history too: Fix login left before Update docs.
    await menuAction(page, region, 'Fix login', 'Return to backlog…')
    await expect(columnField(page)).toHaveText('Backlog')
    await expect(positionField(page)).toHaveText('Before Update docs')
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    expect(await cardIds(region, 'Sprint 12')).toEqual(['auth', 'login'])
  })

  test('a teammate move during a pending save keeps the neighbor recorded when the card left', async ({
    page,
    playgroundUrl,
  }) => {
    const { region, preview } = await openExample(page, playgroundUrl)
    await moveTo(region, 'Fix login').focus()
    await page.keyboard.press('Enter')
    await pickWithKeys(page, columnField(page), 'Sprint 12')
    await moveButton(page).focus()
    await page.keyboard.press('Enter')
    // The teammate's change lands before the 300 ms save settles.
    await preview
      .getByRole('button', {
        name: 'Teammate moves Fix login to Sprint 12',
        includeHidden: true,
      })
      .evaluate((button) => {
        ;(button as HTMLButtonElement).click()
      })
    await expect(dialog(page)).toBeHidden()
    expect(await cardIds(region, 'Backlog')).toEqual(['csv', 'docs'])
    expect(await cardIds(region, 'Sprint 12')).toEqual(['auth', 'login'])

    await menuAction(page, region, 'Fix login', 'Return to backlog…')
    await expect(positionField(page)).toHaveText('Before Update docs')
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
  })

  test('a chosen neighbor that leaves while the dialog is open keeps Backlog and asks for a new position', async ({
    page,
    playgroundUrl,
  }) => {
    const { region, preview } = await openExample(page, playgroundUrl)
    await assignCsv(page, region)

    await menuAction(page, region, 'Add CSV export', 'Return to backlog…')
    await expect(positionField(page)).toHaveText('Before Fix login')
    await moveButton(page).focus()
    // A teammate's change arrives while the modal dialog is open.
    await preview
      .getByRole('button', {
        name: 'Teammate moves Fix login to Sprint 12',
        includeHidden: true,
      })
      .evaluate((button) => {
        ;(button as HTMLButtonElement).click()
      })
    const error = dialog(page)
      .locator('[data-board-part="position-field"]')
      .getByRole('alert')
    await expect(error).toHaveText(
      'Fix login is no longer in Backlog. Choose a new position.',
    )
    await expect(columnField(page)).toHaveText('Backlog')
    await expect(positionField(page)).toHaveText('')
    await expect(moveButton(page)).toBeFocused()
    await expectNoAxeViolations(page)

    // Move with no position requests nothing and focuses Position.
    await page.keyboard.press('Enter')
    await expect(error).toHaveText('Choose a position.')
    await expect(positionField(page)).toBeFocused()
    expect(await cardIds(region, 'Sprint 12')).toEqual(['auth', 'csv', 'login'])

    await pickWithKeys(page, positionField(page), 'Before Update docs')
    await page.keyboard.press('Tab')
    await expect(moveButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toBeHidden()
    expect(await cardIds(region, 'Backlog')).toEqual(['csv', 'docs'])
    expect(await cardIds(region, 'Sprint 12')).toEqual(['auth', 'login'])
    await expect(moveTo(region, 'Add CSV export')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Add CSV export moved to Backlog, 1 of 2.',
    )
  })
})
