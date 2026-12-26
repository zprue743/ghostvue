import type { CDPSession, Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import {
  expect,
  gotoPlaygroundSection,
  playgroundTest as test,
} from '../support/playground'

/*
 * GhostBoard keyboard, pointer, touch, focus and announcement evidence
 * (docs/components/board-spec.md, "Test plan", browser tests). Every case
 * presses the documented keys and asserts real focus with `toBeFocused()`
 * and accessible state. The headless `board/move-to` example saves after
 * 400 ms; the playground reference holds every request until the test
 * accepts or rejects it, so outcomes can arrive after focus has left.
 */

type ExampleId = 'board/move-to' | 'board/triage'

async function openExample(
  page: Page,
  playgroundUrl: string,
  id: ExampleId,
): Promise<Locator> {
  const preview = await waitForExamplePreview(page, playgroundUrl, id)
  const region = preview.getByRole('region', { name: 'Triage board' })
  await expect(region).toBeVisible()
  return region
}

async function openReference(
  page: Page,
  playgroundUrl: string,
): Promise<Locator> {
  await gotoPlaygroundSection(page, playgroundUrl, 'Board')
  const section = page.locator('#board-reference')
  await section.scrollIntoViewIfNeeded()
  await expect(
    section.getByRole('region', { name: 'Reference board' }),
  ).toBeVisible()
  return section
}

const moveTo = (scope: Locator, title: string) =>
  scope.getByRole('button', { name: `Move to… ${title}`, exact: true })

function column(scope: Locator, title: string): Locator {
  return scope.getByRole('region', {
    name: new RegExp(`^${title} \\d+ cards?$`),
  })
}

async function cardTitles(scope: Locator, title: string): Promise<string[]> {
  return column(scope, title)
    .locator('[data-part="card"]')
    .evaluateAll((cards) =>
      cards.map((card) => (card as HTMLElement).dataset['cardId'] ?? ''),
    )
}

const dialog = (page: Page) => page.getByRole('dialog')
const columnField = (page: Page) =>
  dialog(page).getByRole('combobox', { name: 'Column' })
const positionField = (page: Page) =>
  dialog(page).getByRole('combobox', { name: 'Position' })
const moveButton = (page: Page) =>
  dialog(page).locator('[data-board-part="move-confirm"]')
const secondaryButton = (page: Page) =>
  dialog(page).locator('[data-board-part="move-cancel"]')
const dialogStatus = (page: Page) =>
  dialog(page).locator('[data-part="status"]')
const rootStatus = (scope: Locator) =>
  scope.locator('[data-ghost-board] > [data-part="status"]').first()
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
  for (let i = 0; i < 12; i += 1) {
    if (await option.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press('ArrowDown')
  }
  await expect(option).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(list).toBeHidden()
  await expect(field).toBeFocused()
}

async function pickWithPointer(
  page: Page,
  field: Locator,
  label: string,
  tap = false,
): Promise<void> {
  if (tap) await field.tap()
  else await field.click()
  const option = page
    .getByRole('listbox')
    .getByRole('option', { name: label, exact: true })
  if (tap) await option.tap()
  else await option.click()
  await expect(page.getByRole('listbox')).toBeHidden()
}

test.describe('GhostBoard @component:GhostBoard', () => {
  test('same-column reorder by keyboard: Tab, Enter, Space, select keys, Escape, and focus on the moved card', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openExample(page, playgroundUrl, 'board/move-to')

    // Tab order: the scroll region, then each card's Move to… button.
    await region.focus()
    await expect(region).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(moveTo(region, 'Crash on save')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(region).toBeFocused()

    // Escape in Choosing cancels without a request.
    await moveTo(region, 'Refactor auth').focus()
    await page.keyboard.press('Space')
    await expect(dialog(page)).toBeVisible()
    await expect(columnField(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(moveTo(region, 'Refactor auth')).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(dialog(page)).toHaveAccessibleName('Move Refactor auth')
    await expect(dialog(page)).toHaveAccessibleDescription(
      'Currently in To do, 3 of 3.',
    )
    await expect(columnField(page)).toBeFocused()
    await expect(columnField(page)).toHaveText('To do')
    await expect(positionField(page)).toHaveText(
      'End of column (current position)',
    )
    await page.keyboard.press('Tab')
    await expect(positionField(page)).toBeFocused()
    await expectNoAxeViolations(page)

    await pickWithKeys(page, positionField(page), 'Before Fix login')
    await page.keyboard.press('Tab')
    await expect(moveButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(moveButton(page)).toHaveText('Moving to To do…')
    await expect(moveButton(page)).toHaveAttribute('aria-busy', 'true')
    await expect(moveButton(page)).toBeFocused()
    await expect(secondaryButton(page)).toHaveText('Close')
    await expect(columnField(page)).toBeDisabled()
    await expectNoAxeViolations(page)

    await expect(dialog(page)).toBeHidden()
    expect(await cardTitles(region, 'To do')).toEqual(['auth', 'login', 'docs'])
    await expect(moveTo(region, 'Refactor auth')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Refactor auth moved to To do, 1 of 3.',
    )
    await expectNoAxeViolations(page)
  })

  test('cross-column move and empty target by pointer', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openExample(page, playgroundUrl, 'board/move-to')

    await moveTo(region, 'Fix login').click()
    await pickWithPointer(page, columnField(page), 'In progress')
    await expect(positionField(page)).toHaveText('End of column')
    await pickWithPointer(page, positionField(page), 'Before Upgrade Vue')
    await moveButton(page).click()
    await expect(dialog(page)).toBeHidden()
    expect(await cardTitles(region, 'In progress')).toEqual(['login', 'vue'])
    expect(await cardTitles(region, 'To do')).toEqual(['docs', 'auth'])
    await expect(moveTo(region, 'Fix login')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Fix login moved to In progress, 1 of 2.',
    )

    await moveTo(region, 'Upgrade Vue').click()
    await pickWithPointer(page, columnField(page), 'Done')
    await positionField(page).click()
    await expect(page.getByRole('option')).toHaveText(['End of column'])
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeVisible()
    await moveButton(page).click()
    await expect(dialog(page)).toBeHidden()
    expect(await cardTitles(region, 'Done')).toEqual(['vue'])
    await expect(moveTo(region, 'Upgrade Vue')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Upgrade Vue moved to Done, 1 of 1.',
    )
  })

  test('rejected save: reason shown and announced, dialog stays open, revise and cancel', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openExample(page, playgroundUrl, 'board/move-to')
    const reason = 'Crash on save needs a fix version before it can be done.'

    await moveTo(region, 'Crash on save').click()
    await pickWithPointer(page, columnField(page), 'Done')
    await moveButton(page).focus()
    await page.keyboard.press('Enter')
    const alert = dialog(page).locator('[data-board-part="move-error"]')
    await expect(alert).toHaveText(reason)
    await expect(dialogStatus(page)).toHaveText(reason)
    await expect(boardStatus(region)).toHaveText('')
    await expect(moveButton(page)).toBeFocused()
    await expect(moveButton(page)).toHaveAccessibleDescription(reason)
    await expect(columnField(page)).toHaveText('Done')
    await expect(positionField(page)).toHaveText('End of column')
    expect(await cardTitles(region, 'Triage')).toEqual(['crash', 'csv'])
    await expectNoAxeViolations(page)

    // Cancel path: nothing requested, focus back on the card.
    await secondaryButton(page).click()
    await expect(dialog(page)).toBeHidden()
    await expect(moveTo(region, 'Crash on save')).toBeFocused()

    // Revise path: a new request clears the alert.
    await page.keyboard.press('Enter')
    await pickWithPointer(page, columnField(page), 'Done')
    await moveButton(page).click()
    await expect(alert).toHaveText(reason)
    await pickWithPointer(page, columnField(page), 'In progress')
    await moveButton(page).click()
    await expect(alert).toBeHidden()
    await expect(dialog(page)).toBeHidden()
    expect(await cardTitles(region, 'In progress')).toEqual(['vue', 'crash'])
    await expect(moveTo(region, 'Crash on save')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Crash on save moved to In progress, 2 of 2.',
    )
  })

  test('missing anchor: Position is re-created empty, announced, and a new position is required', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })

    await moveTo(region, 'Add CSV export').click()
    await pickWithPointer(page, columnField(page), 'To do')
    await pickWithPointer(page, positionField(page), 'Before Update docs')
    await moveButton(page).focus()
    // A teammate's change arrives while the dialog is open.
    await section.locator('[data-board-action="docs"]').evaluate((button) => {
      ;(button as HTMLButtonElement).click()
    })
    const error = dialog(page)
      .locator('[data-board-part="position-field"]')
      .getByRole('alert')
    await expect(error).toHaveText(
      'Update docs is no longer in To do. Choose a new position.',
    )
    await expect(columnField(page)).toHaveText('To do')
    await expect(positionField(page)).toHaveText('')
    await expect(moveButton(page)).toBeFocused()
    await expectNoAxeViolations(page)

    await page.keyboard.press('Enter')
    await expect(error).toHaveText('Choose a position.')
    await expect(positionField(page)).toBeFocused()
    await expect(section.locator('[data-board-request]')).toHaveCount(0)
    await pickWithKeys(page, positionField(page), 'End of column')
    await moveButton(page).click()
    await expect(section.locator('[data-board-request-text]')).toHaveText(
      'csv: triage → todo, end',
    )
    await section.locator('[data-board-accept]').evaluate((button) => {
      ;(button as HTMLButtonElement).click()
    })
    await expect(dialog(page)).toBeHidden()
    expect(await cardTitles(region, 'To do')).toEqual(['login', 'auth', 'csv'])
    await expect(moveTo(region, 'Add CSV export')).toBeFocused()
    await expect(rootStatus(section)).toHaveText(
      'Add CSV export moved to To do, 3 of 3.',
    )
  })

  for (const animate of [false, true]) {
    test(`late outcomes after focus left keep focus by card ID${animate ? ' with moveTransition' : ''}`, async ({
      page,
      playgroundUrl,
    }) => {
      const section = await openReference(page, playgroundUrl)
      const region = section.getByRole('region', { name: 'Reference board' })
      if (animate) await section.locator('[data-board-animate]').check()

      await moveTo(region, 'Fix login').click()
      await pickWithPointer(page, columnField(page), 'Shipped')
      await moveButton(page).click()
      // Escape in Pending closes; the request stays outstanding.
      await expect(secondaryButton(page)).toHaveText('Close')
      await page.keyboard.press('Escape')
      await expect(dialog(page)).toBeHidden()
      const login = moveTo(region, 'Fix login')
      await expect(login).toBeFocused()
      await expect(login).toHaveAccessibleDescription('Moving to Shipped…')
      await expect(region.locator('[data-card-id="login"]')).toHaveAttribute(
        'data-pending',
        '',
      )

      // Reopening shows the pending dialog with Close focused.
      await page.keyboard.press('Enter')
      await expect(secondaryButton(page)).toBeFocused()
      await expectNoAxeViolations(page)
      await page.keyboard.press('Escape')
      await expect(login).toBeFocused()

      // Focus on another card: the late acceptance never moves it.
      await page.keyboard.press('Tab')
      await expect(moveTo(region, 'Update docs')).toBeFocused()
      await section.locator('[data-board-accept]').evaluate((button) => {
        ;(button as HTMLButtonElement).click()
      })
      await expect(rootStatus(section)).toHaveText(
        'Fix login moved to Shipped, 1 of 1.',
      )
      expect(await cardTitles(region, 'Shipped')).toEqual(['login'])
      await expect(moveTo(region, 'Update docs')).toBeFocused()

      // Focus on the moving card: it follows the card into its new column.
      await moveTo(region, 'Update docs').press('Enter')
      await pickWithPointer(page, columnField(page), 'Shipped')
      await moveButton(page).click()
      await page.keyboard.press('Escape')
      await expect(moveTo(region, 'Update docs')).toBeFocused()
      await section.locator('[data-board-accept]').evaluate((button) => {
        ;(button as HTMLButtonElement).click()
      })
      await expect(rootStatus(section)).toHaveText(
        'Update docs moved to Shipped, 2 of 2.',
      )
      await expect(moveTo(region, 'Update docs')).toBeFocused()
      await expect(region.locator('[data-card-id="docs"]')).toHaveCount(1)

      // External reorders keep focus on the same card, including slot links.
      await moveTo(region, 'Refactor auth').focus()
      await section.locator('[data-board-action="reverse"]').evaluate((b) => {
        ;(b as HTMLButtonElement).click()
      })
      await expect(moveTo(region, 'Refactor auth')).toBeFocused()
      const link = region.getByRole('link', { name: 'Open Fix login' })
      await link.focus()
      await section.locator('[data-board-action="reverse"]').evaluate((b) => {
        ;(b as HTMLButtonElement).click()
      })
      await expect(link).toBeFocused()
    })
  }

  test('a column heading control keeps focus when it reorders the columns @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    await section.locator('[data-board-heading-controls]').check()
    const order = () =>
      region
        .locator('[data-part="column"]')
        .evaluateAll((columns) =>
          columns.map(
            (element) => (element as HTMLElement).dataset['columnId'] ?? '',
          ),
        )
    expect(await order()).toEqual(['triage', 'todo', 'doing', 'done'])

    // A middle column.
    const doing = region.getByRole('button', { name: 'Move In progress left' })
    await doing.focus()
    await page.keyboard.press('Enter')
    await expect.poll(order).toEqual(['triage', 'doing', 'todo', 'done'])
    await expect(doing).toBeFocused()

    // The last column, moved again and again without leaving the button.
    const done = region.getByRole('button', { name: 'Move Shipped left' })
    await done.focus()
    await page.keyboard.press('Enter')
    await expect.poll(order).toEqual(['triage', 'doing', 'done', 'todo'])
    await expect(done).toBeFocused()
    await page.keyboard.press('Space')
    await expect.poll(order).toEqual(['triage', 'done', 'doing', 'todo'])
    await expect(done).toBeFocused()
  })

  test('late rejection stays on the card and reopens in the dialog', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    await moveTo(region, 'Fix login').click()
    await pickWithPointer(page, columnField(page), 'Shipped')
    await moveButton(page).click()
    await secondaryButton(page).click()
    await moveTo(region, 'Update docs').focus()
    await section.locator('[data-board-reject]').evaluate((button) => {
      ;(button as HTMLButtonElement).click()
    })
    await expect(rootStatus(section)).toHaveText('login could not be moved.')
    await expect(moveTo(region, 'Update docs')).toBeFocused()
    const card = region.locator('[data-card-id="login"]')
    await expect(card).toHaveAttribute('data-move-error', '')
    await expect(moveTo(region, 'Fix login')).toHaveAccessibleDescription(
      'login could not be moved.',
    )
    await expectNoAxeViolations(page)
    await moveTo(region, 'Fix login').click()
    await expect(
      dialog(page).locator('[data-board-part="move-error"]'),
    ).toHaveText('login could not be moved.')
  })

  test('recovery after removal: next card, previous card, column section and scroll region', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    const click = (action: string) =>
      section.locator(`[data-board-action="${action}"]`).evaluate((button) => {
        ;(button as HTMLButtonElement).click()
      })

    // Dialog open on the removed card: previous card, announced.
    await moveTo(region, 'Add CSV export').click()
    await click('remove-csv')
    await expect(dialog(page)).toBeHidden()
    await expect(moveTo(region, 'Crash on save')).toBeFocused()
    await expect(rootStatus(section)).toHaveText(
      'Add CSV export is no longer shown. Move canceled.',
    )

    // Focus on a removed card: the next card in its column.
    await moveTo(region, 'Fix login').focus()
    await click('remove-login')
    await expect(moveTo(region, 'Update docs')).toBeFocused()

    // Last card of a column: the column section.
    await click('reset')
    await moveTo(region, 'Upgrade Vue').focus()
    await click('remove-vue')
    await expect(column(region, 'In progress')).toBeFocused()

    // The card's column is gone too: the scroll region.
    await click('reset')
    await click('docs')
    await moveTo(region, 'Update docs').focus()
    await click('remove-done')
    await expect(region).toBeFocused()

    // Column gone while choosing in it: the Column field is cleared.
    await click('reset')
    await moveTo(region, 'Upgrade Vue').click()
    await pickWithPointer(page, columnField(page), 'Shipped')
    await columnField(page).focus()
    await click('remove-done')
    await expect(
      dialog(page)
        .locator('[data-board-part="column-field"]')
        .getByRole('alert'),
    ).toHaveText('Shipped is no longer shown. Choose a column.')
    await expect(columnField(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()

    // Read-only while choosing: the card element.
    await click('reset')
    await moveTo(region, 'Add CSV export').click()
    await click('lock-csv')
    await expect(dialog(page)).toBeHidden()
    await expect(region.locator('[data-card-id="csv"]')).toBeFocused()
    await expect(rootStatus(section)).toHaveText(
      'Add CSV export can no longer be moved.',
    )
  })

  test('a card locked while pending closes on rejection and cannot request again', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    await moveTo(region, 'Add CSV export').click()
    await pickWithPointer(page, columnField(page), 'Shipped')
    await moveButton(page).click()
    await expect(secondaryButton(page)).toHaveText('Close')
    await section.locator('[data-board-action="lock-csv"]').evaluate((b) => {
      ;(b as HTMLButtonElement).click()
    })
    await expect(dialog(page)).toBeVisible()
    await section.locator('[data-board-reject]').evaluate((b) => {
      ;(b as HTMLButtonElement).click()
    })
    await expect(dialog(page)).toBeHidden()
    const card = region.locator('[data-card-id="csv"]')
    await expect(card).toBeFocused()
    await expect(card).toHaveAttribute('data-move-error', '')
    await expect(moveTo(region, 'Add CSV export')).toHaveCount(0)
    await expect(rootStatus(section)).toHaveText(
      'csv could not be moved. Add CSV export can no longer be moved.',
    )
    await expect(section.locator('[data-board-request]')).toHaveCount(0)
  })

  test('announcements go through the dialog status while open and the root status otherwise', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    await section.locator('[data-board-action="announce"]').click()
    await expect(rootStatus(section)).toHaveText('Board synced.')
    await moveTo(region, 'Fix login').click()
    await pickWithPointer(page, columnField(page), 'Shipped')
    // The card moves by another cause while choosing.
    await section.locator('[data-board-action="reverse"]').evaluate((b) => {
      ;(b as HTMLButtonElement).click()
    })
    await expect(dialogStatus(page)).toHaveText(
      'Fix login is now in To do, 3 of 3.',
    )
    await expect(rootStatus(section)).toHaveText('Board synced.')
  })

  test('narrow viewport: the named region scrolls by keys and the page does not scroll sideways', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    const section = await openReference(page, playgroundUrl)
    await section.locator('[data-board-bound]').uncheck()
    const region = section.getByRole('region', { name: 'Reference board' })
    await expect(region.getByRole('button', { name: /^Move to…/ })).toHaveCount(
      0,
    )
    await region.focus()
    await expect(region).toBeFocused()
    const scroll = () =>
      region.evaluate((el) => ({ x: el.scrollLeft, y: el.scrollTop }))
    await page.keyboard.press('ArrowRight')
    await expect.poll(async () => (await scroll()).x).toBeGreaterThan(0)
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('End')
    await page.keyboard.press('Home')
    await page.keyboard.press('PageDown')
    await page.keyboard.press('PageUp')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowUp')
    await expect(region).toBeFocused()
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true)
    await expectNoAxeViolations(page, { include: '#board-reference' })
  })

  test('performance fixture: Position type-ahead on the 300-card column and a confirmed move', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    await section.locator('[data-board-performance]').check()
    const region = section.getByRole('region', { name: 'Performance board' })
    await expect(region.locator('[data-part="card"]')).toHaveCount(480)
    await moveTo(region, 'Ticket-150').click()
    await positionField(page).focus()
    await page.keyboard.press('Enter')
    const list = page.getByRole('listbox')
    await expect(list.getByRole('option')).toHaveCount(300)
    await page.keyboard.type('Ticket-42')
    await expect(
      list.getByRole('option', { name: 'Before Ticket-42', exact: true }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await moveButton(page).click()
    await expect(dialog(page)).toBeHidden()
    await expect(moveTo(region, 'Ticket-150')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Ticket-150 moved to Lane 1, 42 of 300.',
    )
  })
})

/*
 * Collapsed columns: each row of the spec's table "Cards that are supplied
 * but not rendered". The reference starts with Shipped (`done`) collapsed.
 * `dispatchEvent('click')` runs an app control without moving focus, as a
 * change from outside the page would.
 */
test.describe('GhostBoard collapsed columns @component:GhostBoard', () => {
  const appControl = (section: Locator, action: string) =>
    section.locator(`[data-board-action="${action}"]`).dispatchEvent('click')
  // By part: the page's default-open popover is a dialog too.
  const boardDialog = (page: Page) => page.locator('[data-board-part="dialog"]')
  const toggle = (region: Locator, title: string) =>
    region.getByRole('button', { name: `Cards in ${title}`, exact: true })

  async function openCollapsing(
    page: Page,
    playgroundUrl: string,
    mode: 'controlled' | 'uncontrolled',
  ) {
    const section = await openReference(page, playgroundUrl)
    await section.locator('[data-board-collapsing]').selectOption(mode)
    const region = section.getByRole('region', { name: 'Reference board' })
    await expect(toggle(region, 'Shipped')).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    return { section, region }
  }

  for (const mode of ['controlled', 'uncontrolled'] as const) {
    test(`${mode}: Enter and Space on the toggle hide and show the cards, and focus stays @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const { region } = await openCollapsing(page, playgroundUrl, mode)
      const todo = toggle(region, 'To do')
      await expect(todo).toHaveAttribute('aria-expanded', 'true')
      await todo.focus()
      await page.keyboard.press('Enter')
      await expect(todo).toHaveAttribute('aria-expanded', 'false')
      await expect(todo).toBeFocused()
      await expect(column(region, 'To do')).toHaveAttribute(
        'data-collapsed',
        '',
      )
      await expect(column(region, 'To do').getByRole('list')).toHaveCount(0)
      // The cards leave the Tab order: the next stop is the next column.
      await page.keyboard.press('Tab')
      await expect(toggle(region, 'In progress')).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(todo).toBeFocused()
      await expectNoAxeViolations(page, { include: '#board-reference' })

      await page.keyboard.press('Space')
      await expect(todo).toHaveAttribute('aria-expanded', 'true')
      await expect(todo).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(
        region.getByRole('link', { name: 'Open Fix login' }),
      ).toBeFocused()
      await expectNoAxeViolations(page, { include: '#board-reference' })
      // Nothing was announced: aria-expanded changed under focus.
      await expect(boardStatus(region)).toHaveText('')
    })

    test(`${mode}: an accepted move into a collapsed column focuses its toggle`, async ({
      page,
      playgroundUrl,
    }) => {
      const { section, region } = await openCollapsing(
        page,
        playgroundUrl,
        mode,
      )
      await moveTo(region, 'Upgrade Vue').focus()
      await page.keyboard.press('Enter')
      await pickWithKeys(page, columnField(page), 'Shipped')
      await moveButton(page).focus()
      await page.keyboard.press('Enter')
      await section.locator('[data-board-accept]').dispatchEvent('click')
      await expect(boardDialog(page)).toHaveCount(0)
      const shipped = toggle(region, 'Shipped')
      await expect(shipped).toBeFocused()
      await expect(shipped).toHaveAttribute('aria-expanded', 'false')
      await expect(boardStatus(region)).toHaveText(
        'Upgrade Vue moved to Shipped, 1 of 1.',
      )
      await expect(
        column(region, 'Shipped').getByRole('heading', {
          name: 'Shipped 1 card',
        }),
      ).toBeVisible()

      await page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
      await expect(moveTo(region, 'Upgrade Vue')).toBeFocused()
    })

    test(`${mode}: a focused card that enters a collapsed column hands focus to the toggle`, async ({
      page,
      playgroundUrl,
    }) => {
      const { section, region } = await openCollapsing(
        page,
        playgroundUrl,
        mode,
      )
      // A teammate's change.
      await moveTo(region, 'Update docs').focus()
      await appControl(section, 'docs')
      await expect(toggle(region, 'Shipped')).toBeFocused()
      await expect(boardStatus(region)).toHaveText('')

      // An optimistic change, dropped on the collapsed column by mouse.
      await section.locator('[data-board-optimistic]').check()
      const from = await moveTo(region, 'Refactor auth').boundingBox()
      const to = await column(region, 'Shipped').boundingBox()
      if (!from || !to) throw new Error('The board has no boxes.')
      await page.mouse.move(from.x - 4, from.y - 4)
      await page.mouse.down()
      await page.mouse.move(to.x + to.width / 2, to.y + 12, { steps: 6 })
      await expect(column(region, 'Shipped')).toHaveAttribute(
        'data-drop-end',
        '',
      )
      await page.mouse.up()
      await expect(section.locator('[data-board-request-text]')).toHaveText(
        'auth: todo → done, end',
      )
      await expect(toggle(region, 'Shipped')).toBeFocused()
      await section.locator('[data-board-accept]').dispatchEvent('click')
      await expect(boardStatus(region)).toHaveText(
        'Refactor auth moved to Shipped, 2 of 2.',
      )
      await expect(toggle(region, 'Shipped')).toBeFocused()
      await expect(toggle(region, 'Shipped')).toHaveAttribute(
        'aria-expanded',
        'false',
      )
    })

    test(`${mode}: a rejection after its column collapsed is announced and shown once expanded`, async ({
      page,
      playgroundUrl,
    }) => {
      const { section, region } = await openCollapsing(
        page,
        playgroundUrl,
        mode,
      )
      await moveTo(region, 'Upgrade Vue').focus()
      await page.keyboard.press('Enter')
      await pickWithKeys(page, columnField(page), 'To do')
      await moveButton(page).focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Escape')
      await expect(boardDialog(page)).toHaveCount(0)
      const doing = toggle(region, 'In progress')
      await doing.focus()
      await page.keyboard.press('Enter')
      await section.locator('[data-board-reject]').dispatchEvent('click')
      await expect(boardStatus(region)).toContainText('vue could not be moved.')
      await expect(doing).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(
        column(region, 'In progress').locator('[data-part="card"]'),
      ).toContainText('vue could not be moved.')
    })
  }

  test('an app that collapses the column with focus, or of the open dialog, leaves focus on the toggle', async ({
    page,
    playgroundUrl,
  }) => {
    const { section, region } = await openCollapsing(
      page,
      playgroundUrl,
      'controlled',
    )
    await moveTo(region, 'Update docs').focus()
    await appControl(section, 'collapse-todo')
    await expect(toggle(region, 'To do')).toBeFocused()

    await moveTo(region, 'Crash on save').focus()
    await page.keyboard.press('Enter')
    await appControl(section, 'collapse-triage')
    await expect(column(region, 'Triage')).toHaveAttribute('data-collapsed', '')
    await expect(boardDialog(page)).toBeVisible()
    await pickWithKeys(page, columnField(page), 'In progress')
    await page.keyboard.press('Escape')
    await expect(boardDialog(page)).toHaveCount(0)
    await expect(toggle(region, 'Triage')).toBeFocused()
  })

  test('collapsing the column of the dragged card cancels the drag silently', async ({
    page,
    playgroundUrl,
  }) => {
    const { section, region } = await openCollapsing(
      page,
      playgroundUrl,
      'controlled',
    )
    const from = await moveTo(region, 'Crash on save').boundingBox()
    const to = await column(region, 'In progress').boundingBox()
    if (!from || !to) throw new Error('The board has no boxes.')
    await page.mouse.move(from.x - 4, from.y - 4)
    await page.mouse.down()
    await page.mouse.move(to.x + 20, to.y + 20, { steps: 6 })
    await expect(column(region, 'In progress')).toHaveAttribute(
      'data-drop-target',
      '',
    )
    await appControl(section, 'collapse-triage')
    await expect(toggle(region, 'Triage')).toBeFocused()
    await expect(column(region, 'In progress')).not.toHaveAttribute(
      'data-drop-target',
      '',
    )
    await page.mouse.up()
    await expect(section.locator('[data-board-request]')).toHaveCount(0)
    await expect(boardStatus(region)).toHaveText('')
  })
})

test.describe('GhostBoard touch @component:GhostBoard', () => {
  test.use({ hasTouch: true, viewport: { width: 414, height: 860 } })

  test('same-column and cross-column moves by touch tap', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openExample(page, playgroundUrl, 'board/move-to')
    await moveTo(region, 'Refactor auth').tap()
    await expect(dialog(page)).toBeVisible()
    await pickWithPointer(page, positionField(page), 'Before Fix login', true)
    await moveButton(page).tap()
    await expect(dialog(page)).toBeHidden()
    expect(await cardTitles(region, 'To do')).toEqual(['auth', 'login', 'docs'])

    await moveTo(region, 'Fix login').tap()
    await pickWithPointer(page, columnField(page), 'Done', true)
    await moveButton(page).tap()
    await expect(dialog(page)).toBeHidden()
    expect(await cardTitles(region, 'Done')).toEqual(['login'])
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true)
  })
})

test.describe('GhostBoard themed triage @component:GhostBoard', () => {
  test('dialog recipes, Move to… from an app menu, and focus return', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openExample(page, playgroundUrl, 'board/triage')
    await region
      .getByRole('button', { name: 'More actions for Upgrade Vue' })
      .click()
    await page.getByRole('menuitem', { name: 'Return to Triage…' }).click()
    await expect(dialog(page)).toBeVisible()
    await expect(columnField(page)).toHaveText('Triage')
    await expect(positionField(page)).toHaveText('End of column')
    await expect(columnField(page)).toBeFocused()

    // The theme recipes style the built-in dialog and its buttons.
    const surface = await dialog(page).evaluate((el) => {
      const style = getComputedStyle(el)
      return { radius: style.borderRadius, bg: style.backgroundColor }
    })
    expect(surface.radius).not.toBe('0px')
    expect(surface.bg).not.toBe('rgba(0, 0, 0, 0)')
    const confirm = await moveButton(page).evaluate((el) => {
      const style = getComputedStyle(el)
      return { radius: style.borderRadius, minHeight: style.minHeight }
    })
    expect(confirm.radius).not.toBe('0px')
    expect(Number.parseFloat(confirm.minHeight)).toBeGreaterThanOrEqual(24)
    const action = await moveTo(region, 'Upgrade Vue').boundingBox()
    expect(action?.height ?? 0).toBeGreaterThanOrEqual(24)
    await expectNoAxeViolations(page)

    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(moveTo(region, 'Upgrade Vue')).toBeFocused()

    // A move notice is shown and announced before confirming.
    await moveTo(region, 'Fix login').click()
    await pickWithPointer(page, columnField(page), 'In progress')
    const notice = dialog(page).locator('[data-board-part="move-notice"]')
    await expect(notice).toHaveText('In progress already has 1 of 1 cards.')
    await expect(notice).toHaveAttribute('data-tone', 'warning')
    await expect(dialogStatus(page)).toHaveText(
      'In progress already has 1 of 1 cards.',
    )
    await expectNoAxeViolations(page)
  })

  test('motion: a reorder slides, a second update redirects it, focus and feedback follow the final order', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openExample(page, playgroundUrl, 'board/triage')
    const login = region.locator('[data-card-id="login"]')
    expect(await cardTitles(region, 'To do')).toEqual([
      'docs',
      'auth',
      'deps',
      'tests',
      'login',
    ])
    await moveTo(region, 'Fix login').click()
    await pickWithPointer(page, positionField(page), 'Before Refactor auth')
    // Wait for the slide inside the page, then apply a second app update
    // while it runs. A programmatic click does not move focus.
    const flight = page.evaluate(async () => {
      const find = () =>
        document.querySelector<HTMLElement>('[data-card-id="login"]')
      const deadline = performance.now() + 5000
      const button = () => find()?.querySelector('[data-part="move-button"]')
      // The dialog has closed and focus is back on the moved card's action,
      // while its slide is still running.
      while (
        !find()?.classList.contains('triage-move-move') ||
        document.activeElement !== button()
      ) {
        if (performance.now() > deadline) return null
        await new Promise((resolve) => requestAnimationFrame(resolve))
      }
      const before = find()?.getBoundingClientRect().top ?? 0
      const order = [
        ...document.querySelectorAll<HTMLElement>(
          '[data-column-id="todo"] [data-card-id]',
        ),
      ].map((card) => card.dataset['cardId'])
      document
        .querySelector<HTMLButtonElement>('.triage__toolbar button')
        ?.click()
      // Let Vue render the new order, then read where the slide restarts.
      await new Promise((resolve) => setTimeout(resolve, 0))
      return {
        before,
        after: find()?.getBoundingClientRect().top ?? 0,
        moving: find()?.classList.contains('triage-move-move') ?? false,
        order,
        focused: document.activeElement === button(),
      }
    })
    await moveButton(page).click()
    const midFlight = await flight
    expect(midFlight).not.toBeNull()
    expect(midFlight?.order).toEqual(['docs', 'login', 'auth', 'deps', 'tests'])
    expect(midFlight?.focused).toBe(true)
    expect(await cardTitles(region, 'To do')).toEqual([
      'docs',
      'auth',
      'deps',
      'login',
      'tests',
    ])
    // The redirected slide starts from where the card was on screen.
    expect(midFlight?.moving).toBe(true)
    expect(
      Math.abs((midFlight?.after ?? 0) - (midFlight?.before ?? 0)),
    ).toBeLessThan(40)
    await expect(login).not.toHaveClass(/triage-move-move/, { timeout: 3000 })
    await expect(moveTo(region, 'Fix login')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'A teammate moved Fix login to To do, 4 of 5.',
    )

    // Cross-column: rendered once, at the destination, without sliding.
    await moveTo(region, 'Fix login').click()
    await pickWithPointer(page, columnField(page), 'Done')
    await moveButton(page).click()
    await expect(dialog(page)).toBeHidden()
    await expect(region.locator('[data-card-id="login"]')).toHaveCount(1)
    expect(await cardTitles(region, 'Done')).toEqual(['login'])
    await expect(login).not.toHaveClass(/triage-move-move/)
  })

  test('reduced motion: same-column reorders appear immediately with the same focus and feedback', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const region = await openExample(page, playgroundUrl, 'board/triage')
    await moveTo(region, 'Fix login').click()
    await pickWithPointer(page, positionField(page), 'Before Update docs')
    await moveButton(page).click()
    await expect(dialog(page)).toBeHidden()
    const login = region.locator('[data-card-id="login"]')
    await expect(login).not.toHaveClass(/triage-move-move/)
    expect(
      await login.evaluate((card) => getComputedStyle(card).transform),
    ).toBe('none')
    await expect(moveTo(region, 'Fix login')).toBeFocused()
    await expect(boardStatus(region)).toHaveText(
      'Fix login moved to To do, 1 of 5.',
    )
  })
})

/*
 * Pointer and touch dragging (docs/components/board-spec.md, "Pointer drag
 * amendment", browser tests). The reference board and the examples turn
 * `pointerDrag` on and style the hooks with their own CSS. Every drag ends
 * in the same request as Move to…; the reference lists each request until
 * the test accepts or rejects it.
 */

const card = (scope: Locator, id: string) =>
  scope.locator(`[data-part="card"][data-card-id="${id}"]`)
const columnOf = (scope: Locator, id: string) =>
  scope.locator(`[data-part="column"][data-column-id="${id}"]`)

async function box(locator: Locator) {
  const value = await locator.boundingBox()
  if (!value) throw new Error('no box')
  return value
}

/** A point on the card's own surface, clear of its links and buttons. */
async function grip(locator: Locator) {
  const { x, y, width } = await box(locator)
  return { x: x + Math.min(width - 4, 120), y: y + 4 }
}

/** Above the midpoint of `anchor`: the drop point before it. */
async function before(anchor: Locator) {
  const { x, y, width } = await box(anchor)
  return { x: x + width / 2, y: y + 4 }
}

async function middle(locator: Locator) {
  const { x, y, width, height } = await box(locator)
  return { x: x + width / 2, y: y + height / 2 }
}

/** Presses `target` with the mouse and passes the 4 px threshold. */
async function grab(page: Page, target: Locator) {
  const from = await grip(target)
  const start = await box(target)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + 3, from.y + 3)
  await expect(target).toHaveAttribute('data-dragging', '')
  return { from, offset: { x: from.x - start.x, y: from.y - start.y } }
}

const listed = (section: Locator) =>
  section.locator('[data-board-request-text]').allTextContents()

async function settleRequest(section: Locator, accept: boolean) {
  await section
    .locator(accept ? '[data-board-accept]' : '[data-board-reject]')
    .first()
    .evaluate((button) => {
      ;(button as HTMLButtonElement).click()
    })
}

/** The first card in record order, other than the dragged one, whose midpoint is below y. */
function linearBefore(
  region: Locator,
  columnId: string,
  draggedId: string,
  y: number,
) {
  return region.evaluate(
    (element, args) => {
      const cards = element.querySelectorAll<HTMLElement>(
        `[data-column-id="${args.columnId}"] [data-part="card"]`,
      )
      for (const item of cards) {
        if (item.dataset['cardId'] === args.draggedId) continue
        const rect = item.getBoundingClientRect()
        if ((rect.top + rect.bottom) / 2 > args.y) {
          return item.dataset['cardId'] ?? 'end'
        }
      }
      return 'end'
    },
    { columnId, draggedId, y },
  )
}

/** The pressed point of the dragged card is under the pointer. */
async function expectUnderPointer(
  dragged: Locator,
  offset: { x: number; y: number },
  pointer: { x: number; y: number },
) {
  await expect
    .poll(async () => {
      const now = await box(dragged)
      return [
        Math.round(now.x + offset.x - pointer.x),
        Math.round(now.y + offset.y - pointer.y),
      ]
    })
    .toEqual([0, 0])
}

test.describe('GhostBoard pointer drag @component:GhostBoard', () => {
  test('trace 1: cross-column drop by mouse, focus, indicators and the accepted move', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    const login = card(region, 'login')
    const { offset } = await grab(page, login)
    await expect(moveTo(region, 'Fix login')).toBeFocused()
    await expect(region.locator('xpath=..')).toHaveAttribute(
      'data-dragging',
      '',
    )
    const target = await before(card(region, 'vue'))
    await page.mouse.move(target.x, target.y, { steps: 6 })
    await expect(columnOf(region, 'doing')).toHaveAttribute(
      'data-drop-target',
      '',
    )
    await expect(card(region, 'vue')).toHaveAttribute('data-drop-before', '')
    await expect(region.locator('[data-drop-target]')).toHaveCount(1)
    await expectUnderPointer(login, offset, target)
    await expect(rootStatus(section)).toHaveText('')
    await page.mouse.up()
    await expect(
      region.locator('[data-dragging], [data-drop-target]'),
    ).toHaveCount(0)
    expect(await listed(section)).toEqual(['login: todo → doing, before vue'])
    await expect(login).toContainText('Moving to In progress…')
    await expect(dialog(page)).toBeHidden()
    await settleRequest(section, true)
    await expect(rootStatus(section)).toHaveText(
      'Fix login moved to In progress, 1 of 2.',
    )
    expect(await cardTitles(region, 'In progress')).toEqual(['login', 'vue'])
    await expect(moveTo(region, 'Fix login')).toBeFocused()
  })

  test('trace 2: same-column reorder, and the current position requests nothing', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    const auth = card(region, 'auth')
    await grab(page, auth)
    const docs = await box(card(region, 'docs'))
    await page.mouse.move(docs.x + 20, docs.y + docs.height - 2, { steps: 4 })
    await expect(region.locator('[data-drop-target]')).toHaveCount(0)
    await page.mouse.up()
    expect(await listed(section)).toEqual([])

    await grab(page, auth)
    const target = await before(card(region, 'login'))
    await page.mouse.move(target.x, target.y, { steps: 4 })
    await expect(card(region, 'login')).toHaveAttribute('data-drop-before', '')
    await page.mouse.up()
    expect(await listed(section)).toEqual(['auth: todo → todo, before login'])
    await settleRequest(section, true)
    expect(await cardTitles(region, 'To do')).toEqual(['auth', 'login', 'docs'])
  })

  test('trace 3 by mouse: the end of an empty column', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    await grab(page, card(region, 'vue'))
    const done = await middle(columnOf(region, 'done'))
    await page.mouse.move(done.x, done.y, { steps: 4 })
    await expect(columnOf(region, 'done')).toHaveAttribute('data-drop-end', '')
    await page.mouse.up()
    expect(await listed(section)).toEqual(['vue: doing → done, end'])
  })

  test('trace 4: a rejected drop keeps the card, shows the reason and keeps focus', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openExample(page, playgroundUrl, 'board/move-to')
    const crash = card(region, 'crash')
    await grab(page, crash)
    const done = await middle(columnOf(region, 'done'))
    await page.mouse.move(done.x, done.y, { steps: 4 })
    await expect(columnOf(region, 'done')).toHaveAttribute('data-drop-end', '')
    await expectNoAxeViolations(page)
    await page.mouse.up()
    const reason = 'Crash on save needs a fix version before it can be done.'
    await expect(boardStatus(region)).toHaveText(reason)
    expect(await cardTitles(region, 'Triage')).toEqual(['crash', 'csv'])
    await expect(crash.locator('[data-part="move-status"]')).toHaveText(reason)
    await expect(crash).toHaveAttribute('data-move-error', '')
    await expect(moveTo(region, 'Crash on save')).toBeFocused()
    await expectNoAxeViolations(page)
  })

  test('trace 5: the move notice shows while dragging and is announced once after the drop', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'board/sprint-planning',
    )
    const region = preview.getByRole('region', {
      name: 'Sprint planning board',
    })
    const status = boardStatus(region)
    const csv = card(region, 'csv')
    await grab(page, csv)
    const sprint = await middle(columnOf(region, 's12'))
    await page.mouse.move(sprint.x, sprint.y, { steps: 4 })
    const notice =
      'Maya would have 14 of 12 hours this sprint (2 hours over). Its Reporting beta milestone targets June 12, and Sprint 12 ends June 19. Review the dates.'
    await expect(csv.locator('[data-part="move-status"]')).toHaveText(notice)
    await expect(csv).toHaveAttribute('data-drop-notice', 'warning')
    await expect(columnOf(region, 's12')).toHaveAttribute(
      'data-drop-notice',
      'warning',
    )
    await expect(moveTo(region, 'Add CSV export')).toHaveAccessibleDescription(
      notice,
    )
    await expect(status).toHaveText('')
    await page.mouse.up()
    await expect(status).toHaveText(notice)
    await expect(status).toHaveText(
      'Add CSV export moved to Sprint 12, 2 of 2.',
    )
  })

  test('trace 6: Escape cancels silently; an external change cancels with an announcement', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    const docs = card(region, 'docs')
    await grab(page, docs)
    const target = await middle(columnOf(region, 'done'))
    await page.mouse.move(target.x, target.y, { steps: 4 })
    await page.keyboard.press('Escape')
    await expect(
      region.locator('[data-dragging], [data-drop-target]'),
    ).toHaveCount(0)
    await page.mouse.up()
    expect(await listed(section)).toEqual([])
    await expect(rootStatus(section)).toHaveText('')

    await section.locator('[data-board-action="docs-later"]').evaluate((b) => {
      ;(b as HTMLButtonElement).click()
    })
    await grab(page, docs)
    await page.mouse.move(target.x, target.y, { steps: 4 })
    await expect(rootStatus(section)).toHaveText(
      'Update docs is now in Shipped, 1 of 1. Move canceled.',
    )
    await expect(region.locator('[data-dragging]')).toHaveCount(0)
    await page.mouse.up()
    expect(await listed(section)).toEqual([])
  })

  test('a click on a slot handler never runs after a drag; a plain click focuses the card; links still work', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    const clicks = section.locator('[data-board-card-clicks]')
    const title = card(region, 'crash').locator('[data-board-card-title]')
    const from = await middle(title)
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    const target = await middle(columnOf(region, 'done'))
    await page.mouse.move(target.x, target.y, { steps: 5 })
    await page.mouse.up()
    expect(await listed(section)).toEqual(['crash: triage → done, end'])
    await expect(clicks).toHaveText('')

    // A press without movement is an ordinary click on a card.
    await card(region, 'csv').locator('[data-board-card-title]').click()
    await expect(clicks).toHaveText('Add CSV export')
    await expect(card(region, 'csv')).toBeFocused()
    const surface = await grip(card(region, 'auth'))
    await page.mouse.click(surface.x, surface.y)
    await expect(card(region, 'auth')).toBeFocused()

    await region.getByRole('link', { name: 'Open Fix login' }).click()
    await expect(page).toHaveURL(/#issue-login$/)
    await expect(region.locator('[data-dragging]')).toHaveCount(0)
  })

  test('Escape with the button held: the later release over slot content runs no click handler', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    const clicks = section.locator('[data-board-card-clicks]')
    const title = card(region, 'docs').locator('[data-board-card-title]')
    const from = await middle(title)
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x + 30, from.y + 10, { steps: 3 })
    await expect(card(region, 'docs')).toHaveAttribute('data-dragging', '')
    await page.keyboard.press('Escape')
    await expect(region.locator('[data-dragging]')).toHaveCount(0)
    await page.waitForTimeout(200)
    // Released back over the title, which then gets the click.
    await page.mouse.move(from.x, from.y, { steps: 2 })
    await page.mouse.up()
    await page.waitForTimeout(50)
    await expect(clicks).toHaveText('')
    expect(await listed(section)).toEqual([])
    await title.click()
    await expect(clicks).toHaveText('Update docs')
  })

  test('live records reordering the dragged card keep the pressed point under the pointer', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    const auth = card(region, 'auth')
    const { offset } = await grab(page, auth)
    const pointer = await middle(columnOf(region, 'triage'))
    await page.mouse.move(pointer.x, pointer.y, { steps: 4 })
    await expectUnderPointer(auth, offset, pointer)
    // Refactor auth moves to the top of To do in the records mid-drag.
    await section.locator('[data-board-action="reverse"]').evaluate((b) => {
      ;(b as HTMLButtonElement).click()
    })
    expect(await cardTitles(region, 'To do')).toEqual(['auth', 'docs', 'login'])
    await expect(auth).toHaveAttribute('data-dragging', '')
    await expectUnderPointer(auth, offset, pointer)
    // A card above it leaves.
    await section.locator('[data-board-action="reverse"]').evaluate((b) => {
      ;(b as HTMLButtonElement).click()
    })
    await section
      .locator('[data-board-action="remove-login"]')
      .evaluate((b) => {
        ;(b as HTMLButtonElement).click()
      })
    expect(await cardTitles(region, 'To do')).toEqual(['docs', 'auth'])
    await expectUnderPointer(auth, offset, pointer)
    await page.mouse.up()
    const requests = await listed(section)
    expect(requests).toHaveLength(1)
    expect(requests[0]).toMatch(/^auth: todo → triage, /)
  })

  test('edge auto-scroll on both axes, at a corner, past the edge, and not the page', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    await section.locator('[data-board-constrained]').check()
    const region = section.getByRole('region', { name: 'Reference board' })
    const scroll = () =>
      region.evaluate((el) => ({
        x: el.scrollLeft,
        y: el.scrollTop,
        maxX: el.scrollWidth - el.clientWidth,
        maxY: el.scrollHeight - el.clientHeight,
      }))
    const pageScroll = () =>
      page.evaluate(() => [window.scrollX, window.scrollY])
    await region.scrollIntoViewIfNeeded()
    const pageBefore = await pageScroll()
    const area = await box(region)
    // The content's limits, before a dragged card's offset extends them.
    const { maxX, maxY } = await scroll()
    expect(maxX).toBeGreaterThan(0)
    expect(maxY).toBeGreaterThan(0)
    /* At the content limit: within one step past it, then no further. */
    const atLimit = async (axis: 'x' | 'y') => {
      const limit = axis === 'x' ? maxX : maxY
      const first = (await scroll())[axis]
      await page.waitForTimeout(120)
      const second = (await scroll())[axis]
      return first === second && second >= limit - 1 && second <= limit + 16
    }

    // Past the inline end edge and outside the region: it keeps scrolling,
    // shows no indicator, and the release requests nothing.
    await grab(page, card(region, 'crash'))
    await page.mouse.move(area.x + area.width + 40, area.y + 40, { steps: 3 })
    await expect.poll(async () => (await scroll()).x).toBeGreaterThan(20)
    await expect(region.locator('[data-drop-target]')).toHaveCount(0)
    await page.mouse.up()
    expect(await listed(section)).toEqual([])
    const stopped = (await scroll()).x
    await page.waitForTimeout(150)
    expect((await scroll()).x).toBe(stopped)
    await region.evaluate((el) => {
      el.scrollLeft = 0
      el.scrollTop = 0
    })

    // Inside the inline end zone: scrolls to the limit, the target follows
    // the columns that come into view, and stops there.
    await grab(page, card(region, 'crash'))
    await page.mouse.move(area.x + area.width - 10, area.y + 60, { steps: 3 })
    await expect.poll(() => atLimit('x')).toBe(true)
    await expect(columnOf(region, 'done')).toHaveAttribute(
      'data-drop-target',
      '',
    )
    // Block end zone: vertical scroll; the corner scrolls both.
    await region.evaluate((el) => {
      el.scrollLeft = 0
    })
    await page.mouse.move(area.x + area.width - 10, area.y + area.height - 8, {
      steps: 3,
    })
    await expect
      .poll(async () => {
        const now = await scroll()
        return [now.x > 0, now.y > 0]
      })
      .toEqual([true, true])
    await page.mouse.move(area.x + area.width / 2, area.y + area.height - 8, {
      steps: 3,
    })
    await expect.poll(() => atLimit('y')).toBe(true)
    await page.mouse.up()
    const done = await scroll()
    await page.waitForTimeout(150)
    expect(await scroll()).toEqual(done)
    expect(await pageScroll()).toEqual(pageBefore)
  })

  test('page and ancestor scrolling with the pointer still re-resolve the target and keep the card under the pointer', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    await section.locator('[data-board-ancestor]').check()
    const scroller = section.locator('[data-board-ancestor-scroller]')
    const region = section.getByRole('region', { name: 'Reference board' })
    await region.scrollIntoViewIfNeeded()
    const crash = card(region, 'crash')
    const { offset } = await grab(page, crash)
    const pointer = await before(card(region, 'docs'))
    await page.mouse.move(pointer.x, pointer.y, { steps: 4 })
    await expect(card(region, 'docs')).toHaveAttribute('data-drop-before', '')

    // The ancestor scrolls by 30 px: the target follows the moved boxes.
    await scroller.evaluate((el) => {
      el.scrollTop += 30
    })
    const ancestorExpected = await linearBefore(
      region,
      'todo',
      'crash',
      pointer.y,
    )
    await expect(card(region, ancestorExpected)).toHaveAttribute(
      'data-drop-before',
      '',
    )
    await expectUnderPointer(crash, offset, pointer)

    // The page scrolls too.
    await page.evaluate(() => {
      window.scrollBy(0, 25)
    })
    const pageExpected = await linearBefore(region, 'todo', 'crash', pointer.y)
    if (pageExpected === 'end') {
      await expect(columnOf(region, 'todo')).toHaveAttribute(
        'data-drop-end',
        '',
      )
    } else {
      await expect(card(region, pageExpected)).toHaveAttribute(
        'data-drop-before',
        '',
      )
    }
    await expectUnderPointer(crash, offset, pointer)
    await page.mouse.up()
    expect(await listed(section)).toEqual([
      `crash: triage → todo, ${pageExpected === 'end' ? 'end' : `before ${pageExpected}`}`,
    ])
  })

  test('RTL and moveTransition: a drag works from rendered boxes and the reorder animates', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    await section.locator('[data-board-rtl]').check()
    await section.locator('[data-board-animate]').check()
    const region = section.getByRole('region', { name: 'Reference board' })
    // In RTL, In progress is rendered to the left of To do.
    expect((await box(columnOf(region, 'doing'))).x).toBeLessThan(
      (await box(columnOf(region, 'todo'))).x,
    )
    await grab(page, card(region, 'login'))
    const target = await before(card(region, 'vue'))
    await page.mouse.move(target.x, target.y, { steps: 5 })
    await expect(card(region, 'vue')).toHaveAttribute('data-drop-before', '')
    await page.mouse.up()
    expect(await listed(section)).toEqual(['login: todo → doing, before vue'])
    await settleRequest(section, true)
    await expect(moveTo(region, 'Fix login')).toBeFocused()
    // Refactor auth slid up To do; press it once it has arrived.
    await expect(card(region, 'auth')).not.toHaveClass(/board-reference-move/)

    await grab(page, card(region, 'auth'))
    const docs = await before(card(region, 'docs'))
    await page.mouse.move(docs.x, docs.y, { steps: 5 })
    await page.mouse.up()
    expect(await listed(section)).toEqual(['auth: todo → todo, before docs'])
    await settleRequest(section, true)
    await expect(card(region, 'auth')).toHaveClass(/board-reference-move/)
    expect(await cardTitles(region, 'To do')).toEqual(['auth', 'docs'])
    await expect(moveTo(region, 'Refactor auth')).toBeFocused()
  })

  test('a drop while cards cross during a reorder uses record order, not box order', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    await section.locator('[data-board-animate]').check()
    // Slow the slide so the boxes are mid-flight during the drop.
    await page.addStyleTag({
      content: '.board-reference-move { transition-duration: 6s !important; }',
    })
    const region = section.getByRole('region', { name: 'Reference board' })
    const todo = await box(columnOf(region, 'todo'))
    await section.locator('[data-board-action="reverse"]').evaluate((b) => {
      ;(b as HTMLButtonElement).click()
    })
    await expect(card(region, 'login')).toHaveClass(/board-reference-move/)
    await grab(page, card(region, 'crash'))
    // Halfway through the slide, Update docs and its neighbors overlap.
    await page.waitForTimeout(2500)
    const docsBox = await box(card(region, 'docs'))
    const y = docsBox.y + docsBox.height / 2 + 2
    await page.mouse.move(todo.x + todo.width / 2, y, { steps: 4 })
    const expected = await linearBefore(region, 'todo', 'crash', y)
    await page.mouse.up()
    expect(await listed(section)).toEqual([
      `crash: triage → todo, ${expected === 'end' ? 'end' : `before ${expected}`}`,
    ])
  })

  test('removing the source column mid-drag cancels with an announcement and recovers focus', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    await section.locator('[data-board-action="docs"]').evaluate((b) => {
      ;(b as HTMLButtonElement).click()
    })
    expect(await cardTitles(region, 'Shipped')).toEqual(['docs'])
    await section
      .locator('[data-board-action="remove-done-later"]')
      .evaluate((b) => {
        ;(b as HTMLButtonElement).click()
      })
    await grab(page, card(region, 'docs'))
    await expect(moveTo(region, 'Update docs')).toBeFocused()
    const target = await before(card(region, 'vue'))
    await page.mouse.move(target.x, target.y, { steps: 4 })
    await expect(rootStatus(section)).toHaveText(
      'Update docs is no longer shown. Move canceled.',
    )
    await expect(region).toBeFocused()
    await page.mouse.up()
    expect(await listed(section)).toEqual([])
  })

  test('axe with a drag active and after a rejected drop', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    await section.locator('[data-board-notice]').check()
    const region = section.getByRole('region', { name: 'Reference board' })
    await grab(page, card(region, 'csv'))
    const target = await before(card(region, 'vue'))
    await page.mouse.move(target.x, target.y, { steps: 4 })
    await expect(card(region, 'csv')).toHaveAttribute(
      'data-drop-notice',
      'warning',
    )
    await expectNoAxeViolations(page, { include: '#board-reference' })
    await page.mouse.up()
    await expect(rootStatus(section)).toHaveText(
      'In progress would have 2 cards (limit 1).',
    )
    await settleRequest(section, false)
    await expect(rootStatus(section)).toHaveText('csv could not be moved.')
    await expect(card(region, 'csv')).toHaveAttribute('data-move-error', '')
    await expectNoAxeViolations(page, { include: '#board-reference' })
  })

  test('performance fixture: drag into the 300-card column, following page scroll', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    await section.locator('[data-board-performance]').check()
    const region = section.getByRole('region', { name: 'Performance board' })
    await expect(region.locator('[data-part="card"]')).toHaveCount(480)
    const task = card(region, 'p1-30')
    await task.scrollIntoViewIfNeeded()
    await grab(page, task)
    const anchor = card(region, 'p0-150')
    // The page scrolls under the held pointer; the board follows it.
    for (let i = 0; i < 40; i += 1) {
      const { y, height } = await box(anchor)
      const viewport = page.viewportSize()?.height ?? 720
      if (y > 100 && y + height < viewport - 100) break
      await page.mouse.wheel(0, y > viewport / 2 ? 400 : -400)
      // `mouse.wheel` resolves before the page scrolls. Reading the box
      // again too soon returns the pre-wheel position: the loop then stops
      // on a stale in-range box while the last wheel still lands, leaving
      // the anchor above the viewport and the pointer outside the board's
      // visible box, where no drop target exists. Wait until this wheel's
      // scroll has landed: the box moved and holds still.
      let last = y
      await expect
        .poll(async () => {
          const now = (await box(anchor)).y
          const settled = now !== y && now === last
          last = now
          return settled
        })
        .toBe(true)
    }
    const target = await before(anchor)
    await page.mouse.move(target.x, target.y, { steps: 6 })
    await expect(anchor).toHaveAttribute('data-drop-before', '')
    await page.mouse.up()
    await expect(boardStatus(region)).toHaveText(
      'Task-2.30 moved to Lane 1, 150 of 301.',
    )
  })
})

/** One-finger touch through CDP. */
function touchscreen(cdp: CDPSession) {
  const point = (x: number, y: number) => ({ x, y, id: 1 })
  return {
    start: (x: number, y: number) =>
      cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [point(x, y)],
      }),
    move: (x: number, y: number) =>
      cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [point(x, y)],
      }),
    end: () =>
      cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      }),
  }
}

test.describe('GhostBoard pointer drag by touch @component:GhostBoard', () => {
  test.use({ hasTouch: true, viewport: { width: 414, height: 860 } })

  async function hold(
    page: Page,
    touch: ReturnType<typeof touchscreen>,
    target: Locator,
  ) {
    // The card's top inline-end corner: touch adjustment would snap a press
    // near the card's link or buttons to them, and those keep their own
    // behavior.
    const { x, y, width } = await box(target)
    const from = { x: x + width - 3, y: y + 3 }
    await touch.start(from.x, from.y)
    await page.waitForTimeout(650)
    await expect(target).toHaveAttribute('data-dragging', '')
    return from
  }

  test('traces 1–3 by touch: a swipe scrolls, a hold drags, no context menu', async ({
    page,
    playgroundUrl,
  }) => {
    const section = await openReference(page, playgroundUrl)
    const region = section.getByRole('region', { name: 'Reference board' })
    await region.scrollIntoViewIfNeeded()
    await page.evaluate(() => {
      const log: boolean[] = []
      ;(window as unknown as { contextMenus: boolean[] }).contextMenus = log
      window.addEventListener('contextmenu', (event) => {
        log.push(event.defaultPrevented)
      })
    })
    const touch = touchscreen(await page.context().newCDPSession(page))
    const scrollX = () => region.evaluate((el) => Math.abs(el.scrollLeft))

    /* Scrolls the region so the column's inline end is in view. */
    const reveal = (id: string) =>
      columnOf(region, id).evaluate((element) => {
        element.scrollIntoView({ block: 'nearest', inline: 'end' })
      })

    // A quick swipe on a card scrolls the region and starts no drag.
    const swipe = await grip(card(region, 'crash'))
    await touch.start(swipe.x, swipe.y)
    for (let step = 1; step <= 6; step += 1) {
      await touch.move(swipe.x - step * 15, swipe.y)
    }
    await touch.end()
    await expect.poll(scrollX).toBeGreaterThan(0)
    await expect(region.locator('[data-dragging]')).toHaveCount(0)
    await page.waitForTimeout(600)
    await expect(region.locator('[data-dragging]')).toHaveCount(0)
    expect(await listed(section)).toEqual([])

    // Trace 1: Fix login before Upgrade Vue.
    await reveal('doing')
    await hold(page, touch, card(region, 'login'))
    await expect(moveTo(region, 'Fix login')).toBeFocused()
    let target = await before(card(region, 'vue'))
    await touch.move(target.x, target.y)
    await expect(card(region, 'vue')).toHaveAttribute('data-drop-before', '')
    await touch.end()
    expect(await listed(section)).toEqual(['login: todo → doing, before vue'])
    await settleRequest(section, true)
    await expect(rootStatus(section)).toHaveText(
      'Fix login moved to In progress, 1 of 2.',
    )

    // Trace 2: Refactor auth before Update docs.
    await reveal('todo')
    await hold(page, touch, card(region, 'auth'))
    target = await before(card(region, 'docs'))
    await touch.move(target.x, target.y)
    await expect(card(region, 'docs')).toHaveAttribute('data-drop-before', '')
    await touch.end()
    expect(await listed(section)).toEqual(['auth: todo → todo, before docs'])
    await settleRequest(section, true)

    // Trace 3: Upgrade Vue to the empty Shipped column.
    await reveal('done')
    await hold(page, touch, card(region, 'vue'))
    target = await middle(columnOf(region, 'done'))
    await touch.move(target.x, target.y)
    await expect(columnOf(region, 'done')).toHaveAttribute('data-drop-end', '')
    await touch.end()
    expect(await listed(section)).toEqual(['vue: doing → done, end'])
    const menus = await page.evaluate(
      () => (window as unknown as { contextMenus: boolean[] }).contextMenus,
    )
    expect(menus.every(Boolean)).toBe(true)
  })
})
