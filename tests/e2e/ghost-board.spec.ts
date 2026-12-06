import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import {
  expect,
  gotoPlayground,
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
  await gotoPlayground(page, playgroundUrl)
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
