import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import {
  expect,
  gotoPlaygroundSection,
  playgroundTest as test,
} from '../support/playground'

/*
 * GhostDataGrid keyboard, focus, and editing evidence
 * (docs/components/data-grid-spec.md, "Test plan"). The estimate walkthrough
 * runs on examples/data-grid/estimate-editor; external updates, paging,
 * clipping, and the dialog run on the playground DataGridReference fixture.
 * Every case presses the documented key and asserts real focus.
 */

const COLUMN_INDEX: Record<string, number> = { Owner: 0, Estimate: 1 }

function gridCell(grid: Locator, rowHeader: string, column: string): Locator {
  const row = grid.getByRole('row').filter({
    has: grid.page().getByRole('rowheader', { name: rowHeader, exact: true }),
  })
  if (column === 'Task') {
    return row.getByRole('rowheader')
  }
  return row.getByRole('gridcell').nth(COLUMN_INDEX[column] ?? -1)
}

async function rowHeaders(grid: Locator): Promise<string[]> {
  return grid
    .getByRole('rowheader')
    .evaluateAll((cells) => cells.map((cell) => cell.textContent.trim()))
}

async function openEstimateEditor(
  page: Page,
  playgroundUrl: string,
): Promise<Locator> {
  await page.goto(
    `${playgroundUrl}/examples.html?id=${encodeURIComponent('data-grid/estimate-editor')}`,
  )
  const grid = page.getByRole('grid', { name: 'Sprint tasks' })
  await expect(grid).toBeVisible()
  return grid
}

/** The example whose grid sets `edit-on-type`, with focus on its first cell. */
async function openLockedRows(
  page: Page,
  playgroundUrl: string,
): Promise<Locator> {
  await page.goto(
    `${playgroundUrl}/examples.html?id=${encodeURIComponent('data-grid/locked-rows')}`,
  )
  const grid = page.getByRole('grid', { name: 'Sprint tasks' })
  await expect(grid).toBeVisible()
  await gridCell(grid, 'Design', 'Task').focus()
  return grid
}

type ReferenceUpdate =
  | 'insertAbove'
  | 'reverse'
  | 'removeBuild'
  | 'removeOwnerColumn'
  | 'removeEstimateColumn'
  | 'removeBuildAndOwner'
  | 'replaceRows'
  | 'replaceColumns'
  | 'emptyRows'
  | 'restore'
  | 'changeBuildEstimate'
  | 'renameBuild'

interface ReferenceHooks {
  __ghostDataGrid: Record<ReferenceUpdate, () => void> & {
    setDraftReadsName: (value: boolean) => void
  }
}

/** Applies a fixture update without moving focus (see DataGridReference.vue). */
async function update(page: Page, name: ReferenceUpdate): Promise<void> {
  await page.evaluate((updateName) => {
    ;(window as unknown as ReferenceHooks).__ghostDataGrid[updateName]()
  }, name)
}

/** The paging fixtures mount only on this URL (see DataGridReference.vue). */
async function gotoPagingFixtures(
  page: Page,
  playgroundUrl: string,
): Promise<void> {
  await page.goto(`${playgroundUrl}/?data-grid-paging`)
}

async function openReference(page: Page, playgroundUrl: string) {
  await gotoPlaygroundSection(page, playgroundUrl, 'DataGrid')
  const grid = page.getByRole('grid', { name: 'Reference tasks' })
  await grid.scrollIntoViewIfNeeded()
  await expect(grid).toBeVisible()
  return {
    grid,
    before: page.getByTestId('data-grid-before'),
    after: page.getByRole('button', { name: 'Insert above' }),
    requests: page.getByTestId('data-grid-requests'),
  }
}

/** Records whether each keydown reached the window default-prevented. */
async function recordKeydowns(page: Page): Promise<void> {
  await page.evaluate(() => {
    const target = window as unknown as {
      __keydowns?: { key: string; prevented: boolean }[]
    }
    target.__keydowns = []
    window.addEventListener('keydown', (event) => {
      target.__keydowns?.push({
        key: event.key,
        prevented: event.defaultPrevented,
      })
    })
  })
}

async function takeKeydowns(
  page: Page,
): Promise<{ key: string; prevented: boolean }[]> {
  return page.evaluate(() => {
    const target = window as unknown as {
      __keydowns?: { key: string; prevented: boolean }[]
    }
    const keydowns = target.__keydowns ?? []
    target.__keydowns = []
    return keydowns
  })
}

/**
 * Independent count of the grid's fully visible body rows: the rows inside
 * every clipping scroll ancestor and the document viewport (spec: Page size).
 */
async function fullyVisibleRows(grid: Locator): Promise<number> {
  return grid.evaluate((table) => {
    let top = 0
    let bottom = window.innerHeight
    const rootClips =
      getComputedStyle(document.documentElement).overflowY !== 'visible'
    for (
      let node = table.parentElement;
      node && node !== document.documentElement;
      node = node.parentElement
    ) {
      const overflow = getComputedStyle(node).overflowY
      if (overflow === 'visible') continue
      // The body's overflow is the viewport's unless the root clips.
      if (node === document.body && !rootClips) continue
      const rect = node.getBoundingClientRect()
      top = Math.max(top, rect.top + node.clientTop)
      bottom = Math.min(bottom, rect.top + node.clientTop + node.clientHeight)
    }
    return [...table.querySelectorAll('tbody tr')].filter((row) => {
      const rect = row.getBoundingClientRect()
      return rect.top >= top - 0.5 && rect.bottom <= bottom + 0.5
    }).length
  })
}

test.describe('GhostDataGrid @component:GhostDataGrid', () => {
  test('estimate walkthrough: navigation, Escape, unchanged, accept, reject, Tab, outside press', async ({
    page,
    playgroundUrl,
  }) => {
    const grid = await openEstimateEditor(page, playgroundUrl)
    const details = page.getByRole('combobox', { name: 'Details for' })
    const share = page.getByRole('button', { name: 'Share sprint' })
    const designTask = gridCell(grid, 'Design', 'Task')
    const buildTask = gridCell(grid, 'Build', 'Task')
    const buildEstimate = gridCell(grid, 'Build', 'Estimate')
    const testEstimate = gridCell(grid, 'Test', 'Estimate')
    const editor = grid.getByRole('textbox')

    // 1. Reach the cell: Tab enters on the first cell in reading order.
    await details.focus()
    await page.keyboard.press('Tab')
    await expect(designTask).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(buildTask).toBeFocused()
    await page.keyboard.press('End')
    await expect(buildEstimate).toBeFocused()
    await expect(buildEstimate).toHaveText('3')
    await page.keyboard.press('ArrowRight')
    await expect(buildEstimate).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(testEstimate).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(buildEstimate).toBeFocused()
    await expectNoAxeViolations(page, { include: '[role="grid"]' })

    // 2. Escape discards, and arrows move the caret only.
    await page.keyboard.press('Enter')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveAccessibleName('Estimate, Build')
    await expect(editor).toHaveValue('3')
    expect(
      await editor.evaluate((input: HTMLInputElement) => [
        input.selectionStart,
        input.selectionEnd,
      ]),
    ).toEqual([0, 1])
    await expectNoAxeViolations(page, { include: '[role="grid"]' })
    await page.keyboard.type('8')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Home')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('8')
    await page.keyboard.press('Escape')
    await expect(buildEstimate).toBeFocused()
    await expect(buildEstimate).toHaveText('3')
    await expect(details).toHaveValue('design')

    // 3. Unchanged: F2 then Enter closes without a proposal.
    await page.keyboard.press('F2')
    await expect(editor).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(buildEstimate).toBeFocused()
    await expect(page.getByText('Last saved:')).toHaveCount(0)

    // 4. Accept and reorder: focus follows Build's Estimate to the last row.
    await page.keyboard.press('Enter')
    await page.keyboard.type('8')
    await page.keyboard.press('Enter')
    await expect(buildEstimate).toBeFocused()
    await expect(page.getByText('Last saved: Build: 8 days')).toBeVisible()
    expect(await rowHeaders(grid)).toEqual(['Design', 'Test', 'Build'])
    await expect(buildEstimate).toBeFocused()
    await expect(buildEstimate).toHaveText('8')
    await page.keyboard.press('ArrowUp')
    await expect(testEstimate).toBeFocused()
    await expect(details).toHaveValue('design')

    // 5. Reject: the cell keeps its value and shows, describes, and announces
    // the message; reopening starts from the current value.
    await page.keyboard.press('Enter')
    await page.keyboard.type('30')
    await page.keyboard.press('Enter')
    const message = 'Test estimate not saved: a task can take at most 20 days.'
    await expect(testEstimate).toHaveAccessibleDescription(message)
    await expect(testEstimate).toBeFocused()
    await expect(testEstimate).toHaveAttribute('data-invalid', 'true')
    await expect(testEstimate).toContainText('5')
    await expect(
      page.getByRole('status').filter({ hasText: message }),
    ).toHaveCount(1)
    await expectNoAxeViolations(page, { include: '[role="grid"]' })
    await page.keyboard.press('Enter')
    await expect(editor).toHaveValue('5')
    await expect(editor).toHaveAttribute('aria-invalid', 'true')
    await expect(editor).toHaveAccessibleDescription(message)
    await page.keyboard.press('Escape')

    // 6. Tab proposes once and leaves; Shift+Tab re-enters on the edited cell.
    await page.keyboard.press('Enter')
    await page.keyboard.type('4')
    await page.keyboard.press('Tab')
    await expect(share).toBeFocused()
    await expect(page.getByText('Last saved: Test: 4 days')).toBeVisible()
    expect(await rowHeaders(grid)).toEqual(['Design', 'Test', 'Build'])
    await page.keyboard.press('Shift+Tab')
    await expect(testEstimate).toBeFocused()
    await expect(grid.getByRole('textbox')).toHaveCount(0)

    // 7. Outside press discards without moving focus back to the cell.
    await page.keyboard.press('Enter')
    await page.keyboard.type('9')
    await details.click()
    await expect(details).toBeFocused()
    await expect(editor).toHaveCount(0)
    await expect(testEstimate).toHaveText('4')
    await page.keyboard.press('Escape')
    await details.focus()
    await page.keyboard.press('Tab')
    await expect(testEstimate).toBeFocused()
    await expect(details).toHaveValue('design')
  })

  test('rejected draft text: reopen from draftText, Escape, fix, retry, press to open, give up', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=${encodeURIComponent('data-grid/rejected-edit')}`,
    )
    const grid = page.getByRole('grid', { name: 'Estimates with validation' })
    await expect(grid).toBeVisible()
    const row = (name: string) =>
      grid.getByRole('row').filter({
        has: page.getByRole('rowheader', { name, exact: true }),
      })
    const designTask = row('Design').getByRole('rowheader')
    const buildEstimate = row('Build').getByRole('gridcell')
    const editor = grid.getByRole('textbox')
    const requests = page.getByText(/Requests: \d/)
    const message = 'Build estimate not saved: enter 1 to 10 days.'
    const announcements = page.getByRole('status').filter({ hasText: message })
    const selection = () =>
      editor.evaluate((input: HTMLInputElement) => [
        input.selectionStart,
        input.selectionEnd,
      ])

    // 1. Reach Build's Estimate, propose 12, and get it rejected with the
    // typed text handed back as draftText.
    await page.getByRole('link', { name: 'All examples' }).focus()
    await page.keyboard.press('Tab')
    await expect(designTask).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('End')
    await expect(buildEstimate).toBeFocused()
    await expect(buildEstimate).toHaveText('3')
    await page.keyboard.press('Enter')
    await expect(editor).toBeFocused()
    await page.keyboard.type('12')
    await page.keyboard.press('Enter')
    await expect(buildEstimate).toBeFocused()
    await expect(requests).toHaveText(
      'Requests: 1. Last: "12", previous value 3.',
    )
    await expect(buildEstimate).toHaveAttribute('data-invalid', 'true')
    await expect(buildEstimate).toContainText('3')
    await expect(buildEstimate).toHaveAccessibleDescription(message)
    await expect(announcements).toHaveCount(1)

    // 2. Enter reopens from the rejected text, wholly selected and invalid;
    // Escape returns to the cell, which still shows 3, without a request.
    await page.keyboard.press('Enter')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveAccessibleName('Estimate, Build')
    await expect(editor).toHaveValue('12')
    expect(await selection()).toEqual([0, 2])
    await expect(editor).toHaveAttribute('aria-invalid', 'true')
    await expect(editor).toHaveAccessibleDescription(message)
    await expectNoAxeViolations(page, { include: '[role="grid"]' })
    await page.keyboard.press('Escape')
    await expect(buildEstimate).toBeFocused()
    await expect(editor).toHaveCount(0)
    await expect(buildEstimate).toContainText('3')
    await expect(requests).toHaveText(
      'Requests: 1. Last: "12", previous value 3.',
    )

    // 3. F2 opens with 12 again; End and Backspace fix the typo to 1, which
    // the application accepts, removing the entry.
    await page.keyboard.press('F2')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('12')
    expect(await selection()).toEqual([0, 2])
    await page.keyboard.press('End')
    expect(await selection()).toEqual([2, 2])
    await page.keyboard.press('Backspace')
    await expect(editor).toHaveValue('1')
    await page.keyboard.press('Enter')
    await expect(buildEstimate).toBeFocused()
    await expect(requests).toHaveText(
      'Requests: 2. Last: "1", previous value 3.',
    )
    await expect(buildEstimate).toHaveText('1')
    await expect(buildEstimate).not.toHaveAttribute('data-invalid')

    // 4. Without an entry, Enter opens from the current value.
    await page.keyboard.press('Enter')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('1')
    await expect(editor).not.toHaveAttribute('aria-invalid')
    await page.keyboard.press('Escape')
    await expect(buildEstimate).toBeFocused()

    // 5. Reject 12 again; a completed press on the focused cell opens the
    // editor with 12 wholly selected, as Enter does.
    await page.keyboard.press('Enter')
    await page.keyboard.type('12')
    await page.keyboard.press('Enter')
    await expect(buildEstimate).toBeFocused()
    await expect(requests).toHaveText(
      'Requests: 3. Last: "12", previous value 1.',
    )
    await expect(buildEstimate).toHaveAttribute('data-invalid', 'true')
    await buildEstimate.click()
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('12')
    expect(await selection()).toEqual([0, 2])
    await expect(editor).toHaveAttribute('aria-invalid', 'true')

    // 6. Give up: typing the stored value over the selection proposes once,
    // and the application removes the entry. The next untouched Enter is an
    // ordinary unchanged draft and proposes nothing.
    await page.keyboard.type('1')
    await page.keyboard.press('Enter')
    await expect(buildEstimate).toBeFocused()
    await expect(requests).toHaveText(
      'Requests: 4. Last: "1", previous value 1.',
    )
    await expect(buildEstimate).toHaveText('1')
    await expect(buildEstimate).not.toHaveAttribute('data-invalid')
    await page.keyboard.press('Enter')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('1')
    await page.keyboard.press('Enter')
    await expect(buildEstimate).toBeFocused()
    await expect(requests).toHaveText(
      'Requests: 4. Last: "1", previous value 1.',
    )
  })

  test('rejected draft text: untouched Tab on the reopened text proposes it again and leaves the grid', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=${encodeURIComponent('data-grid/rejected-edit')}`,
    )
    const grid = page.getByRole('grid', { name: 'Estimates with validation' })
    const buildEstimate = grid
      .getByRole('row')
      .filter({ has: page.getByRole('rowheader', { name: 'Build' }) })
      .getByRole('gridcell')
    const editor = grid.getByRole('textbox')
    const requests = page.getByText(/Requests: \d/)
    await buildEstimate.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.type('12')
    await page.keyboard.press('Enter')
    await expect(requests).toHaveText(
      'Requests: 1. Last: "12", previous value 3.',
    )
    await page.keyboard.press('Enter')
    await expect(editor).toHaveValue('12')
    await page.keyboard.press('Tab')
    await expect(editor).toHaveCount(0)
    await expect(grid.locator(':focus')).toHaveCount(0)
    await expect(requests).toHaveText(
      'Requests: 2. Last: "12", previous value 3.',
    )
  })

  test('navigation keys: Tab entry and exit, arrows at every boundary, Home, End, Ctrl+Home, Ctrl+End', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, before, after } = await openReference(page, playgroundUrl)

    await before.focus()
    await page.keyboard.press('Tab')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(before).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()

    // First row, first cell: ArrowUp and ArrowLeft stay.
    await page.keyboard.press('ArrowUp')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(gridCell(grid, 'Design', 'Owner')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()
    await page.keyboard.press('End')
    await expect(gridCell(grid, 'Design', 'Estimate')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(gridCell(grid, 'Design', 'Estimate')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()

    // Last row and last cell: ArrowDown and ArrowRight stay.
    await page.keyboard.press('Control+End')
    await expect(gridCell(grid, 'Test', 'Estimate')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(gridCell(grid, 'Test', 'Estimate')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(gridCell(grid, 'Test', 'Estimate')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(gridCell(grid, 'Build', 'Estimate')).toBeFocused()
    await page.keyboard.press('Control+Home')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()
    await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)

    // Tab and Shift+Tab leave; re-entry from either side lands on the
    // remembered read-only row header.
    await page.keyboard.press('ArrowDown')
    await expect(gridCell(grid, 'Build', 'Task')).toBeFocused()
    await expect(gridCell(grid, 'Build', 'Task')).toHaveAttribute(
      'aria-readonly',
      'true',
    )
    await page.keyboard.press('Tab')
    await expect(after).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(gridCell(grid, 'Build', 'Task')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(before).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(gridCell(grid, 'Build', 'Task')).toBeFocused()
  })

  test('RTL: arrows follow the physical neighbor, Home and End follow reading order, and the editor keeps its caret keys', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=${encodeURIComponent('data-grid/rtl')}`,
    )
    const grid = page.getByRole('grid', { name: 'Sprint tasks' })
    const row = grid.getByRole('row').nth(2)
    const task = row.getByRole('rowheader')
    const owner = row.getByRole('gridcell').nth(0)
    const estimate = row.getByRole('gridcell').nth(1)

    await task.click()
    await expect(task).toBeFocused()
    // The row header is the rightmost cell: ArrowRight is the boundary.
    await page.keyboard.press('ArrowRight')
    await expect(task).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(owner).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(estimate).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(estimate).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(owner).toBeFocused()
    await page.keyboard.press('Home')
    await expect(task).toBeFocused()
    await page.keyboard.press('End')
    await expect(estimate).toBeFocused()

    await page.keyboard.press('Enter')
    const editor = grid.getByRole('textbox')
    await expect(editor).toBeFocused()
    await page.keyboard.type('12')
    for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      await page.keyboard.press(key)
      await expect(editor).toBeFocused()
    }
    await expect(editor).toHaveValue('12')
    await page.keyboard.press('Escape')
    await expect(estimate).toBeFocused()
    await expect(estimate).toHaveText('3')
  })

  test('unhandled keys and Meta chords leave the active cell and are not default-prevented', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, before, requests } = await openReference(page, playgroundUrl)
    const buildOwner = gridCell(grid, 'Build', 'Owner')
    await before.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    await expect(buildOwner).toBeFocused()
    await recordKeydowns(page)

    const keys = [
      'Meta+Home',
      'Meta+End',
      'Meta+ArrowUp',
      'Meta+ArrowDown',
      'Space',
      'x',
      'Delete',
      'Backspace',
      'Escape',
      'Shift+ArrowUp',
      'Shift+ArrowDown',
      'Shift+ArrowLeft',
      'Shift+ArrowRight',
    ]
    for (const key of keys) {
      await buildOwner.focus()
      await page.keyboard.press(key)
      await expect(buildOwner, key).toBeFocused()
      await expect(grid.getByRole('textbox'), key).toHaveCount(0)
      await expect(buildOwner, key).toHaveText('Ben')
      const pressed = (await takeKeydowns(page)).filter(
        ({ key: name }) => !['Meta', 'Shift'].includes(name),
      )
      expect(pressed, key).toHaveLength(1)
      expect(pressed[0]?.prevented, key).toBe(false)
    }
    await expect(requests).toHaveText('[]')
  })

  test('Enter and F2 open the editor only on editable cells, with the whole draft selected', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, before, requests } = await openReference(page, playgroundUrl)
    const editor = grid.getByRole('textbox')
    await before.focus()
    await page.keyboard.press('Tab')
    for (const column of ['Task', 'Owner']) {
      const cell = gridCell(grid, 'Design', column)
      await cell.focus()
      for (const key of ['Enter', 'F2']) {
        await page.keyboard.press(key)
        await expect(cell, `${key} on ${column}`).toBeFocused()
        await expect(editor).toHaveCount(0)
      }
    }
    const estimate = gridCell(grid, 'Design', 'Estimate')
    for (const key of ['Enter', 'F2']) {
      await estimate.focus()
      await page.keyboard.press(key)
      await expect(editor).toBeFocused()
      await expect(editor).toHaveAccessibleName('Estimate, Design')
      await expect(editor).toHaveAttribute('inputmode', 'numeric')
      expect(
        await editor.evaluate((input: HTMLInputElement) => [
          input.selectionStart,
          input.selectionEnd,
        ]),
      ).toEqual([0, 1])
      // While editing, the editor is the only Tab stop.
      await expect(grid.locator('[tabindex="0"]')).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(estimate).toBeFocused()
    }
    await expect(requests).toHaveText('[]')
  })

  test('editOnType: typing without delay replaces the text, Escape restores it, Enter proposes once @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const grid = await openLockedRows(page, playgroundUrl)
    const estimate = gridCell(grid, 'Build', 'Estimate')
    const editor = grid.getByRole('textbox')
    await page.keyboard.press('End')

    // Design is done, so its estimate is read-only.
    const locked = gridCell(grid, 'Design', 'Estimate')
    await expect(locked).toBeFocused()
    await page.keyboard.type('9')
    await page.keyboard.press('Delete')
    await expect(locked).toBeFocused()
    await expect(locked).toHaveText('2 days')

    await page.keyboard.press('ArrowDown')
    await expect(estimate).toBeFocused()
    await page.keyboard.type('hello')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('hello')
    await expect(editor).toHaveAccessibleName('Estimate, Build')
    await expectNoAxeViolations(page, { include: '[role="grid"]' })
    await page.keyboard.press('Escape')
    await expect(estimate).toBeFocused()
    await expect(estimate).toHaveText('3 days')

    // Chords and Space stay with the browser and the app.
    for (const key of ['Control+c', 'Alt+x', 'Space', 'Shift+Delete']) {
      await page.keyboard.press(key)
      await expect(estimate, key).toBeFocused()
      await expect(editor, key).toHaveCount(0)
    }

    await page.keyboard.type('12')
    await page.keyboard.press('Enter')
    await expect(estimate).toBeFocused()
    await expect(estimate).toHaveText('12 days')

    // Enter still opens the current text, wholly selected.
    await page.keyboard.press('Enter')
    await page.keyboard.type('4')
    await page.keyboard.press('Tab')
    await expect(estimate).toHaveText('4 days')
    await expect(editor).toHaveCount(0)
  })

  test('editOnType: Delete and Backspace open an empty editor @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const grid = await openLockedRows(page, playgroundUrl)
    const estimate = gridCell(grid, 'Build', 'Estimate')
    const editor = grid.getByRole('textbox')
    await page.keyboard.press('End')
    await page.keyboard.press('ArrowDown')
    for (const key of ['Delete', 'Backspace']) {
      await expect(estimate, key).toBeFocused()
      await page.keyboard.press(key)
      await expect(editor, key).toBeFocused()
      await expect(editor, key).toHaveValue('')
      await page.keyboard.press('Escape')
      await expect(estimate, key).toHaveText('3 days')
    }
    await page.keyboard.press('Delete')
    await page.keyboard.type('7')
    await page.keyboard.press('Enter')
    await expect(estimate).toHaveText('7 days')
  })

  test('editOnType: an input method composes in the editor from its first key', async ({
    page,
    playgroundUrl,
  }) => {
    const grid = await openLockedRows(page, playgroundUrl)
    const estimate = gridCell(grid, 'Build', 'Estimate')
    const editor = grid.getByRole('textbox')
    await page.keyboard.press('End')
    await page.keyboard.press('ArrowDown')
    await expect(estimate).toBeFocused()

    // The key an input method takes, then the composition it starts.
    const ime = await page.context().newCDPSession(page)
    await ime.send('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      key: 'Process',
      code: 'KeyK',
      windowsVirtualKeyCode: 229,
    })
    await ime.send('Input.imeSetComposition', {
      text: '8',
      selectionStart: 1,
      selectionEnd: 1,
    })
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('8')
    await page.keyboard.press('Enter')
    await expect(editor).toBeFocused()
    await ime.send('Input.insertText', { text: '8' })
    await expect(editor).toHaveValue('8')
    await page.keyboard.press('Enter')
    await expect(estimate).toBeFocused()
    await expect(estimate).toHaveText('8 days')
  })

  test('IME: composing Enter and Escape belong to the IME; the next Enter proposes once', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, before, requests } = await openReference(page, playgroundUrl)
    const estimate = gridCell(grid, 'Build', 'Estimate')
    const editor = grid.getByRole('textbox')
    await before.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(editor).toBeFocused()

    const ime = await page.context().newCDPSession(page)
    await ime.send('Input.imeSetComposition', {
      text: '7',
      selectionStart: 1,
      selectionEnd: 1,
    })
    await page.keyboard.press('Enter')
    await expect(editor).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(editor).toBeFocused()
    await expect(requests).toHaveText('[]')
    await ime.send('Input.insertText', { text: '7' })
    await expect(editor).toHaveValue('7')

    await page.keyboard.press('Enter')
    await expect(estimate).toBeFocused()
    expect(JSON.parse(await requests.innerText())).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        draftText: '7',
      },
    ])

    // A second composition, then an ordinary Escape, discards.
    await page.keyboard.press('Enter')
    await ime.send('Input.imeSetComposition', {
      text: '9',
      selectionStart: 1,
      selectionEnd: 1,
    })
    await page.keyboard.press('Escape')
    await expect(editor).toBeFocused()
    await ime.send('Input.insertText', { text: '9' })
    await page.keyboard.press('Escape')
    await expect(estimate).toBeFocused()
    expect(JSON.parse(await requests.innerText())).toHaveLength(1)
  })

  test('Page Up and Page Down in a scrolled grid viewport, also clipped by the document viewport', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPagingFixtures(page, playgroundUrl)
    const grid = page.getByRole('grid', { name: 'Backlog' })
    const entry = (index: number) =>
      grid.getByRole('rowheader', {
        name: `Entry ${String(index)}`,
        exact: true,
      })

    await entry(1).click()
    await expect(entry(1)).toBeFocused()
    await page.getByTestId('data-grid-scroller').evaluate((scroller) => {
      scroller.scrollIntoView({ block: 'start' })
    })
    let index = 1
    const unclipped = await fullyVisibleRows(grid)
    expect(unclipped).toBeGreaterThan(2)
    while (index < 40) {
      const step = Math.max(1, (await fullyVisibleRows(grid)) - 1)
      await page.keyboard.press('PageDown')
      index = Math.min(40, index + step)
      await expect(entry(index)).toBeFocused()
      await expect(entry(index)).toBeInViewport({ ratio: 0.9 })
    }
    await page.keyboard.press('PageDown')
    await expect(entry(40)).toBeFocused()
    while (index > 1) {
      const step = Math.max(1, (await fullyVisibleRows(grid)) - 1)
      await page.keyboard.press('PageUp')
      index = Math.max(1, index - step)
      await expect(entry(index)).toBeFocused()
      await expect(entry(index)).toBeInViewport({ ratio: 0.9 })
    }
    await page.keyboard.press('PageUp')
    await expect(entry(1)).toBeFocused()

    // The document viewport cuts the scroll container: fewer rows count.
    await page.evaluate(() => {
      const scroller = document.querySelector(
        '[data-testid="data-grid-scroller"]',
      )
      if (!scroller) throw new Error('missing scroller')
      window.scrollBy(
        0,
        scroller.getBoundingClientRect().top - (window.innerHeight - 110),
      )
    })
    const clipped = await fullyVisibleRows(grid)
    expect(clipped).toBeLessThan(unclipped)
    await page.keyboard.press('PageDown')
    await expect(entry(1 + Math.max(1, clipped - 1))).toBeFocused()
    await expect(entry(1 + Math.max(1, clipped - 1))).toBeInViewport({
      ratio: 0.9,
    })
  })

  test('Page keys on a page-scrolled grid and with rows taller than the viewport', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPagingFixtures(page, playgroundUrl)
    const grid = page.getByTestId('data-grid-page')
    const entry = (index: number) =>
      grid.getByRole('rowheader', {
        name: `Entry ${String(index)}`,
        exact: true,
      })

    await entry(1).click()
    await grid.evaluate((table) => {
      table.scrollIntoView({ block: 'start' })
    })
    expect(await fullyVisibleRows(grid)).toBeGreaterThan(2)
    let index = 1
    while (index < 40) {
      const step = Math.max(1, (await fullyVisibleRows(grid)) - 1)
      await page.keyboard.press('PageDown')
      index = Math.min(40, index + step)
      await expect(entry(index)).toBeFocused()
      await expect(entry(index)).toBeInViewport({ ratio: 0.9 })
    }
    await page.keyboard.press('Control+Home')
    await expect(entry(1)).toBeFocused()
    await expect(entry(1)).toBeInViewport()
    await page.keyboard.press('Control+End')
    await expect(
      grid.getByRole('row').last().getByRole('gridcell'),
    ).toBeFocused()
    await expect(
      grid.getByRole('row').last().getByRole('gridcell'),
    ).toBeInViewport()

    // No row fits: every press still moves one row until the boundary.
    const tall = page.getByRole('grid', { name: 'Tall notes' })
    const tallEntry = (n: number) =>
      tall.getByRole('rowheader', { name: `Entry ${String(n)}`, exact: true })
    await tallEntry(1).click()
    await expect(tallEntry(1)).toBeFocused()
    for (const n of [2, 3, 4, 4]) {
      await page.keyboard.press('PageDown')
      await expect(tallEntry(n)).toBeFocused()
      await expect(tallEntry(n)).toBeInViewport()
    }
    for (const n of [3, 2, 1, 1]) {
      await page.keyboard.press('PageUp')
      await expect(tallEntry(n)).toBeFocused()
      await expect(tallEntry(n)).toBeInViewport()
    }
  })

  test('Page keys count only rows inside an independently scrolling body', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPagingFixtures(page, playgroundUrl)
    await page.addStyleTag({
      content:
        'html { overflow: hidden; } body { block-size: 300px; overflow: auto; margin: 0; }',
    })
    const grid = page.getByTestId('data-grid-page')
    const entry = (index: number) =>
      grid.getByRole('rowheader', {
        name: `Entry ${String(index)}`,
        exact: true,
      })
    await entry(1).click()
    await grid.evaluate((table) => {
      table.scrollIntoView({ block: 'start' })
    })
    const count = await fullyVisibleRows(grid)
    const viewportRows = await grid.evaluate(
      (table) =>
        [...table.querySelectorAll('tbody tr')].filter((row) => {
          const rect = row.getBoundingClientRect()
          return rect.top >= 0 && rect.bottom <= window.innerHeight
        }).length,
    )
    expect(count).toBeGreaterThan(2)
    expect(count).toBeLessThan(viewportRows)
    await page.keyboard.press('PageDown')
    await expect(entry(1 + count - 1)).toBeFocused()
    await expect(entry(1 + count - 1)).toBeInViewport({ ratio: 0.9 })
  })

  test('draft invalidation while editing: insert and reorder keep the draft; removal and value changes discard', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, requests } = await openReference(page, playgroundUrl)
    const editor = grid.getByRole('textbox')
    // Keyboard entry: a click on the already active cell would open it (E2).
    const openBuildEstimate = async () => {
      await gridCell(grid, 'Build', 'Estimate').focus()
      await page.keyboard.press('Enter')
      await expect(editor).toBeFocused()
      await page.keyboard.type('7')
    }

    await openBuildEstimate()
    await page.keyboard.press('ArrowLeft')
    await update(page, 'insertAbove')
    await update(page, 'reverse')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('7')
    expect(
      await editor.evaluate((input: HTMLInputElement) => input.selectionStart),
    ).toBe(0)
    expect(await rowHeaders(grid)).toEqual(['Test', 'Build', 'Design', 'Plan'])
    await page.keyboard.press('Escape')
    await expect(gridCell(grid, 'Build', 'Estimate')).toBeFocused()
    await update(page, 'restore')

    // Removing the edited row: the next surviving row, same column.
    await openBuildEstimate()
    await update(page, 'removeBuild')
    await expect(editor).toHaveCount(0)
    await expect(gridCell(grid, 'Test', 'Estimate')).toBeFocused()
    await update(page, 'restore')

    // Removing the edited column: the previous surviving column.
    await openBuildEstimate()
    await update(page, 'removeEstimateColumn')
    await expect(editor).toHaveCount(0)
    await expect(gridCell(grid, 'Build', 'Owner')).toBeFocused()
    await update(page, 'restore')

    // An external change to the edited value discards and keeps cell focus.
    await openBuildEstimate()
    await update(page, 'changeBuildEstimate')
    await expect(editor).toHaveCount(0)
    await expect(gridCell(grid, 'Build', 'Estimate')).toBeFocused()
    await expect(gridCell(grid, 'Build', 'Estimate')).toHaveText('4')
    await update(page, 'restore')

    // Another field changes: kept with a value-only toDraftText, discarded
    // when toDraftText reads that field.
    await openBuildEstimate()
    await update(page, 'renameBuild')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('7')
    await page.keyboard.press('Escape')
    await update(page, 'restore')
    await page.evaluate(() => {
      ;(window as unknown as ReferenceHooks).__ghostDataGrid.setDraftReadsName(
        true,
      )
    })
    await openBuildEstimate()
    await update(page, 'renameBuild')
    await expect(editor).toHaveCount(0)
    await expect(gridCell(grid, 'Build*', 'Estimate')).toBeFocused()
    await expect(requests).toHaveText('[]')
  })

  test('recovery: removed row, column, both, replaced axes, empty grid, and repopulation', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, before, after } = await openReference(page, playgroundUrl)
    const focusBuildOwner = async () => {
      await gridCell(grid, 'Build', 'Owner').click()
      await expect(gridCell(grid, 'Build', 'Owner')).toBeFocused()
    }

    await focusBuildOwner()
    await update(page, 'removeBuild')
    await expect(gridCell(grid, 'Test', 'Owner')).toBeFocused()
    await update(page, 'restore')
    await focusBuildOwner()
    await update(page, 'removeOwnerColumn')
    await expect(
      grid.getByRole('row').filter({ hasText: 'Build' }).getByRole('gridcell'),
    ).toBeFocused()
    await update(page, 'restore')
    await focusBuildOwner()
    await update(page, 'removeBuildAndOwner')
    await expect(
      grid.getByRole('row').filter({ hasText: 'Test' }).getByRole('gridcell'),
    ).toBeFocused()
    await update(page, 'restore')

    // Every row ID replaced: the first new row, same column.
    await focusBuildOwner()
    await update(page, 'replaceRows')
    await expect(gridCell(grid, 'Ship', 'Owner')).toBeFocused()
    // Every column ID replaced: the first new column, same row.
    await update(page, 'replaceColumns')
    await expect(gridCell(grid, 'Ship', 'Task')).toBeFocused()
    await update(page, 'restore')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()

    // Emptying focuses the named empty grid; Tab leaves it.
    await update(page, 'emptyRows')
    await expect(grid).toBeFocused()
    await expect(grid).toHaveAccessibleDescription('No tasks.')
    await expectNoAxeViolations(page, { include: '[role="grid"]' })
    await page.keyboard.press('Tab')
    await expect(after).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(grid).toBeFocused()
    // Repopulating moves focus to the first body cell, the only Tab stop.
    await update(page, 'restore')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()
    await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)

    // With focus outside, updates leave focus and change the re-entry target.
    await focusBuildOwner()
    await before.focus()
    await update(page, 'removeBuildAndOwner')
    await expect(before).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(
      grid.getByRole('row').filter({ hasText: 'Test' }).getByRole('gridcell'),
    ).toBeFocused()
    await before.focus()
    await update(page, 'emptyRows')
    await expect(before).toBeFocused()
    await update(page, 'restore')
    await expect(before).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()
  })

  test('pointer: click activates any cell, a second press edits, outside presses discard, canceled presses do nothing', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, before, after, requests } = await openReference(
      page,
      playgroundUrl,
    )
    const editor = grid.getByRole('textbox')
    const buildEstimate = gridCell(grid, 'Build', 'Estimate')

    await buildEstimate.click()
    await expect(buildEstimate).toBeFocused()
    await expect(editor).toHaveCount(0)
    await page.keyboard.press('ArrowLeft')
    await expect(gridCell(grid, 'Build', 'Owner')).toBeFocused()
    await gridCell(grid, 'Test', 'Task').click()
    await expect(gridCell(grid, 'Test', 'Task')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(gridCell(grid, 'Test', 'Owner')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(after).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(gridCell(grid, 'Test', 'Owner')).toBeFocused()

    // A press released outside the cell does not activate it.
    const designOwner = await gridCell(grid, 'Design', 'Owner').boundingBox()
    const beforeBox = await before.boundingBox()
    if (!designOwner || !beforeBox) throw new Error('missing boxes')
    await page.mouse.move(designOwner.x + 4, designOwner.y + 4)
    await page.mouse.down()
    await page.mouse.move(beforeBox.x + 4, beforeBox.y + 4)
    await page.mouse.up()
    await expect(gridCell(grid, 'Test', 'Owner')).toBeFocused()

    // E2: a press on the active, focused editable cell opens its editor.
    await buildEstimate.click()
    await buildEstimate.click()
    await expect(editor).toBeFocused()
    await page.keyboard.type('6')
    // E5: a press on another cell discards and activates that cell.
    await gridCell(grid, 'Design', 'Owner').click()
    await expect(gridCell(grid, 'Design', 'Owner')).toBeFocused()
    await expect(editor).toHaveCount(0)
    await expect(buildEstimate).toHaveText('3')
    // A double-click opens the editor too.
    await gridCell(grid, 'Test', 'Estimate').dblclick()
    await expect(editor).toBeFocused()
    await expect(editor).toHaveValue('5')
    await page.keyboard.press('Escape')
    await expect(requests).toHaveText('[]')

    // focusCell from a button moves real focus to the cell.
    await page.getByRole('button', { name: 'Go to Test estimate' }).click()
    await expect(gridCell(grid, 'Test', 'Estimate')).toBeFocused()
  })

  test(
    'pointer: selecting draft text with a drag that ends on the cell padding keeps the editor',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { grid, requests } = await openReference(page, playgroundUrl)
      const editor = grid.getByRole('textbox')
      const buildEstimate = gridCell(grid, 'Build', 'Estimate')
      await buildEstimate.dblclick()
      await expect(editor).toBeFocused()
      await page.keyboard.type('678')

      const input = await editor.boundingBox()
      const box = await buildEstimate.boundingBox()
      if (!input || !box) throw new Error('missing boxes')
      // The padding must be wide enough to release on, or this proves nothing.
      expect(input.x - box.x).toBeGreaterThan(2)
      const middle = input.y + input.height / 2
      await page.mouse.move(input.x + input.width - 2, middle)
      await page.mouse.down()
      await page.mouse.move(input.x + 4, middle)
      await page.mouse.move(box.x + 2, middle)
      await page.mouse.up()

      await expect(editor).toBeFocused()
      await expect(editor).toHaveValue('678')
      await page.keyboard.type('9')
      await page.keyboard.press('Enter')
      await expect(requests).toContainText('"draftText":"9"')
    },
  )

  test(
    'canceled Tab: the editor proposes, closes and returns focus to its cell',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { grid, requests } = await openReference(page, playgroundUrl)
      const editor = grid.getByRole('textbox')
      const buildEstimate = gridCell(grid, 'Build', 'Estimate')
      await buildEstimate.dblclick()
      await expect(editor).toBeFocused()
      await page.keyboard.type('8')

      // What a focus trap does when the editor is its only Tab stop.
      await page.evaluate(() => {
        document.addEventListener(
          'keydown',
          (event) => {
            if (event.key === 'Tab') event.preventDefault()
          },
          { capture: true },
        )
      })
      await page.keyboard.press('Tab')
      await expect(buildEstimate).toBeFocused()
      await expect(editor).toHaveCount(0)
      await expect(requests).toContainText('"draftText":"8"')

      // The cell takes keys again.
      await page.keyboard.press('Enter')
      await expect(editor).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(buildEstimate).toBeFocused()
    },
  )

  test(
    'dialog: Tab from the last stop and Shift+Tab from the first propose the draft once',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const { requests } = await openReference(page, playgroundUrl)
      await page.getByTestId('data-grid-dialog-trigger').click()
      const dialog = page.getByRole('dialog', { name: 'Dialog estimates' })
      const close = dialog.getByRole('button', { name: 'Close' })
      const editor = dialog.getByRole('textbox')
      const estimate = gridCell(dialog.getByRole('grid'), 'Build', 'Estimate')

      await estimate.dblclick()
      await expect(editor).toBeFocused()
      await page.keyboard.type('8')
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()
      await expect(editor).toHaveCount(0)
      await expect(requests).toHaveText(/^\[[^[\]]*"draftText":"8"\}\]$/)

      // With Close first, the grid is the dialog's last stop.
      await dialog.evaluate((element) => {
        const button = element.querySelector('button')
        if (button) element.prepend(button)
      })
      await estimate.dblclick()
      await expect(editor).toBeFocused()
      await page.keyboard.type('9')
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()
      await expect(editor).toHaveCount(0)
      await expect(requests).toHaveText(
        /^\[[^[\]]*"draftText":"8"\},[^[\]]*"draftText":"9"\}\]$/,
      )
    },
  )

  test('Escape in the editor leaves an enclosing dialog open; Escape in navigation closes it', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'DataGrid')
    const trigger = page.getByTestId('data-grid-dialog-trigger')
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Dialog estimates' })
    await expect(dialog).toBeVisible()
    const grid = dialog.getByRole('grid', { name: 'Dialog estimates' })
    const estimate = gridCell(grid, 'Build', 'Estimate')
    await estimate.click()
    await page.keyboard.press('Enter')
    await page.keyboard.type('9')
    await page.keyboard.press('Escape')
    await expect(estimate).toBeFocused()
    await expect(estimate).toHaveText('3')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('saves for one cell settle in proposal order', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    const grid = await openEstimateEditor(page, playgroundUrl)
    await page.clock.pauseAt(Date.now() + 60_000)
    const buildEstimate = gridCell(grid, 'Build', 'Estimate')
    const propose = async (text: string) => {
      await page.keyboard.press('Enter')
      await page.keyboard.type(text)
      await page.keyboard.press('Enter')
    }
    await buildEstimate.click()
    await propose('8')
    // Ignored: the cell is locked until the first save settles.
    await propose('30')
    await expect(buildEstimate).toHaveText('3, saving 8')
    await page.clock.runFor(60)
    await expect(page.getByText('Last saved: Build: 8 days')).toBeVisible()
    await expect(buildEstimate).not.toHaveAttribute('data-invalid', 'true')

    // Accepted, then rejected: the saved value and the newer error show.
    await propose('30')
    await page.clock.runFor(60)
    await expect(buildEstimate).toHaveAccessibleDescription(
      'Build estimate not saved: a task can take at most 20 days.',
    )
    await expect(buildEstimate).toContainText('8')
    await expect(buildEstimate).toBeFocused()

    // Accepted again: the newer value wins and the error clears.
    await propose('10')
    await page.clock.runFor(60)
    await expect(page.getByText('Last saved: Build: 10 days')).toBeVisible()
    await expect(buildEstimate).toHaveText('10')
    await expect(buildEstimate).not.toHaveAttribute('data-invalid', 'true')
  })

  test('a pending save locks its cell only, and never touches a newer draft', async ({
    page,
    playgroundUrl,
  }) => {
    // Saves wait 50 ms on a fake clock, so each step runs while they are held.
    await page.clock.install()
    const grid = await openEstimateEditor(page, playgroundUrl)
    await page.clock.pauseAt(Date.now() + 60_000)
    const buildEstimate = gridCell(grid, 'Build', 'Estimate')
    const testEstimate = gridCell(grid, 'Test', 'Estimate')
    const designEstimate = gridCell(grid, 'Design', 'Estimate')
    const editor = grid.getByRole('textbox')

    await buildEstimate.click()
    await page.keyboard.press('Enter')
    await page.keyboard.type('8')
    await page.keyboard.press('Enter')
    await expect(buildEstimate).toBeFocused()
    await expect(buildEstimate).toHaveText('3, saving 8')
    await expect(buildEstimate).toHaveAttribute('aria-readonly', 'true')

    // Every way into the editor is closed on the pending cell, so there is no
    // newer draft for the save to discard.
    await page.keyboard.press('Enter')
    await expect(editor).toHaveCount(0)
    await page.keyboard.press('F2')
    await expect(editor).toHaveCount(0)
    await buildEstimate.click()
    await expect(editor).toHaveCount(0)
    await expect(buildEstimate).toBeFocused()

    // Another row stays editable. The save resolves and reorders the rows
    // around the open draft.
    await page.keyboard.press('ArrowDown')
    await expect(testEstimate).toBeFocused()
    await expect(testEstimate).not.toHaveAttribute('aria-readonly', 'true')
    await page.keyboard.press('Enter')
    await page.keyboard.type('30')
    await page.clock.runFor(60)
    await expect(page.getByText('Last saved: Build: 8 days')).toBeVisible()
    expect(await rowHeaders(grid)).toEqual(['Design', 'Test', 'Build'])
    await expect(buildEstimate).toHaveText('8')
    await expect(buildEstimate).not.toHaveAttribute('aria-readonly', 'true')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveAccessibleName('Estimate, Test')
    await expect(editor).toHaveValue('30')

    // Reject this one while a third row holds a newer draft.
    await page.keyboard.press('Enter')
    await expect(testEstimate).toHaveText('5, saving 30')
    await designEstimate.click()
    await page.keyboard.press('Enter')
    await page.keyboard.type('6')
    await page.clock.runFor(60)
    const message = 'Test estimate not saved: a task can take at most 20 days.'
    await expect(testEstimate).toHaveAccessibleDescription(message)
    await expect(testEstimate).toContainText('5')
    await expect(designEstimate).not.toHaveAttribute('data-invalid', 'true')
    await expect(buildEstimate).not.toHaveAttribute('data-invalid', 'true')
    await expect(editor).toBeFocused()
    await expect(editor).toHaveAccessibleName('Estimate, Design')
    await expect(editor).toHaveValue('6')

    // Two saves in flight at once both land, and the rejected cell can retry.
    await page.keyboard.press('Enter')
    await testEstimate.click()
    await page.keyboard.press('Enter')
    await page.keyboard.type('7')
    await page.keyboard.press('Enter')
    await expect(testEstimate).not.toHaveAttribute('data-invalid', 'true')
    await page.clock.runFor(60)
    await expect(page.getByText('Last saved: Test: 7 days')).toBeVisible()
    expect(await rowHeaders(grid)).toEqual(['Design', 'Test', 'Build'])
    await expect(designEstimate).toHaveText('6')
    await expect(testEstimate).toHaveText('7')
    await expect(testEstimate).toBeFocused()
    await page.clock.resume()
    await expectNoAxeViolations(page, { include: '[role="grid"]' })
  })
})

test.describe('GhostDataGrid touch @component:GhostDataGrid', () => {
  test.use({ hasTouch: true })

  test('first tap focuses, second tap edits, a tap elsewhere discards and focuses that cell', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, requests } = await openReference(page, playgroundUrl)
    const editor = grid.getByRole('textbox')
    const buildEstimate = gridCell(grid, 'Build', 'Estimate')
    await buildEstimate.tap()
    await expect(buildEstimate).toBeFocused()
    await expect(editor).toHaveCount(0)
    await buildEstimate.tap()
    await expect(editor).toBeFocused()
    await gridCell(grid, 'Design', 'Task').tap()
    await expect(gridCell(grid, 'Design', 'Task')).toBeFocused()
    await expect(editor).toHaveCount(0)
    await expect(requests).toHaveText('[]')
  })
})
