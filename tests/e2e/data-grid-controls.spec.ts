import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Controls inside data grid cells (docs/components/data-grid-spec.md, "Controls
 * inside cells"). The fixture page apps/playground/data-grid-controls.html has
 * one column for each kind of control and logs every button activation. Every
 * case presses the documented key and asserts real focus.
 */

interface ControlsPage {
  page: Page
  grid: Locator
  /** The cell of a row (by its task) and a column (by its ID). */
  cell: (task: string, column: string) => Locator
  /** Focuses a cell the way an app or the arrow keys would. */
  focusCell: (task: string, column: string) => Promise<void>
  button: (name: string) => Locator
  activations: Locator
}

function controlsIn(page: Page, name: string): ControlsPage {
  const grid = page.getByRole('grid', { name, exact: true })
  const cell = (task: string, column: string) =>
    grid
      .getByRole('row')
      .filter({ has: page.getByRole('rowheader', { name: task, exact: true }) })
      .locator(`[data-part="cell"][data-column-id="${column}"]`)
  return {
    page,
    grid,
    cell,
    focusCell: async (task, column) => {
      await cell(task, column).focus()
      await expect(cell(task, column)).toBeFocused()
    },
    button: (label) => page.getByRole('button', { name: label, exact: true }),
    activations: page.getByRole('status', { name: 'Activations' }),
  }
}

async function openControls(
  page: Page,
  playgroundUrl: string,
): Promise<ControlsPage> {
  await page.goto(`${playgroundUrl}/data-grid-controls.html`)
  const controls = controlsIn(page, 'Tasks')
  await expect(controls.grid).toBeVisible()
  return controls
}

test.describe('Data grid controls in cells @component:GhostDataGrid', () => {
  test('Tab crosses the grid in one step whatever its cells hold @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, cell, focusCell, button } = await openControls(
      page,
      playgroundUrl,
    )
    await button('Before grid').focus()
    await page.keyboard.press('Tab')
    await expect(cell('Design', 'title')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button('After grid')).toBeFocused()
    for (const column of ['actions', 'status', 'done', 'due', 'days', 'note']) {
      await focusCell('Build', column)
      await page.keyboard.press('Tab')
      await expect(button('After grid')).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(cell('Build', column)).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(button('Before grid')).toBeFocused()
    }
    await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)
  })

  test('Enter moves to the first control without pressing it, also while held @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { cell, focusCell, button, activations } = await openControls(
      page,
      playgroundUrl,
    )
    await focusCell('Build', 'actions')
    await page.keyboard.down('Enter')
    await expect(button('Save Build')).toBeFocused()
    // A second `down` without an `up` is the repeat of a held key.
    await page.keyboard.down('Enter')
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
    await expect(button('Save Build')).toBeFocused()
    await expect(activations).toBeEmpty()

    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(activations).toHaveText('Lower Build')

    await focusCell('Build', 'days')
    await page.keyboard.press('F2')
    // The minus button comes first in the cell, but Tab skips it.
    const days = page.getByRole('spinbutton', { name: 'Days for Build' })
    await expect(days).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(days).toHaveValue('4')
    await page.keyboard.press('Escape')
    await expect(cell('Build', 'days')).toBeFocused()

    await focusCell('Build', 'done')
    await page.keyboard.press('F2')
    await page.keyboard.press('Space')
    const done = page.getByRole('checkbox', { name: 'Build is done' })
    await expect(done).toBeChecked()
    await expect(done).toBeFocused()
  })

  test('Tab and Shift+Tab move through the controls of a cell, then leave the grid @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { cell, focusCell, button } = await openControls(page, playgroundUrl)
    await focusCell('Build', 'actions')
    await page.keyboard.press('Enter')
    await expect(button('Save Build')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button('Lower Build')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button('Delete Build')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button('After grid')).toBeFocused()

    await page.keyboard.press('Shift+Tab')
    await expect(cell('Build', 'actions')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(button('Save Build')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(button('Before grid')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(cell('Build', 'actions')).toBeFocused()
  })

  test('Escape closes an open list first, then returns to the cell @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { cell, focusCell } = await openControls(page, playgroundUrl)
    const status = page.getByRole('combobox', { name: 'Status of Build' })
    await focusCell('Build', 'status')
    await page.keyboard.press('Enter')
    await expect(status).toBeFocused()
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await expect(status).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(page.getByRole('option', { name: 'open' })).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('blocked')
    await expect(status).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(cell('Build', 'status')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(cell('Build', 'done')).toBeFocused()
  })

  test('Escape in a dialog closes a popup, then leaves the cell, and the dialog stays open @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { button } = await openControls(page, playgroundUrl)
    await button('Open dialog grid').click()
    const dialog = page.getByRole('dialog', { name: 'Dialog tasks' })
    const { cell, focusCell } = controlsIn(page, 'Dialog tasks')
    const status = dialog.getByRole('combobox', { name: 'Status of Build' })
    await focusCell('Build', 'status')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await expect(status).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(cell('Build', 'status')).toBeFocused()
    await expect(dialog).toBeVisible()

    // This popover renders in place, so its content is inside the cell.
    const note = dialog.getByRole('button', { name: 'Note on Build' })
    await focusCell('Build', 'note')
    await page.keyboard.press('Enter')
    await expect(note).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('textbox', { name: 'Note text' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('textbox', { name: 'Note text' })).toHaveCount(
      0,
    )
    await expect(note).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(cell('Build', 'note')).toBeFocused()
    await expect(dialog).toBeVisible()

    // On the cell itself Escape is not the grid's, so the dialog closes.
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(button('Open dialog grid')).toBeFocused()
  })

  test('deleting a row from its own button focuses the cell that takes its place @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, cell, focusCell, button } = await openControls(
      page,
      playgroundUrl,
    )
    const deleteRow = async (task: string) => {
      await focusCell(task, 'actions')
      await page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(button(`Delete ${task}`)).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(button(`Delete ${task}`)).toHaveCount(0)
    }
    await deleteRow('Build')
    await expect(cell('Test', 'actions')).toBeFocused()
    await deleteRow('Test')
    await expect(cell('Design', 'actions')).toBeFocused()
    await deleteRow('Design')
    await expect(grid).toBeFocused()
    await expect(grid).toContainText('No tasks.')
  })

  test('a control that disables itself returns focus to its cell; a reorder keeps it on the control @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, cell, focusCell, button } = await openControls(
      page,
      playgroundUrl,
    )
    await focusCell('Build', 'actions')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(button('Save Build')).toBeDisabled()
    await expect(cell('Build', 'actions')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(cell('Test', 'actions')).toBeFocused()

    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    // The disabled Save button is skipped.
    await expect(button('Lower Build')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(grid.getByRole('rowheader')).toHaveText([
      'Design',
      'Test',
      'Build',
    ])
    await expect(button('Lower Build')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(cell('Build', 'actions')).toBeFocused()
  })

  test('a dialog, a menu and a popover opened from a cell take focus and return it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { cell, focusCell, button } = await openControls(page, playgroundUrl)

    await focusCell('Build', 'details')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Build details' })
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(button('Details of Build')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(cell('Build', 'details')).toBeFocused()

    await focusCell('Build', 'more')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('menuitem', { name: 'Copy link' }),
    ).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(button('More for Build')).toBeFocused()

    await focusCell('Build', 'note')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('textbox', { name: 'Note text' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(button('Close note')).toBeFocused()
    await page.keyboard.press('Tab')
    // The popover is the cell's last stop, so Tab goes on past the grid.
    await expect(button('After grid')).toBeFocused()
  })

  test('a menu action that removes its row focuses the neighbor with focusCell @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { cell, focusCell } = await openControls(page, playgroundUrl)
    await focusCell('Build', 'more')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('menuitem', { name: 'Copy link' }),
    ).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(cell('Test', 'more')).toBeFocused()
  })

  test('a press works at once and makes its cell the Tab stop @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { cell, button } = await openControls(page, playgroundUrl)
    await page.getByRole('checkbox', { name: 'Test is done' }).click()
    await expect(
      page.getByRole('checkbox', { name: 'Test is done' }),
    ).toBeChecked()
    await button('Before grid').focus()
    await page.keyboard.press('Tab')
    await expect(cell('Test', 'done')).toBeFocused()
  })

  test('the cell controls example has no axe violations at rest, in a cell and with its list open', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=${encodeURIComponent('data-grid/cell-controls')}`,
    )
    const { cell, focusCell, button } = controlsIn(page, 'Launch tasks')
    await expect(cell('Demo video', 'status')).toBeVisible()
    await expectNoAxeViolations(page)
    await focusCell('Demo video', 'actions')
    await page.keyboard.press('Enter')
    await expect(button('Archive Demo video')).toBeFocused()
    await expectNoAxeViolations(page)

    await focusCell('Demo video', 'status')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('listbox')).toBeVisible()
    // The open list is portaled outside the page's landmarks.
    await expectNoAxeViolations(page, {
      include: ['[role="listbox"]', '[role="grid"]'],
    })
    await page.keyboard.press('Escape')

    await focusCell('Demo video', 'actions')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(page.getByText('Demo video deleted.')).toBeVisible()
    await expect(cell('Pricing FAQ', 'actions')).toBeFocused()
  })
})
