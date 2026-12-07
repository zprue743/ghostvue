import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import {
  expect,
  gotoPlayground,
  playgroundTest as test,
} from '../support/playground'

/*
 * GhostScheduler keyboard, focus, editor and announcement evidence
 * (docs/components/scheduler-spec.md, "Test plan", browser tests for the
 * timeline, agenda and Reschedule delivery). Every case presses the
 * documented keys and asserts real focus with `toBeFocused()` and ARIA
 * state. The team calendar example saves after 400 ms and accepts or, as a
 * room booking, rejects an overlapping move; the clock-change week accepts
 * at once.
 */

type ExampleId =
  | 'scheduler/team-calendar'
  | 'scheduler/clock-change-week'
  | 'scheduler/read-only-day'

async function openExample(
  page: Page,
  playgroundUrl: string,
  id: ExampleId,
): Promise<Locator> {
  return waitForExamplePreview(page, playgroundUrl, id)
}

const row = (scope: Locator, id: string) =>
  scope.locator(`[data-part="row"][data-event-id="${id}"]`)
const item = (scope: Locator, id: string) =>
  scope.locator(`[data-part="item"][data-event-id="${id}"]`)
const editor = (page: Page) => page.getByRole('dialog')
const dateField = (page: Page) =>
  editor(page).getByRole('textbox', { name: 'Date' })
const timeField = (page: Page) => editor(page).getByLabel('Start time')
const saveButton = (page: Page) =>
  editor(page).locator('[data-scheduler-part="save"]')
const cancelButton = (page: Page) =>
  editor(page).locator('[data-scheduler-part="cancel"]')
const editorStatus = (page: Page) =>
  editor(page).locator('[data-part="status"]')
const rootStatus = (scope: Locator) =>
  scope.locator('[data-ghost-scheduler] > [data-part="status"]')

async function replaceText(page: Page, text: string): Promise<void> {
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type(text)
}

test.describe('GhostScheduler @component:GhostScheduler', () => {
  test('timeline keys: Tab entry and exit, arrows, Home, End, Ctrl+Home, Ctrl+End, Page keys', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/team-calendar',
    )
    const grid = preview.getByRole('grid', { name: 'Tuesday meetings' })
    await expect(grid).toBeVisible()
    await expect(grid).toHaveAccessibleDescription(
      'Times in Central Time (America/Chicago)',
    )
    const timeline = preview.getByRole('button', { name: 'Timeline' })
    await timeline.focus()
    await page.keyboard.press('Tab')
    await expect(row(grid, 'workshop')).toBeFocused()
    await expect(row(grid, 'workshop')).toHaveAccessibleName(
      'Workshop Room 4 9:00 AM to 10:00 AM, 1 hour',
    )
    await expect(row(grid, 'workshop')).toHaveAccessibleDescription(
      'Overlaps Standup',
    )
    await page.keyboard.press('ArrowUp')
    await expect(row(grid, 'workshop')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(row(grid, 'standup')).toBeFocused()
    await page.keyboard.press('End')
    await expect(row(grid, 'call')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(row(grid, 'call')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(row(grid, 'workshop')).toBeFocused()
    await page.keyboard.press('Control+End')
    await expect(row(grid, 'call')).toBeFocused()
    await page.keyboard.press('Control+Home')
    await expect(row(grid, 'workshop')).toBeFocused()
    // The timeline shows eight elapsed hours (384 px at 48 px per hour).
    await page.keyboard.press('PageDown')
    await expect(row(grid, 'call')).toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(row(grid, 'workshop')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(row(grid, 'review')).toBeFocused()
    // One Tab stop: Shift+Tab leaves, Tab returns to the remembered row.
    await page.keyboard.press('Shift+Tab')
    await expect(row(grid, 'review')).not.toBeFocused()
    await expect(timeline).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(row(grid, 'review')).toBeFocused()
    await expect(grid.locator('[data-part="row"][tabindex="0"]')).toHaveCount(1)
    await page.keyboard.press('Tab')
    await expect(row(grid, 'review')).not.toBeFocused()
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
  })

  test('Enter and F2 open Reschedule on editable rows; Escape cancels and returns focus to the row', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/team-calendar',
    )
    const grid = preview.getByRole('grid', { name: 'Tuesday meetings' })
    await row(grid, 'lunch').focus()
    await page.keyboard.press('Enter')
    await expect(editor(page)).toHaveCount(0)
    await page.keyboard.press('ArrowUp')
    await expect(row(grid, 'review')).toBeFocused()
    await page.keyboard.press('F2')
    await expect(editor(page)).toBeVisible()
    await expect(editor(page)).toHaveAccessibleName('Reschedule Design review')
    await expect(editor(page)).toHaveAccessibleDescription(
      'Currently Tuesday, June 8, 11:00 AM to 11:30 AM. 30 minutes. Times in Central Time (America/Chicago)',
    )
    await expect(dateField(page)).toBeFocused()
    await expect(dateField(page)).toHaveValue('2027-06-08')
    await expect(timeField(page)).toHaveValue('11:00 AM')
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })
    await page.keyboard.press('Escape')
    await expect(editor(page)).toHaveCount(0)
    await expect(row(grid, 'review')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect(editor(page)).toHaveAccessibleName('Reschedule Standup')
    await page.keyboard.press('Escape')
    await expect(row(grid, 'standup')).toBeFocused()
  })

  test('keyboard-only reschedule: the team calendar accepts an overlapping move and focus follows the row', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/team-calendar',
    )
    const grid = preview.getByRole('grid', { name: 'Tuesday meetings' })
    await row(grid, 'workshop').focus()
    await page.keyboard.press('Enter')
    await expect(dateField(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(timeField(page)).toBeFocused()
    await replaceText(page, '11:00 AM')
    await page.keyboard.press('Tab')
    await expect(saveButton(page)).toBeFocused()
    await expect(saveButton(page)).toHaveAccessibleDescription(
      'Ends 12:00 PM. 1 hour. Overlaps Design review.',
    )
    await page.keyboard.press('Enter')
    await expect(saveButton(page)).toHaveText('Rescheduling…')
    await expect(cancelButton(page)).toHaveText('Close')
    await expect(saveButton(page)).toBeFocused()
    await expect(editor(page)).toHaveCount(0)
    await expect(row(grid, 'workshop')).toBeFocused()
    await expect(rootStatus(preview)).toHaveText(
      'Workshop moved to 11:00 AM to 12:00 PM. Overlaps Design review.',
    )
    await expect(row(grid, 'workshop')).toHaveAccessibleName(
      'Workshop Room 4 11:00 AM to 12:00 PM, 1 hour',
    )
    // Display order follows the new start.
    await page.keyboard.press('ArrowUp')
    await expect(row(grid, 'review')).toBeFocused()
  })

  test('room booking rejects an overlapping move: the editor keeps the draft and focus, and Close leaves the request outstanding', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/team-calendar',
    )
    await preview.getByRole('button', { name: 'Room booking' }).click()
    const grid = preview.getByRole('grid', { name: 'Tuesday meetings' })
    await row(grid, 'workshop').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await replaceText(page, '11:00 AM')
    // Enter in Start time saves; the disabled field hands focus to Save.
    await page.keyboard.press('Enter')
    await expect(saveButton(page)).toBeFocused()
    const reason =
      'Room 4 is booked from 11:00 AM to 11:30 AM for Design review.'
    await expect(
      editor(page).locator('[data-scheduler-part="reschedule-error"]'),
    ).toContainText(reason)
    await expect(editorStatus(page)).toHaveText(reason)
    // Rejection never moves focus, and the draft is kept.
    await expect(saveButton(page)).toBeFocused()
    await expect(timeField(page)).toHaveValue('11:00 AM')
    await expect(row(grid, 'workshop')).toContainText('9:00 AM to 10:00 AM')
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })

    await page.keyboard.press('Shift+Tab')
    await expect(timeField(page)).toBeFocused()
    await replaceText(page, '2:00 PM')
    await page.keyboard.press('Enter')
    await expect(saveButton(page)).toHaveText('Rescheduling…')
    await page.keyboard.press('Escape')
    await expect(editor(page)).toHaveCount(0)
    await expect(row(grid, 'workshop')).toBeFocused()
    await expect(row(grid, 'workshop')).toHaveAttribute('data-pending', '')
    const late = 'Room 4 is booked from 2:00 PM to 2:45 PM for Planning call.'
    await expect(rootStatus(preview)).toHaveText(late)
    await expect(row(grid, 'workshop')).toHaveAttribute(
      'data-reschedule-error',
      '',
    )
    await expect(row(grid, 'workshop')).toHaveAccessibleDescription(
      `Overlaps Standup ${late}`,
    )
    await expect(row(grid, 'workshop')).toBeFocused()
    // Retry stays available; reopening shows the reason in the editor.
    await page.keyboard.press('Enter')
    await expect(
      editor(page).locator('[data-scheduler-part="reschedule-error"]'),
    ).toContainText(late)
    await page.keyboard.press('Escape')
    await expect(row(grid, 'workshop')).toBeFocused()
  })

  test('Space and the Select toggle select by ID in the playground reference; arrows never change selection', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlayground(page, playgroundUrl)
    const section = page.getByTestId('scheduler-reference')
    await section.scrollIntoViewIfNeeded()
    const grid = section.getByRole('grid', { name: 'GhostScheduler' })
    await expect(grid).toHaveAttribute('aria-multiselectable', 'true')
    await row(grid, 'workshop').focus()
    await page.keyboard.press('Space')
    await expect(row(grid, 'workshop')).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(row(grid, 'standup')).toBeFocused()
    await expect(row(grid, 'standup')).toHaveAttribute('aria-selected', 'false')
    await expect(row(grid, 'workshop')).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Space')
    await expect(row(grid, 'standup')).toHaveAttribute('aria-selected', 'true')
    await row(grid, 'workshop')
      .getByRole('button', { name: 'Select Workshop' })
      .click()
    await expect(row(grid, 'workshop')).toHaveAttribute(
      'aria-selected',
      'false',
    )
    await expect(row(grid, 'standup')).toHaveAttribute('aria-selected', 'true')
  })

  test('an empty grid that holds focus hands it to the first row when events appear, and the row keys work', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    await gotoPlayground(page, playgroundUrl)
    const section = page.getByTestId('scheduler-reference')
    await section.scrollIntoViewIfNeeded()
    const grid = section.getByRole('grid', { name: 'GhostScheduler' })
    await section.getByRole('button', { name: 'Clear scheduler' }).click()
    await expect(grid).toHaveAttribute('tabindex', '0')
    await expect(grid).toContainText('No appointments.')
    await section
      .getByRole('button', { name: 'Reset scheduler in 3 s' })
      .click()
    // Keyboard entry: the empty grid is the single Tab stop after the controls.
    await section
      .getByRole('button', { name: 'Reset scheduler in 3 s' })
      .focus()
    await page.keyboard.press('Tab')
    await expect(grid).toBeFocused()
    await page.clock.runFor(3000)
    await expect(row(grid, 'workshop')).toBeFocused()
    await expect(grid).not.toHaveAttribute('tabindex')
    await expect(row(grid, 'workshop')).toHaveAttribute('tabindex', '0')
    await page.keyboard.press('ArrowDown')
    await expect(row(grid, 'standup')).toBeFocused()
    await page.keyboard.press('Space')
    await expect(row(grid, 'standup')).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Enter')
    await expect(dateField(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(row(grid, 'standup')).toBeFocused()
  })

  test('agenda: Tab order through the region and Reschedule buttons, and a keyboard reschedule', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/team-calendar',
    )
    const agendaRadio = preview.getByRole('button', { name: 'Agenda' })
    await agendaRadio.click()
    const region = preview.getByRole('region', { name: 'Tuesday meetings' })
    await expect(region).toBeVisible()
    await expect(region.getByRole('heading', { level: 3 })).toHaveText(
      'Tuesday, June 8',
    )
    await agendaRadio.focus()
    await page.keyboard.press('Tab')
    await expect(region).toBeFocused()
    const workshop = region.getByRole('button', { name: 'Reschedule Workshop' })
    const standup = region.getByRole('button', { name: 'Reschedule Standup' })
    await page.keyboard.press('Tab')
    await expect(workshop).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(standup).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(workshop).toBeFocused()
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
    await page.keyboard.press('Enter')
    await expect(dateField(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await replaceText(page, '3:00 PM')
    await page.keyboard.press('Enter')
    await expect(editor(page)).toHaveCount(0)
    await expect(workshop).toBeFocused()
    await expect(rootStatus(preview)).toHaveText(
      'Workshop moved to 3:00 PM to 4:00 PM.',
    )
    await expect(item(region, 'workshop')).toContainText(
      '3:00 PM to 4:00 PM, 1 hour',
    )
  })

  test('repeated and skipped typed times: occurrence choice with arrow keys and Enter, and the gap explanation', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/clock-change-week',
    )
    const grid = preview.getByRole('grid', { name: 'Operations week' })
    await expect(grid).toHaveAccessibleDescription(
      'Times in Central Time (America/Chicago) Clocks go back 1 hour at 2:00 AM on Sunday, November 7 (UTC-5 to UTC-6).',
    )
    const backup = row(grid, 'backup')
    await backup.focus()
    await page.keyboard.press('Enter')
    const occurrence = editor(page).locator(
      '[data-scheduler-part="occurrence-field"]',
    )
    // The event's own repeated start keeps its occurrence.
    await expect(
      occurrence.getByRole('radio', { name: 'First 1:30 AM (UTC-5)' }),
    ).toBeChecked()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(timeField(page)).toBeFocused()
    await replaceText(page, '1:15 AM')
    await page.keyboard.press('Tab')
    const first = occurrence.getByRole('radio', {
      name: 'First 1:15 AM (UTC-5)',
    })
    const second = occurrence.getByRole('radio', {
      name: 'Second 1:15 AM (UTC-6)',
    })
    await expect(
      occurrence.getByRole('group', { name: 'Which 1:15 AM?' }),
    ).toBeVisible()
    await expect(first).not.toBeChecked()
    await expect(second).not.toBeChecked()
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })
    await saveButton(page).focus()
    await page.keyboard.press('Enter')
    await expect(occurrence.locator('[data-part="error"]')).toHaveText(
      'Choose which 1:15 AM.',
    )
    await expect(first).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(second).toBeFocused()
    await expect(second).toBeChecked()
    await page.keyboard.press('ArrowUp')
    await expect(first).toBeChecked()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(editor(page)).toHaveCount(0)
    await expect(backup).toBeFocused()
    await expect(rootStatus(preview)).toContainText('Backup moved to')
    await expect(rootStatus(preview)).toContainText('1:15 AM (UTC-6, second)')

    // A skipped time is explained at once and keeps the typed text.
    await row(grid, 'release').focus()
    await page.keyboard.press('Enter')
    await expect(dateField(page)).toBeFocused()
    await replaceText(page, '2027-03-14')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(timeField(page)).toBeFocused()
    await replaceText(page, '2:30 AM')
    await page.keyboard.press('Tab')
    const timeError = editor(page).locator(
      '[data-scheduler-part="time-field"] [data-part="error"]',
    )
    await expect(timeError).toHaveText(
      '2:30 AM does not occur on Sunday, March 14 in Central Time. Clocks go forward from 2:00 AM to 3:00 AM. Choose a time before 2:00 AM or from 3:00 AM.',
    )
    await expect(timeField(page)).toHaveAccessibleDescription(/does not occur/)
    await saveButton(page).focus()
    await page.keyboard.press('Enter')
    await expect(timeField(page)).toBeFocused()
    await expect(timeField(page)).toHaveValue('2:30 AM')
    await page.keyboard.press('Escape')
    await expect(editor(page)).toHaveCount(0)
    await expect(row(grid, 'release')).toBeFocused()
  })

  test('a display-zone switch keeps every position and rewrites the text', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/clock-change-week',
    )
    const grid = preview.getByRole('grid', { name: 'Operations week' })
    const offsets = () =>
      grid
        .locator('[data-part="row"][data-event-id]')
        .evaluateAll((rows) =>
          rows.map((element) =>
            (element as HTMLElement).style.getPropertyValue(
              '--ghost-scheduler-offset',
            ),
          ),
        )
    const before = await offsets()
    await expect(row(grid, 'release')).toContainText('10:00 AM to')
    await preview.getByRole('button', { name: 'London' }).click()
    await expect(grid).toHaveAccessibleDescription(/\(Europe\/London\)/)
    await expect(row(grid, 'release')).toContainText('3:00 PM to')
    expect(await offsets()).toEqual(before)
  })

  test('narrow agenda: no horizontal page scroll, 24 px targets, and an operable editor', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/team-calendar',
    )
    await preview.getByRole('button', { name: 'Agenda' }).click()
    const region = preview.getByRole('region', { name: 'Tuesday meetings' })
    await expect(region).toBeVisible()
    const noHorizontalScroll = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      )
    expect(await noHorizontalScroll()).toBe(true)
    for (const button of await region
      .locator('[data-part="reschedule-button"]')
      .all()) {
      const box = await button.boundingBox()
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(24)
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(24)
    }
    await region
      .getByRole('button', { name: 'Reschedule Design review' })
      .click()
    await expect(dateField(page)).toBeFocused()
    expect(await noHorizontalScroll()).toBe(true)
    await timeField(page).click()
    await replaceText(page, '4:00 PM')
    await saveButton(page).click()
    await expect(editor(page)).toHaveCount(0)
    await expect(rootStatus(preview)).toHaveText(
      'Design review moved to 4:00 PM to 4:30 PM.',
    )
  })

  test('read-only day: no Reschedule, read-only cells, and a described selected interval', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/read-only-day',
    )
    const grid = preview.getByRole('grid', { name: 'Tuesday, June 8' })
    await expect(grid).toHaveAccessibleDescription(
      'Times in Central Time (America/Chicago) Selected time: 10:30 AM to 11:00 AM.',
    )
    await expect(grid.getByRole('button')).toHaveCount(0)
    await expect(
      row(grid, 'workshop').locator('[data-part="time"]'),
    ).toHaveAttribute('aria-readonly', 'true')
    await expect(row(grid, 'workshop')).toHaveAccessibleDescription(
      'Overlaps Standup and Interview',
    )
    await row(grid, 'workshop').focus()
    await page.keyboard.press('Enter')
    await expect(editor(page)).toHaveCount(0)
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
  })
})
