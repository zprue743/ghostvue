import type { CDPSession, Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import {
  expect,
  gotoPlaygroundSection,
  playgroundTest as test,
} from '../support/playground'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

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
  | 'scheduler/overnight-shift'
  | 'scheduler/two-resources'
  | 'scheduler/read-only-day'
  | 'scheduler/resize-events'
  | 'scheduler/business-hours'
  | 'scheduler/new-appointment'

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
const outsideNote = (page: Page) =>
  editor(page).locator('[data-scheduler-part="draft-outside-range"]')
const editorStatus = (page: Page) =>
  editor(page).locator('[data-part="status"]')
const rootStatus = (scope: Locator) =>
  scope.locator('[data-ghost-scheduler] > [data-part="status"]')

async function replaceText(page: Page, text: string): Promise<void> {
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type(text)
}

/** From the last field, Tab reaches Cancel and then Save. */
async function tabToSave(page: Page): Promise<void> {
  await page.keyboard.press('Tab')
  await expect(cancelButton(page)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(saveButton(page)).toBeFocused()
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
      'Times in Central Time (America/Chicago).',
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

  test('Page keys page by the measured hour size in any CSS unit, and by 48 px when it does not resolve', async ({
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
    /*
     * The fixture starts at 7:00 AM: Workshop 9:00, Standup 9:30, Design
     * review 11:00, Lunch 12:00, Call 2:00 PM. Each case gives the timeline
     * a fixed height of 2.5 hours at the expected hour size (an unresolved
     * size would otherwise collapse it), so PageDown from Workshop lands on
     * Lunch and PageUp from Call on Design review. Reading `3rem` as 3
     * pixels, or a `calc()` as the 48 px fallback, pages to the first or
     * last row instead.
     */
    const cases = [
      { hourSize: '3rem', blockSize: '120px', label: '3rem (48 px)' },
      {
        hourSize: 'calc(2 * 3rem)',
        blockSize: '240px',
        label: 'calc() (96 px)',
      },
      {
        hourSize: 'var(--ghost-test-unset-hour-size)',
        blockSize: '120px',
        label: 'unresolved (48 px fallback)',
      },
    ]
    for (const { hourSize, blockSize, label } of cases) {
      await grid.evaluate(
        (element, style) => {
          element.style.setProperty(
            '--ghost-scheduler-hour-size',
            style.hourSize,
          )
          element.style.setProperty('block-size', style.blockSize)
        },
        { hourSize, blockSize },
      )
      await row(grid, 'workshop').focus()
      await page.keyboard.press('PageDown')
      await expect(row(grid, 'lunch'), label).toBeFocused()
      await row(grid, 'call').focus()
      await page.keyboard.press('PageUp')
      await expect(row(grid, 'review'), label).toBeFocused()
    }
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
      'Currently Tuesday, June 8, 11:00 AM to 11:30 AM. 30 minutes. Times in Central Time (America/Chicago).',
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
    await tabToSave(page)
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

  test('overnight range: a draft outside the times shown is noted, never blocked', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/overnight-shift',
    )
    const grid = preview.getByRole('grid', { name: 'Overnight shift' })
    await expect(grid).toBeVisible()
    await row(grid, 'batch').focus()
    await page.keyboard.press('Shift+Tab')
    await expect(row(grid, 'batch')).not.toBeFocused()
    await page.keyboard.press('Tab')
    await expect(row(grid, 'batch')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(editor(page)).toHaveAccessibleName('Reschedule Batch run')
    await expect(dateField(page)).toBeFocused()
    await expect(dateField(page)).toHaveValue('2027-06-09')
    await expect(outsideNote(page)).toHaveCount(0)

    // Only the time changes, so the draft keeps the next morning's date.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(timeField(page)).toBeFocused()
    await replaceText(page, '10:15 PM')
    await expect(outsideNote(page)).toHaveCount(0)
    await tabToSave(page)
    const late =
      'Starts Wednesday, June 9 at 10:15 PM, outside the times shown.'
    await expect(outsideNote(page)).toBeVisible()
    await expect(outsideNote(page)).toContainText(late)
    await expect(outsideNote(page)).toHaveAttribute('data-tone', 'warning')
    await expect(saveButton(page)).toHaveAccessibleDescription(
      `Ends 11:15 PM. 1 hour. ${late}`,
    )
    await expect(editorStatus(page)).toHaveText(late)
    await expect(dateField(page)).not.toHaveAttribute('aria-invalid', 'true')
    await expect(timeField(page)).not.toHaveAttribute('aria-invalid', 'true')
    await expect(saveButton(page)).toHaveText('Save')
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })

    // Fixing the date clears the note and its status text.
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(timeField(page)).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(dateField(page)).toBeFocused()
    await replaceText(page, '2027-06-08')
    await page.keyboard.press('Tab')
    await expect(outsideNote(page)).toHaveCount(0)
    await expect(editorStatus(page)).toHaveText('')
    await page.keyboard.press('Tab')
    await expect(timeField(page)).toBeFocused()
    await tabToSave(page)
    await page.keyboard.press('Enter')
    await expect(saveButton(page)).toHaveText('Rescheduling…')
    await expect(editor(page)).toHaveCount(0)
    await expect(row(grid, 'batch')).toBeFocused()
    await expect(row(grid, 'batch')).toContainText('10:15 PM')
    await expect(rootStatus(preview)).toHaveText(
      /^Batch run moved to .*10:15 PM/,
    )

    // Enter in the field commits and saves in one keystroke; nothing blocks
    // it, and the pending editor shows and announces the note.
    await page.keyboard.press('Enter')
    await expect(dateField(page)).toHaveValue('2027-06-08')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(timeField(page)).toBeFocused()
    await replaceText(page, '5:00 PM')
    await page.keyboard.press('Enter')
    const early = 'Starts Tuesday, June 8 at 5:00 PM, outside the times shown.'
    await expect(saveButton(page)).toHaveText('Rescheduling…')
    await expect(outsideNote(page)).toContainText(early)
    await expect(editorStatus(page)).toHaveText(early)
    await expect(editor(page)).toHaveCount(0)
    await expect(rootStatus(preview)).toHaveText(
      'Batch run moved. It is no longer shown.',
    )
    await expect(row(grid, 'handover')).toBeFocused()
  })

  test('two resources: time order across both halves, and overlaps on one resource only', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/two-resources',
    )
    const grid = preview.getByRole('grid', { name: 'Telescope sessions' })
    await expect(grid).toBeVisible()

    // Each telescope keeps to its half of the event column.
    const boxOf = async (id: string) => {
      const box = await row(grid, id).boundingBox()
      if (!box) throw new Error(`no box for ${id}`)
      return { start: box.x, end: box.x + box.width }
    }
    const [n1, s1, n2, s2] = await Promise.all(
      ['n1', 's1', 'n2', 's2'].map(boxOf),
    )
    if (!n1 || !s1 || !n2 || !s2) throw new Error('missing rows')
    expect(n1.end).toBeLessThanOrEqual(n2.start + 1)
    expect(n2.end).toBeLessThanOrEqual(s1.start + 1)
    expect(s2).toEqual(s1)

    // Rows stay one list in time order, although they are drawn in halves.
    await preview.getByRole('button', { name: 'Timeline' }).focus()
    await page.keyboard.press('Tab')
    await expect(row(grid, 'n1')).toBeFocused()
    await expect(row(grid, 'n1')).toHaveAccessibleDescription(
      'Overlaps North calibration',
    )
    await page.keyboard.press('ArrowDown')
    await expect(row(grid, 's1')).toBeFocused()
    await expect(row(grid, 's1')).toHaveAccessibleDescription('')
    await page.keyboard.press('ArrowDown')
    await expect(row(grid, 'n2')).toBeFocused()
    await expect(row(grid, 'n2')).toHaveAccessibleDescription(
      'Overlaps North deep field',
    )
    await page.keyboard.press('ArrowDown')
    await expect(row(grid, 's2')).toBeFocused()
    await expect(row(grid, 's2')).toHaveAccessibleDescription('')
    await page.keyboard.press('Home')
    await expect(row(grid, 'n1')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(row(grid, 'n1')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(row(grid, 'n1')).toBeFocused()
    await page.keyboard.press('PageDown')
    await expect(row(grid, 's2')).toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(row(grid, 'n1')).toBeFocused()
    await page.keyboard.press('End')
    await expect(row(grid, 's2')).toBeFocused()
    await expectNoAxeViolations(page, { include: '.two-resources' })

    // 10:00 AM meets three sessions; only the one on South counts.
    await page.keyboard.press('Enter')
    await expect(editor(page)).toHaveAccessibleName('Reschedule South survey')
    await expect(dateField(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(timeField(page)).toBeFocused()
    await replaceText(page, '10:00 AM')
    await tabToSave(page)
    await expect(
      editor(page).locator('[data-scheduler-part="draft-overlaps"]'),
    ).toHaveText('Overlaps South comet watch.')
    await page.keyboard.press('Enter')
    await expect(editor(page)).toHaveCount(0)
    await expect(row(grid, 's2')).toBeFocused()
    await expect(rootStatus(preview)).toHaveText(
      'South survey moved to 10:00 AM to 11:00 AM. Overlaps South comet watch.',
    )

    await preview.getByRole('button', { name: 'Agenda' }).click()
    await expect(item(preview, 's2')).toHaveAttribute('data-telescope', 'south')
    await expect(item(preview, 's2')).toContainText(
      'Overlaps South comet watch',
    )
    await expectNoAxeViolations(page, { include: '.two-resources' })
  })

  test('two resources without placement CSS: the focused row is drawn on top', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      new URL('/scheduler-recipe.html?fixture=resources', playgroundUrl).href,
    )
    const grid = page.getByRole('grid', { name: 'Telescope sessions' })
    await expect(grid).toBeVisible()
    const ownsItsCenter = (id: string) =>
      row(grid, id).evaluate((element) => {
        const block = element.querySelector('[data-part="event"]')
        if (!block) throw new Error('no event block')
        const box = block.getBoundingClientRect()
        const top = document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        )
        return element.contains(top)
      })
    // South comet watch covers the middle of North deep field at rest.
    expect(await ownsItsCenter('n1')).toBe(false)
    await row(grid, 'n1').focus()
    expect(await ownsItsCenter('n1')).toBe(true)
    await page.keyboard.press('ArrowDown')
    await expect(row(grid, 's1')).toBeFocused()
    expect(await ownsItsCenter('s1')).toBe(true)
  })

  test('a mouse press on Save or Cancel straight from Start time is not lost to the note that the field shows', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/overnight-shift',
    )
    await row(preview, 'batch').focus()
    await page.keyboard.press('Enter')
    await timeField(page).focus()
    await replaceText(page, '10:15 PM')
    // A held press: anything the press renders is laid out before release.
    const press = async (button: Locator) => {
      const box = await button.boundingBox()
      if (!box) throw new Error('The button has no box')
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(resolve))
          }),
      )
      await page.mouse.up()
    }
    await press(cancelButton(page))
    await expect(editor(page)).toHaveCount(0)
    await expect(row(preview, 'batch')).toBeFocused()

    await page.keyboard.press('Enter')
    await timeField(page).focus()
    await replaceText(page, '10:15 PM')
    await press(saveButton(page))
    await expect(saveButton(page)).toHaveText('Rescheduling…')
    await expect(saveButton(page)).toBeFocused()
    await expect(outsideNote(page)).toContainText(
      'Starts Wednesday, June 9 at 10:15 PM, outside the times shown.',
    )
    await expect(editor(page)).toHaveCount(0)
    await expect(rootStatus(preview)).toHaveText(
      'Batch run moved. It is no longer shown.',
    )

    // Text typed in the Date field is committed by the click too.
    await openExample(page, playgroundUrl, 'scheduler/overnight-shift')
    await row(preview, 'batch').focus()
    await page.keyboard.press('Enter')
    await expect(dateField(page)).toBeFocused()
    await replaceText(page, '2027-06-10')
    await press(saveButton(page))
    await expect(saveButton(page)).toHaveText('Rescheduling…')
    await expect(outsideNote(page)).toContainText(
      'Starts Thursday, June 10 at 1:15 AM, outside the times shown.',
    )
  })

  test('Space and the Select toggle select by ID in the playground reference; arrows never change selection', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'Scheduler')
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
    await gotoPlaygroundSection(page, playgroundUrl, 'Scheduler')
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
      'Times in Central Time (America/Chicago). Clocks go back 1 hour at 2:00 AM on Sunday, November 7 (UTC-5 to UTC-6).',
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
      'Times in Central Time (America/Chicago). Selected time: 10:30 AM to 11:00 AM.',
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

/*
 * Direct dragging evidence (spec "Dragging" and the browser tests in "Test
 * plan"). Pointer cases use the mouse; touch cases dispatch touch input
 * through the Chrome DevTools Protocol, so pointer events carry pointerType
 * "touch". Every timeline uses 48 px per elapsed hour. The playground
 * reference lists each request before answering it after a second.
 */
const HOUR = 48

/** The reference section, its grid, its request list and its status element. */
async function openReference(page: Page, playgroundUrl: string) {
  await gotoPlaygroundSection(page, playgroundUrl, 'Scheduler')
  const section = page.getByTestId('scheduler-reference')
  const grid = section.getByRole('grid', { name: 'GhostScheduler' })
  await grid.scrollIntoViewIfNeeded()
  await expect(grid).toBeVisible()
  return {
    section,
    grid,
    requests: section.getByTestId('scheduler-reference-requests').locator('li'),
    status: rootStatus(section),
    button: (name: string) =>
      section.getByRole('button', { name, exact: true }),
  }
}

/*
 * A shorter timeline leaves room to auto-scroll: the reference shows eight
 * hours (384 px) in 20rem. Set on the test page only.
 */
async function shortenTimeline(grid: Locator): Promise<void> {
  await grid.evaluate((element) => {
    element.style.blockSize = '160px'
    element.scrollTop = 0
  })
  await grid.scrollIntoViewIfNeeded()
}

/*
 * Inside the edge zone but far from the edge, auto-scroll moves 2 px a
 * frame, so it is still running when an interruption arrives.
 */
const SLOW_EDGE = 28

/* An event body's grip: its title, clear of the Reschedule and Select buttons. */
async function grip(target: Locator): Promise<{ x: number; y: number }> {
  const title = target.locator('[data-part="title"]')
  const box = (await title.boundingBox()) ?? (await target.boundingBox())
  if (!box) throw new Error('Drag target is not rendered')
  return { x: box.x + Math.min(12, box.width / 2), y: box.y + box.height / 2 }
}

/** Presses `target` with the mouse and moves `dy` pixels down, holding the button. */
async function pressAndDrag(
  page: Page,
  target: Locator,
  dy: number,
): Promise<{ x: number; y: number }> {
  const start = await grip(target)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x, start.y + dy, { steps: 8 })
  return start
}

const pageScroll = (page: Page) =>
  page.evaluate(() => [window.scrollX, window.scrollY])
const gridScroll = (grid: Locator) =>
  grid.evaluate((element) => element.scrollTop)

/** The request text the reference lists. */
const listed = (id: string, start: string, end: string) =>
  `${id}: ${start}[America/Chicago] to ${end}[America/Chicago]`

/** One-finger touch through CDP, plus a second finger. */
function touchscreen(cdp: CDPSession) {
  const point = (x: number, y: number, id = 1) => ({ x, y, id })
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
    second: (x: number, y: number, other: { x: number; y: number }) =>
      cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [point(x, y), point(other.x, other.y, 2)],
      }),
    end: () =>
      cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      }),
  }
}

test.describe('GhostScheduler direct dragging @component:GhostScheduler', () => {
  test('pointer drag: snapped preview with overlaps, focus on activation, one request on release, click only focuses', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, requests, status, button } = await openReference(
      page,
      playgroundUrl,
    )
    const workshop = row(grid, 'workshop')
    const outside = button('Reset scheduler')
    await outside.focus()
    const scroll = await pageScroll(page)

    // Pressing does not move focus; 4 px of vertical movement activates.
    const start = await grip(workshop)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x + 20, start.y + 3)
    await expect(outside).toBeFocused()
    await expect(workshop).not.toHaveAttribute('data-state', 'previewing')
    await page.mouse.move(start.x, start.y + 1.9 * HOUR, { steps: 8 })
    await expect(workshop).toBeFocused()
    await expect(workshop).toHaveAttribute('data-state', 'previewing')
    await expect(workshop).toHaveAccessibleName(
      'Workshop 11:00 AM to 12:00 PM, 1 hour',
    )
    await expect(workshop).toHaveAccessibleDescription('Overlaps Design review')
    await expect(workshop.locator('[data-part="time"]')).toBeVisible()
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
    // 15-minute wall-clock snapping.
    await page.mouse.move(start.x, start.y + 0.6 * HOUR, { steps: 4 })
    await expect(workshop).toHaveAccessibleName(
      'Workshop 9:30 AM to 10:30 AM, 1 hour',
    )
    await expect(workshop).toHaveAccessibleDescription('Overlaps Standup')
    await page.mouse.move(start.x, start.y + 2 * HOUR, { steps: 4 })
    await expect(requests).toHaveCount(0)
    await page.mouse.up()
    await expect(requests).toHaveText([
      listed(
        'workshop',
        '2027-06-08T11:00:00-05:00',
        '2027-06-08T12:00:00-05:00',
      ),
    ])
    // The proposal is not shown as booked while the request is outstanding.
    await expect(workshop).not.toHaveAttribute('data-state', 'previewing')
    await expect(workshop).toHaveAttribute('data-pending', '')
    await expect(workshop).toHaveAccessibleName(
      'Workshop 9:00 AM to 10:00 AM, 1 hour',
    )
    await expect(workshop).toBeFocused()
    await expect(status).toHaveText(
      'Workshop moved to 11:00 AM to 12:00 PM. Overlaps Design review.',
    )
    await expect(workshop).toHaveAccessibleName(
      'Workshop 11:00 AM to 12:00 PM, 1 hour',
    )
    await expect(workshop).toBeFocused()
    expect(await pageScroll(page)).toEqual(scroll)

    // A click without movement focuses the row and proposes nothing; so
    // does a drag back to where it started.
    await outside.focus()
    const review = row(grid, 'review')
    const reviewGrip = await grip(review)
    await page.mouse.click(reviewGrip.x, reviewGrip.y)
    await expect(review).toBeFocused()
    await pressAndDrag(page, review, 0.4 * HOUR)
    await page.mouse.move(reviewGrip.x, reviewGrip.y + 2, { steps: 4 })
    await expect(review).toHaveAccessibleName(
      'Design review 11:00 AM to 11:30 AM, 30 minutes',
    )
    await page.mouse.up()
    await expect(requests).toHaveCount(1)
    expect(await pageScroll(page)).toEqual(scroll)
  })

  test('spring and fall traces: drop positions, previewed offsets and request payloads', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, requests, status, button } = await openReference(
      page,
      playgroundUrl,
    )
    await button('Scheduler fixture: day').click()
    const deploy = row(grid, 'deploy')
    await expect(deploy).toHaveAccessibleName(
      'Night deploy 12:00 AM to 1:30 AM, 1 hour 30 minutes',
    )
    await pressAndDrag(page, deploy, 1.5 * HOUR)
    await expect(deploy).toHaveAccessibleName(
      'Night deploy 1:30 AM (UTC-6) to 4:00 AM (UTC-5), 1 hour 30 minutes',
    )
    // No drop target names a skipped reading: 1:45 AM is followed by 3:00 AM.
    const start = await grip(deploy)
    await page.mouse.move(start.x, start.y + 0.25 * HOUR + 2, { steps: 4 })
    await expect(deploy).toHaveAccessibleName(
      'Night deploy 1:45 AM (UTC-6) to 4:15 AM (UTC-5), 1 hour 30 minutes',
    )
    await page.mouse.move(start.x, start.y + 0.25 * HOUR + 7, { steps: 4 })
    await expect(deploy).toHaveAccessibleName(
      'Night deploy 3:00 AM to 4:30 AM, 1 hour 30 minutes',
    )
    await page.mouse.move(start.x, start.y, { steps: 4 })
    await page.mouse.up()
    await expect(requests).toHaveText([
      listed(
        'deploy',
        '2027-03-14T01:30:00-06:00',
        '2027-03-14T04:00:00-05:00',
      ),
    ])
    await expect(status).toHaveText(
      'Night deploy moved to 1:30 AM (UTC-6) to 4:00 AM (UTC-5).',
    )

    // Fall: drops A and B propose instants one hour apart. The reference
    // rejects both, so each drop starts from the authoritative 12:30 AM.
    await button('Scheduler fixture: spring').click()
    await button('Scheduler outcome: accept').click()
    const backup = row(grid, 'backup')
    await pressAndDrag(page, backup, HOUR)
    await expect(backup).toHaveAccessibleName(
      'Backup 1:30 AM (UTC-5, first) to 1:30 AM (UTC-6, second), 1 hour',
    )
    await page.mouse.up()
    await expect(status).toHaveText(
      'The scheduler reference rejects every move.',
    )
    await pressAndDrag(page, backup, 2 * HOUR)
    await expect(backup).toHaveAccessibleName(
      'Backup 1:30 AM (UTC-6, second) to 2:30 AM, 1 hour',
    )
    await page.mouse.up()
    await expect(requests).toHaveText([
      listed(
        'backup',
        '2027-11-07T01:30:00-05:00',
        '2027-11-07T01:30:00-06:00',
      ),
      listed(
        'backup',
        '2027-11-07T01:30:00-06:00',
        '2027-11-07T02:30:00-06:00',
      ),
    ])
  })

  test('Escape, lost capture, window blur and a hidden page cancel without a request and stop auto-scroll', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, requests, status } = await openReference(page, playgroundUrl)
    await shortenTimeline(grid)
    const workshop = row(grid, 'workshop')
    // Escape is default-prevented only during a drag, so an enclosing
    // dialog's dismissable layer, which ignores prevented keys, stays open.
    await page.evaluate(() => {
      const record = window as unknown as { escapes: boolean[] }
      record.escapes = []
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') record.escapes.push(event.defaultPrevented)
      })
    })
    const escapes = () =>
      page.evaluate(() => (window as unknown as { escapes: boolean[] }).escapes)
    await workshop.focus()
    await page.keyboard.press('Escape')

    const interruptions: [string, () => Promise<unknown>][] = [
      ['Escape', () => page.keyboard.press('Escape')],
      [
        'lost capture',
        () =>
          grid.evaluate((element) => {
            for (const id of [1, 2, 3]) {
              if (element.hasPointerCapture(id)) {
                element.releasePointerCapture(id)
              }
            }
          }),
      ],
      [
        'blur',
        () => page.evaluate(() => window.dispatchEvent(new Event('blur'))),
      ],
      [
        'hidden page',
        () =>
          page.evaluate(() => {
            Object.defineProperty(document, 'visibilityState', {
              configurable: true,
              get: () => 'hidden',
            })
            document.dispatchEvent(new Event('visibilitychange'))
            Reflect.deleteProperty(document, 'visibilityState')
          }),
      ],
    ]
    for (const [name, interrupt] of interruptions) {
      // Held at the bottom edge, so auto-scroll is running when interrupted.
      const box = await grid.boundingBox()
      if (!box) throw new Error('No grid')
      const start = await grip(workshop)
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(start.x, box.y + box.height - SLOW_EDGE, {
        steps: 6,
      })
      await expect(workshop, name).toHaveAttribute('data-state', 'previewing')
      await expect
        .poll(() => gridScroll(grid), { message: name })
        .toBeGreaterThan(4)
      await interrupt()
      await expect(workshop, name).not.toHaveAttribute(
        'data-state',
        'previewing',
      )
      const stopped = await gridScroll(grid)
      await page.waitForTimeout(250)
      expect(await gridScroll(grid), name).toBe(stopped)
      await page.mouse.up()
      await expect(workshop, name).toHaveAccessibleName(
        'Workshop 9:00 AM to 10:00 AM, 1 hour',
      )
      await expect(workshop, name).toBeFocused()
      await grid.evaluate((element) => {
        element.scrollTop = 0
      })
    }
    await expect(requests).toHaveCount(0)
    await expect(status).toHaveText('')
    expect(await escapes()).toEqual([false, true])
  })

  test('edge auto-scroll: the timeline scrolls and the preview advances, the page never scrolls', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, requests } = await openReference(page, playgroundUrl)
    await shortenTimeline(grid)
    const workshop = row(grid, 'workshop')
    const box = await grid.boundingBox()
    if (!box) throw new Error('No grid')
    const scroll = await pageScroll(page)
    const start = await grip(workshop)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x, box.y + box.height - 4, { steps: 8 })
    const before = await gridScroll(grid)
    await expect.poll(() => gridScroll(grid)).toBeGreaterThan(before + 30)
    // The preview reaches the end of the range: 3:00 PM to 4:00 PM.
    await expect(workshop).toHaveAccessibleName(
      'Workshop 3:00 PM to 4:00 PM, 1 hour',
    )
    expect(await pageScroll(page)).toEqual(scroll)

    // Leaving the edge zone stops scrolling; the top edge scrolls back.
    await page.mouse.move(start.x, box.y + box.height / 2, { steps: 4 })
    const stopped = await gridScroll(grid)
    await page.waitForTimeout(250)
    expect(await gridScroll(grid)).toBe(stopped)
    await page.mouse.move(start.x, box.y + 4, { steps: 4 })
    await expect.poll(() => gridScroll(grid)).toBeLessThan(stopped - 30)
    await expect(workshop).not.toHaveAccessibleName(
      'Workshop 3:00 PM to 4:00 PM, 1 hour',
    )
    const top = await gridScroll(grid)
    await page.mouse.move(start.x, box.y + box.height - 4, { steps: 4 })
    await expect.poll(() => gridScroll(grid)).toBeGreaterThan(top + 30)
    await expect(workshop).toHaveAccessibleName(
      'Workshop 3:00 PM to 4:00 PM, 1 hour',
    )
    await page.mouse.up()
    const released = await gridScroll(grid)
    await page.waitForTimeout(250)
    expect(await gridScroll(grid)).toBe(released)
    await expect(requests).toHaveCount(1)
    await expect(requests.first()).toHaveText(
      listed(
        'workshop',
        '2027-06-08T15:00:00-05:00',
        '2027-06-08T16:00:00-05:00',
      ),
    )
    expect(await pageScroll(page)).toEqual(scroll)
  })

  for (const scroller of ['page', 'ancestor'] as const) {
    test(`a wheel that scrolls the ${scroller} during a drag keeps the event under the pointer, and release requests the time there${scroller === 'page' ? ' @cross-browser' : ''}`, async ({
      page,
      playgroundUrl,
    }) => {
      const { section, grid, requests } = await openReference(
        page,
        playgroundUrl,
      )
      // The whole day is laid out, so the timeline itself never scrolls.
      await grid.evaluate((element) => {
        element.style.blockSize = 'auto'
        element.style.maxBlockSize = 'none'
      })
      if (scroller === 'ancestor') {
        await section.evaluate((element) => {
          element.style.blockSize = '400px'
          element.style.overflowY = 'auto'
        })
      }
      const workshop = row(grid, 'workshop')
      await workshop.evaluate((element) => {
        element.scrollIntoView({ block: 'center' })
      })
      const start = await pressAndDrag(page, workshop, HOUR)
      await expect(workshop).toHaveAccessibleName(
        'Workshop 10:00 AM to 11:00 AM, 1 hour',
      )
      const top = async () => (await grid.boundingBox())?.y ?? 0
      const before = await top()
      await page.mouse.wheel(0, 2 * HOUR)
      await expect.poll(async () => before - (await top())).toBe(2 * HOUR)
      await expect(workshop).toHaveAccessibleName(
        'Workshop 12:00 PM to 1:00 PM, 1 hour',
      )
      const now = await grip(workshop)
      expect(Math.abs(now.y - (start.y + HOUR))).toBeLessThanOrEqual(2)
      await page.mouse.up()
      await expect(requests).toHaveText([
        listed(
          'workshop',
          '2027-06-08T12:00:00-05:00',
          '2027-06-08T13:00:00-05:00',
        ),
      ])
    })
  }

  test('external updates during a drag: time change, title change, reorder and removal', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, requests, status, button } = await openReference(
      page,
      playgroundUrl,
    )
    const workshop = row(grid, 'workshop')

    // The times change: the drag cancels and announces; release calls nothing.
    await button('Move Workshop to 10:00 AM in 3 s').click()
    await pressAndDrag(page, workshop, 2 * HOUR)
    await expect(status).toHaveText(
      'Workshop changed to 10:00 AM to 11:00 AM. Move canceled.',
      { timeout: 6000 },
    )
    await expect(workshop).not.toHaveAttribute('data-state', 'previewing')
    await expect(workshop).toHaveAccessibleName(
      'Workshop 10:00 AM to 11:00 AM, 1 hour',
    )
    await expect(workshop).toBeFocused()
    await page.mouse.up()
    await expect(requests).toHaveCount(0)
    await button('Reset scheduler').click()

    // A title change keeps the drag on the same ID; one request.
    await button('Rename Workshop in 3 s').click()
    await pressAndDrag(page, workshop, 2 * HOUR)
    await expect(workshop.getByRole('rowheader')).toHaveText('Team workshop', {
      timeout: 6000,
    })
    await expect(workshop).toHaveAttribute('data-state', 'previewing')
    await page.mouse.up()
    await expect(requests).toHaveText([
      listed(
        'workshop',
        '2027-06-08T11:00:00-05:00',
        '2027-06-08T12:00:00-05:00',
      ),
    ])
    await expect(status).toHaveText(
      'Team workshop moved to 11:00 AM to 12:00 PM. Overlaps Design review.',
    )
    await button('Reset scheduler').click()

    // A reorder: an event inserted first in `events`. The drag continues.
    await button('Insert Breakfast first in 3 s').click()
    await pressAndDrag(page, workshop, 2 * HOUR)
    await expect(row(grid, 'breakfast')).toBeVisible({ timeout: 6000 })
    await expect(workshop).toHaveAttribute('data-state', 'previewing')
    await expect(workshop).toBeFocused()
    await page.mouse.up()
    await expect(requests).toHaveCount(1)
    await expect(status).toHaveText(
      'Workshop moved to 11:00 AM to 12:00 PM. Overlaps Design review.',
    )
    await button('Reset scheduler').click()

    // Removal: announced once with the cancellation; focus recovers to the
    // next row; release calls nothing.
    await button('Remove Workshop in 3 s').click()
    await pressAndDrag(page, workshop, 2 * HOUR)
    await expect(status).toHaveText(
      'Workshop is no longer shown. Move canceled.',
      {
        timeout: 6000,
      },
    )
    await expect(row(grid, 'standup')).toBeFocused()
    await page.mouse.up()
    await expect(requests).toHaveCount(0)
  })

  test('rejected drop: authoritative times, visible and announced reason, Reschedule and another drag available, focus left outside', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, requests, status, button } = await openReference(
      page,
      playgroundUrl,
    )
    await button('Scheduler outcome: accept').click()
    const workshop = row(grid, 'workshop')
    await pressAndDrag(page, workshop, 2 * HOUR)
    await page.mouse.up()
    await expect(requests).toHaveCount(1)
    // The planner leaves before the late outcome arrives.
    const outside = button('Announce in the scheduler')
    await outside.focus()
    await expect(status).toHaveText(
      'The scheduler reference rejects every move.',
    )
    await expect(outside).toBeFocused()
    await expect(workshop).toHaveAttribute('data-reschedule-error', '')
    await expect(workshop.locator('[data-part="event-status"]')).toHaveText(
      'The scheduler reference rejects every move.',
    )
    await expect(workshop.locator('[data-part="event-status"]')).toBeVisible()
    await expect(workshop).toHaveAccessibleName(
      'Workshop 9:00 AM to 10:00 AM, 1 hour',
    )
    await expect(workshop).toHaveAccessibleDescription(
      'Overlaps Standup The scheduler reference rejects every move.',
    )
    await expect(
      workshop.getByRole('button', { name: 'Reschedule Workshop' }),
    ).toBeVisible()
    // Another drag is available, and its request clears the reason.
    await pressAndDrag(page, workshop, HOUR)
    await page.mouse.up()
    await expect(requests).toHaveCount(2)
    await expect(workshop).not.toHaveAttribute('data-reschedule-error')
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
  })

  test('short events: a dragged 15-minute event shows its proposed times in the details panel', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/team-calendar',
    )
    const grid = preview.getByRole('grid', { name: 'Tuesday meetings' })
    await grid.scrollIntoViewIfNeeded()
    const standup = row(grid, 'standup')
    const box = await standup.boundingBox()
    if (!box) throw new Error('No Standup block')
    expect(box.height).toBeLessThan(16)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      box.x + box.width / 2,
      box.y + box.height / 2 + HOUR,
      {
        steps: 6,
      },
    )
    await expect(standup).toHaveAttribute('data-state', 'previewing')
    const time = standup.locator('[data-part="time"]')
    await expect(time).toBeVisible()
    await expect(time).toContainText('10:30 AM to 10:45 AM, 15 minutes')
    const details = await standup
      .locator('[data-part="event-details"]')
      .boundingBox()
    expect(details?.height ?? 0).toBeGreaterThan(20)
    await page.mouse.up()
    await expect(standup.locator('[data-part="event-status"]')).toHaveText(
      'Rescheduling…',
    )
    await expect(standup.locator('[data-part="event-status"]')).toBeVisible()
    await expect(rootStatus(preview)).toHaveText(
      'Standup moved to 10:30 AM to 10:45 AM.',
    )
  })

  test.describe('touch', () => {
    test.use({ hasTouch: true })

    test('a swipe before the hold scrolls and calls nothing; a hold moves; a second touch cancels', async ({
      page,
      playgroundUrl,
    }) => {
      const { grid, requests } = await openReference(page, playgroundUrl)
      const touch = touchscreen(await page.context().newCDPSession(page))
      const workshop = row(grid, 'workshop')
      const scroll = await pageScroll(page)

      // Swipe up from Workshop before 500 ms: the timeline scrolls.
      const swipe = await grip(workshop)
      await touch.start(swipe.x, swipe.y)
      for (let step = 1; step <= 6; step += 1) {
        await touch.move(swipe.x, swipe.y - step * 10)
      }
      await touch.end()
      await expect.poll(() => gridScroll(grid)).toBeGreaterThan(0)
      await expect(workshop).not.toHaveAttribute('data-state', 'previewing')
      await page.waitForTimeout(600)
      await expect(workshop).not.toHaveAttribute('data-state', 'previewing')
      await expect(requests).toHaveCount(0)
      await grid.evaluate((element) => {
        element.scrollTop = 0
      })

      // Press and hold for 500 ms, then drag one hour down.
      // A finger moves a little while it holds; less than 8 px keeps the hold.
      const body = await grip(workshop)
      await touch.start(body.x, body.y)
      await touch.move(body.x + 2, body.y + 2)
      await page.waitForTimeout(650)
      await expect(workshop).toHaveAttribute('data-state', 'previewing')
      await expect(workshop).toBeFocused()
      const pageBefore = await pageScroll(page)
      const gridBefore = await gridScroll(grid)
      for (let step = 1; step <= 4; step += 1) {
        await touch.move(body.x, body.y + (step * HOUR) / 4)
      }
      await expect(workshop).toHaveAccessibleName(
        'Workshop 10:00 AM to 11:00 AM, 1 hour',
      )
      expect(await pageScroll(page)).toEqual(pageBefore)
      expect(await gridScroll(grid)).toBe(gridBefore)
      await touch.end()
      await expect(requests).toHaveText([
        listed(
          'workshop',
          '2027-06-08T10:00:00-05:00',
          '2027-06-08T11:00:00-05:00',
        ),
      ])

      // A second touch point cancels.
      const review = row(grid, 'review')
      const reviewBody = await grip(review)
      await touch.start(reviewBody.x, reviewBody.y)
      await page.waitForTimeout(650)
      await expect(review).toHaveAttribute('data-state', 'previewing')
      await touch.move(reviewBody.x, reviewBody.y + HOUR)
      await expect(review).toHaveAccessibleName(
        'Design review 12:00 PM to 12:30 PM, 30 minutes',
      )
      await touch.second(reviewBody.x, reviewBody.y + HOUR, {
        x: reviewBody.x + 40,
        y: reviewBody.y,
      })
      await expect(review).not.toHaveAttribute('data-state', 'previewing')
      await touch.end()
      await expect(requests).toHaveCount(1)
      expect(await pageScroll(page)).toEqual(scroll)
    })

    test('holding near an edge scrolls the timeline and advances the preview while the page stays fixed; edge exit, release and cancellation stop it', async ({
      page,
      playgroundUrl,
    }) => {
      const { grid, requests } = await openReference(page, playgroundUrl)
      await shortenTimeline(grid)
      const touch = touchscreen(await page.context().newCDPSession(page))
      const workshop = row(grid, 'workshop')
      const box = await grid.boundingBox()
      if (!box) throw new Error('No grid')
      const scroll = await pageScroll(page)

      const body = await grip(workshop)
      await touch.start(body.x, body.y)
      await page.waitForTimeout(650)
      await expect(workshop).toHaveAttribute('data-state', 'previewing')
      for (let step = 1; step <= 6; step += 1) {
        await touch.move(
          body.x,
          body.y + ((box.y + box.height - 4 - body.y) * step) / 6,
        )
      }
      const before = await gridScroll(grid)
      await expect.poll(() => gridScroll(grid)).toBeGreaterThan(before + 30)
      await expect(workshop).toHaveAccessibleName(
        'Workshop 3:00 PM to 4:00 PM, 1 hour',
      )
      expect(await pageScroll(page)).toEqual(scroll)
      // Edge exit stops it; the top edge scrolls back.
      await touch.move(body.x, box.y + box.height / 2)
      const stopped = await gridScroll(grid)
      await page.waitForTimeout(250)
      expect(await gridScroll(grid)).toBe(stopped)
      await touch.move(body.x, box.y + 4)
      await expect.poll(() => gridScroll(grid)).toBeLessThan(stopped - 30)
      // Release stops it and makes one request.
      await touch.move(body.x, box.y + box.height / 2)
      const top = await gridScroll(grid)
      await touch.move(body.x, box.y + box.height - SLOW_EDGE)
      await expect.poll(() => gridScroll(grid)).toBeGreaterThan(top + 4)
      expect(await pageScroll(page)).toEqual(scroll)
      await touch.end()
      const released = await gridScroll(grid)
      await page.waitForTimeout(250)
      expect(await gridScroll(grid)).toBe(released)
      await expect(requests).toHaveCount(1)

      // Cancellation by a second touch stops it too.
      await grid.evaluate((element) => {
        element.scrollTop = 0
      })
      const review = row(grid, 'review')
      const reviewBody = await grip(review)
      await touch.start(reviewBody.x, reviewBody.y)
      await page.waitForTimeout(650)
      await expect(review).toHaveAttribute('data-state', 'previewing')
      await touch.move(reviewBody.x, box.y + box.height - SLOW_EDGE)
      await expect.poll(() => gridScroll(grid)).toBeGreaterThan(4)
      await touch.second(reviewBody.x, box.y + box.height - 4, {
        x: reviewBody.x + 40,
        y: box.y + 40,
      })
      await expect(review).not.toHaveAttribute('data-state', 'previewing')
      const canceled = await gridScroll(grid)
      await page.waitForTimeout(250)
      expect(await gridScroll(grid)).toBe(canceled)
      await touch.end()
      await expect(requests).toHaveCount(1)
      expect(await pageScroll(page)).toEqual(scroll)
    })
  })
})

/*
 * Changing the length (spec "0.9.0 additions", "Changing the length") on the
 * resize example: America/Chicago on March 14, 2027, when the clocks go
 * forward at 2:00 AM, at 48 px per elapsed hour. Jobs carry a rack ID, and
 * the page rejects two jobs on one rack at once. Its table shows the saved
 * instants in UTC, so the displayed times are compared with what was stored.
 */
test.describe('GhostScheduler resizing @component:GhostScheduler', () => {
  async function openResize(page: Page, playgroundUrl: string) {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/resize-events',
    )
    const grid = preview.getByRole('grid', { name: 'Overnight jobs' })
    await grid.scrollIntoViewIfNeeded()
    await expect(grid).toBeVisible()
    const saved = (id: string, which: 'start' | 'end') =>
      preview.locator(`tr[data-job="${id}"] [data-saved="${which}"]`)
    return { preview, grid, saved, status: rootStatus(preview) }
  }

  /* A point on the end edge: 3 px above the bottom of the block. */
  async function edgePoint(target: Locator): Promise<{ x: number; y: number }> {
    const edge = target.locator('[data-part="end-edge"]')
    await expect(edge).toHaveCount(1)
    const box = await target.boundingBox()
    if (!box) throw new Error('Row is not rendered')
    return { x: box.x + box.width / 2, y: box.y + box.height - 3 }
  }

  async function pressEdge(
    page: Page,
    target: Locator,
    dy: number,
  ): Promise<{ x: number; y: number }> {
    const start = await edgePoint(target)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x, start.y + dy, { steps: 8 })
    return start
  }

  test('pointer: the end edge lengthens across the spring change by elapsed time, and the stored instant matches the display', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid, saved, status } = await openResize(
      page,
      playgroundUrl,
    )
    const deploy = row(grid, 'deploy')
    await expect(deploy).toHaveAttribute('data-resizable', '')
    await expect(deploy).toHaveAccessibleName(
      'Night deploy, Rack A 12:00 AM to 1:30 AM, 1 hour 30 minutes',
    )
    // A job on the other rack shares time but does not overlap.
    await expect(row(grid, 'backup')).toHaveAccessibleDescription('')
    await expect(saved('deploy', 'end')).toHaveText('2027-03-14T07:30:00.000Z')
    const before = await deploy.boundingBox()

    // 48 px is one elapsed hour: the end reads 3:30 AM (UTC-5).
    await pressEdge(page, deploy, HOUR)
    await expect(deploy).toBeFocused()
    await expect(deploy).toHaveAttribute('data-state', 'previewing')
    await expect(deploy).toHaveAttribute('data-gesture', 'resize')
    await expect(deploy).toHaveAccessibleName(
      'Night deploy, Rack A 12:00 AM (UTC-6) to 3:30 AM (UTC-5), 2 hours 30 minutes',
    )
    // The start and the lane stay; only the end moves.
    const during = await deploy.boundingBox()
    expect(during?.y).toBeCloseTo(before?.y ?? 0, 0)
    expect(during?.x).toBeCloseTo(before?.x ?? 0, 0)
    expect((during?.height ?? 0) - (before?.height ?? 0)).toBeCloseTo(HOUR, 0)
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
    await page.mouse.up()

    await expect(status).toHaveText(
      'Night deploy is now 12:00 AM (UTC-6) to 3:30 AM (UTC-5), 2 hours 30 minutes.',
    )
    await expect(deploy).not.toHaveAttribute('data-state', 'previewing')
    await expect(deploy).not.toHaveAttribute('data-gesture', 'resize')
    await expect(deploy).toBeFocused()
    await expect(deploy).toHaveAccessibleName(
      'Night deploy, Rack A 12:00 AM (UTC-6) to 3:30 AM (UTC-5), 2 hours 30 minutes',
    )
    // Stored: the start is unchanged, the end is 150 elapsed minutes later.
    await expect(saved('deploy', 'start')).toHaveText(
      '2027-03-14T06:00:00.000Z',
    )
    await expect(saved('deploy', 'end')).toHaveText('2027-03-14T08:30:00.000Z')
    await expect(saved('backup', 'end')).toHaveText('2027-03-14T07:30:00.000Z')
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
    await expect(preview.locator('[data-gesture]')).toHaveCount(0)
  })

  test('keyboard: the Duration field sends the same change as the edge, with focus and ARIA throughout', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid, saved, status } = await openResize(
      page,
      playgroundUrl,
    )
    const deploy = row(grid, 'deploy')
    await preview.getByRole('button', { name: 'Timeline' }).focus()
    await page.keyboard.press('Tab')
    await expect(deploy).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(editor(page)).toBeVisible()
    await expect(dateField(page)).toBeFocused()
    const duration = editor(page).getByRole('textbox', {
      name: 'Duration in minutes',
    })
    await expect(duration).toHaveValue('90')
    await expect(duration).toHaveAttribute('inputmode', 'numeric')
    // Tab order: Date, its calendar button, Start time, Duration.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(timeField(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(duration).toBeFocused()

    // An unusable length is refused on Save, with focus and an error.
    await replaceText(page, '0')
    await page.keyboard.press('Enter')
    await expect(duration).toBeFocused()
    await expect(duration).toHaveAttribute('aria-invalid', 'true')
    await expect(duration).toHaveAccessibleDescription(
      'Enter a whole number of minutes from 1 to 44640, such as 90.',
    )
    await expect(saved('deploy', 'end')).toHaveText('2027-03-14T07:30:00.000Z')

    // Leaving the field updates the end preview, which Save describes.
    await replaceText(page, '150')
    await page.keyboard.press('Shift+Tab')
    await expect(
      editor(page).locator('[data-scheduler-part="ends-at"]'),
    ).toHaveText(
      'Starts 12:00 AM (UTC-6), ends 3:30 AM (UTC-5). 2 hours 30 minutes.',
    )
    await expect(saveButton(page)).toHaveAccessibleDescription(
      'Starts 12:00 AM (UTC-6), ends 3:30 AM (UTC-5). 2 hours 30 minutes.',
    )
    await expect(duration).not.toHaveAttribute('aria-invalid', 'true')
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })
    await duration.focus()
    await page.keyboard.press('Enter')
    await expect(editor(page)).toBeHidden()
    await expect(deploy).toBeFocused()
    await expect(status).toHaveText(
      'Night deploy is now 12:00 AM (UTC-6) to 3:30 AM (UTC-5), 2 hours 30 minutes.',
    )
    // The same stored instants as the pointer test.
    await expect(saved('deploy', 'start')).toHaveText(
      '2027-03-14T06:00:00.000Z',
    )
    await expect(saved('deploy', 'end')).toHaveText('2027-03-14T08:30:00.000Z')
  })

  test('a conflict is rejected, Escape and Cancel change nothing, and moving still keeps the duration', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, saved, status } = await openResize(page, playgroundUrl)
    const deploy = row(grid, 'deploy')
    const original =
      'Night deploy, Rack A 12:00 AM to 1:30 AM, 1 hour 30 minutes'

    // Two elapsed hours later the end reads 4:30 AM, past the skipped hour,
    // and runs into Search reindex on the same rack.
    await pressEdge(page, deploy, 2 * HOUR)
    await expect(deploy).toHaveAccessibleName(
      'Night deploy, Rack A 12:00 AM (UTC-6) to 4:30 AM (UTC-5), 3 hours 30 minutes',
    )
    await expect(deploy).toHaveAccessibleDescription('Overlaps Search reindex')
    await page.mouse.up()
    const reason =
      'Rack A runs Search reindex from 4:00 AM. Night deploy was not changed.'
    await expect(status).toHaveText(reason)
    await expect(deploy).toHaveAccessibleName(original)
    await expect(deploy).toHaveAttribute('data-reschedule-error', '')
    await expect(deploy).toHaveAccessibleDescription(reason)
    await expect(deploy).toBeFocused()
    await expect(saved('deploy', 'end')).toHaveText('2027-03-14T07:30:00.000Z')
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })

    // Escape during a resize: nothing is requested and focus stays.
    await pressEdge(page, deploy, HOUR)
    await expect(deploy).toHaveAttribute('data-gesture', 'resize')
    await page.keyboard.press('Escape')
    await expect(deploy).not.toHaveAttribute('data-state', 'previewing')
    await page.mouse.up()
    await expect(deploy).toHaveAccessibleName(original)
    await expect(deploy).toBeFocused()
    await expect(saved('deploy', 'end')).toHaveText('2027-03-14T07:30:00.000Z')

    // Cancel in the editor discards an edited length.
    await page.keyboard.press('Enter')
    const duration = editor(page).getByRole('textbox', {
      name: 'Duration in minutes',
    })
    await duration.focus()
    await replaceText(page, '45')
    await page.keyboard.press('Escape')
    await expect(editor(page)).toBeHidden()
    await expect(deploy).toBeFocused()
    await expect(saved('deploy', 'end')).toHaveText('2027-03-14T07:30:00.000Z')

    // A press on the body still moves the whole job, keeping 90 minutes.
    const start = await grip(deploy)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x, start.y + HOUR, { steps: 8 })
    await expect(deploy).not.toHaveAttribute('data-gesture', 'resize')
    await expect(deploy).toHaveAccessibleName(
      'Night deploy, Rack A 1:00 AM (UTC-6) to 3:30 AM (UTC-5), 1 hour 30 minutes',
    )
    await page.mouse.up()
    await expect(status).toHaveText(
      'Night deploy moved to 1:00 AM (UTC-6) to 3:30 AM (UTC-5).',
    )
    await expect(saved('deploy', 'start')).toHaveText(
      '2027-03-14T07:00:00.000Z',
    )
    await expect(saved('deploy', 'end')).toHaveText('2027-03-14T08:30:00.000Z')
  })

  test('the agenda editor offers the Duration field and passes axe', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, saved, status } = await openResize(page, playgroundUrl)
    await preview.getByRole('button', { name: 'Agenda' }).click()
    const agenda = preview.getByRole('region', { name: 'Overnight jobs' })
    await expect(agenda).toBeVisible()
    await expect(agenda.locator('[data-part="end-edge"]')).toHaveCount(0)
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
    const reschedule = item(agenda, 'reindex').getByRole('button', {
      name: 'Reschedule Search reindex',
    })
    await reschedule.focus()
    await page.keyboard.press('Enter')
    const duration = editor(page).getByRole('textbox', {
      name: 'Duration in minutes',
    })
    await expect(duration).toHaveValue('60')
    await duration.focus()
    await replaceText(page, '30')
    await page.keyboard.press('Enter')
    await expect(editor(page)).toBeHidden()
    await expect(reschedule).toBeFocused()
    await expect(status).toHaveText(
      'Search reindex is now 4:00 AM to 4:30 AM, 30 minutes.',
    )
    await expect(saved('reindex', 'end')).toHaveText('2027-03-14T09:30:00.000Z')
  })
})

test.describe('GhostScheduler business hours, zones and scrolling @component:GhostScheduler', () => {
  async function openBusinessHours(page: Page, playgroundUrl: string) {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/business-hours',
    )
    const grid = preview.getByRole('grid', { name: 'Support desk calls' })
    await expect(grid).toBeVisible()
    return { preview, grid }
  }

  /* What is at the top edge of the scheduler's own scroll box, in pixels. */
  const topOf = (scope: Locator, selector: string) =>
    scope.evaluate((surface, target) => {
      const element = surface.querySelector(target)
      if (!element) throw new Error(`No ${target}`)
      const box = surface.getBoundingClientRect()
      return element.getBoundingClientRect().top - box.top - surface.clientTop
    }, selector)

  const bands = (grid: Locator) =>
    grid.evaluate((surface) =>
      Array.from(
        surface.querySelectorAll('[data-part="shaded-interval"]'),
        (element) => {
          const { top, bottom } = element.getBoundingClientRect()
          return { top: Math.round(top), bottom: Math.round(bottom) }
        },
      ),
    )

  test('opens at 6:00 AM, and the shading ends at the opening hour @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openBusinessHours(page, playgroundUrl)
    // It opens at 6:00 AM, so the 9:00 AM call is three hours (144 px) down.
    await expect
      .poll(async () =>
        Math.round(await topOf(grid, '[data-event-id="onboarding"]')),
      )
      .toBe(144)
    const box = await grid.boundingBox()
    const [first] = await bands(grid)
    const openingLine = (box?.y ?? 0) + 1 + 2 * 48
    expect(Math.abs((first?.bottom ?? 0) - openingLine)).toBeLessThanOrEqual(1)

    // Across the clock change: Weekly planning is at 8:30 AM.
    await preview.getByRole('button', { name: 'Go to Monday morning' }).click()
    await expect
      .poll(async () =>
        Math.round(await topOf(grid, '[data-event-id="planning"]')),
      )
      .toBe(120)
    await expect(
      preview.getByRole('button', { name: 'Go to Monday morning' }),
    ).toBeFocused()
  })

  test('another display zone rewrites the text and moves nothing', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openBusinessHours(page, playgroundUrl)
    await preview.getByRole('button', { name: 'Go to Monday morning' }).click()
    const planning = row(grid, 'planning')
    await expect(planning).toHaveAccessibleName(
      'Weekly planning Monday, March 15 at 8:30 AM to Monday, March 15 at 9:30 AM, 1 hour',
    )
    const list = preview.getByRole('list', { name: 'Shaded times' })
    const beforeChange = list.getByRole('listitem').nth(1)
    const acrossChange = list.getByRole('listitem').nth(2)
    await expect(beforeChange).toHaveText(
      'Desk closed, Thursday, March 11 at 6:00 PM to Friday, March 12 at 8:00 AM',
    )
    await expect(acrossChange).toHaveText(
      'Desk closed, Friday, March 12 at 6:00 PM (UTC-6) to Monday, March 15 at 8:00 AM (UTC-5)',
    )
    const scroll = () => grid.evaluate((element) => element.scrollTop)
    const scrolled = await scroll()
    // From the grid's own top: the zone text above it can wrap differently.
    const shownAt = async () => {
      const y = (await grid.boundingBox())?.y ?? 0
      return (await bands(grid)).map(({ top, bottom }) => ({
        top: Math.round(top - y),
        bottom: Math.round(bottom - y),
      }))
    }
    const shading = await shownAt()

    // The keyboard path of the select; focus returns to it.
    const zone = preview.getByRole('combobox')
    await zone.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(zone).toHaveAccessibleName('Display time zone: London')
    await expect(zone).toBeFocused()

    await expect(grid).toHaveAccessibleDescription(/\(Europe\/London\)/)
    await expect(planning).toHaveAccessibleName(
      'Weekly planning Monday, March 15 at 1:30 PM to Monday, March 15 at 2:30 PM, 1 hour',
    )
    // Friday's opening was 2:00 PM in London and Monday's is 1:00 PM.
    await expect(beforeChange).toHaveText(
      'Desk closed, Friday, March 12 at 12:00 AM to Friday, March 12 at 2:00 PM',
    )
    await expect(acrossChange).toHaveText(
      'Desk closed, Saturday, March 13 at 12:00 AM to Monday, March 15 at 1:00 PM',
    )
    expect(await scroll()).toBe(scrolled)
    expect(await shownAt()).toEqual(shading)

    // The same instant is still the one the button scrolls to.
    await grid.evaluate((element) => {
      element.scrollTop = 0
    })
    await preview.getByRole('button', { name: 'Go to Monday morning' }).click()
    await expect.poll(scroll).toBe(scrolled)
  })

  test('scrolls only the scheduler, in both views, and not during a drag', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 900, height: 420 })
    const { preview, grid } = await openBusinessHours(page, playgroundUrl)
    // Pressed from script, so Playwright does not scroll to the button.
    const go = (name: string) =>
      preview.getByRole('button', { name }).evaluate((button) => {
        ;(button as HTMLElement).click()
      })
    await page.evaluate(() => {
      window.scrollTo(0, 0)
    })
    const pageScroll = () =>
      page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }))
    const atRest = await pageScroll()
    const scroll = () => grid.evaluate((element) => element.scrollTop)

    await go('Go to Monday morning')
    await expect
      .poll(async () =>
        Math.round(await topOf(grid, '[data-event-id="planning"]')),
      )
      .toBe(120)
    expect(await pageScroll()).toEqual(atRest)

    await go('Go to Friday morning')
    await grid.scrollIntoViewIfNeeded()
    const friday = await scroll()
    const call = await row(grid, 'renewal').boundingBox()
    if (!call) throw new Error('Row is not rendered')
    const from = { x: call.x + call.width / 2, y: call.y + 20 }
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x, from.y + 12, { steps: 4 })
    await expect(row(grid, 'renewal')).toHaveAttribute(
      'data-state',
      'previewing',
    )
    await go('Go to Monday morning')
    expect(Math.abs((await scroll()) - friday)).toBeLessThan(48)
    await page.keyboard.press('Escape')
    await page.mouse.up()

    await go('Agenda')
    const agenda = preview.getByRole('region', { name: 'Support desk calls' })
    await expect(agenda).toBeVisible()
    await page.evaluate(() => {
      window.scrollTo(0, 0)
    })
    await go('Go to Friday morning')
    await expect
      .poll(async () =>
        Math.round(
          await topOf(
            agenda,
            '[data-day="2027-03-12"] [data-part="day-heading"]',
          ),
        ),
      )
      .toBe(0)
    expect(await pageScroll()).toEqual({ x: 0, y: 0 })
  })

  test('shaded times allow moves the app allows, and read as text in both views', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openBusinessHours(page, playgroundUrl)
    const list = preview.getByRole('list', { name: 'Shaded times' })
    await expect(list.getByRole('listitem')).toHaveCount(6)
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })

    // The scheduler asks for a shaded time like any other; the app refuses.
    await row(grid, 'onboarding').focus()
    await page.keyboard.press('Enter')
    await timeField(page).focus()
    await replaceText(page, '7:00 PM')
    await page.keyboard.press('Enter')
    await expect(
      editor(page).locator('[data-scheduler-part="reschedule-error"]'),
    ).toHaveText('The desk is closed at that time.')
    await cancelButton(page).click()
    await expect(row(grid, 'onboarding')).toBeFocused()

    await preview.getByRole('button', { name: 'Agenda' }).click()
    await expect(
      preview.getByRole('region', { name: 'Support desk calls' }),
    ).toBeVisible()
    // One list under each day, March 11 to 17, the weekend's too.
    await expect(list).toHaveCount(7)
    await expect(list.first()).toBeInViewport()
    await expect(list.first().getByRole('listitem')).toHaveText([
      'Desk closed, 12:00 AM to 8:00 AM',
      'Desk closed, 6:00 PM to Friday, March 12 at 8:00 AM',
    ])
    await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`@cross-browser on a phone the agenda starts with its first day, above that day's shaded times, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      const days = ['08', '09', '10', '11', '12']
      const nights = ['08', ...days].map((day, index) => [
        index === 0 ? '2027-02-08T00:00' : `2027-02-${day}T18:00`,
        days[index] ? `2027-02-${days[index]}T08:00` : '2027-02-13T00:00',
      ])
      const lunches = days.map((day) => [
        `2027-02-${day}T12:00`,
        `2027-02-${day}T13:00`,
      ])
      const url = new URL('/scheduler-days.html', playgroundUrl)
      for (const [name, value] of Object.entries({
        from: '2027-02-08',
        to: '2027-02-13',
        view: 'agenda',
        dir,
        shaded: JSON.stringify([...nights, ...lunches]),
        events: JSON.stringify([
          ['Checkup', '2027-02-08T09:00', '2027-02-08T10:00'],
        ]),
      })) {
        url.searchParams.set(name, value)
      }
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(url.href)
      const root = page.locator('[data-ghost-scheduler]')
      await expect(root).toHaveAttribute('data-view', 'agenda')

      const boxOf = async (target: Locator) => {
        const box = await target.boundingBox()
        if (!box) throw new Error('Expected a box')
        return box
      }
      const zone = await boxOf(root.locator('[data-part="time-zone"]'))
      const day = root.locator('[data-part="day"]').first()
      const heading = await boxOf(day.getByRole('heading'))
      const above = heading.y - (zone.y + zone.height)
      expect(above).toBeGreaterThan(0)
      expect(above).toBeLessThan(32)

      const lines = day
        .getByRole('list', { name: 'Shaded times' })
        .getByRole('listitem')
      await expect(lines).toHaveText([
        'Closed, 12:00 AM to 8:00 AM',
        'Closed, 12:00 PM to 1:00 PM',
        'Closed, 6:00 PM to Tuesday, February 9 at 8:00 AM',
      ])
      const event = day.locator('[data-part="item"]')
      await expect(event).toBeInViewport({ ratio: 1 })
      const lastLine = await boxOf(lines.last())
      expect((await boxOf(event)).y).toBeGreaterThan(
        lastLine.y + lastLine.height,
      )

      // Each line sits where its day starts, as the events do.
      const { x, width } = await boxOf(day)
      for (const line of await lines.all()) {
        const box = await boxOf(line)
        expect(
          dir === 'ltr' ? box.x - x : x + width - (box.x + box.width),
        ).toBeCloseTo(0, 0)
      }
      if (test.info().project.name === 'chromium-e2e') {
        await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
      }
    })
  }
})

/*
 * Drawing a new event (spec "Drawing a new event" and its guardrails). The
 * example shows 8:00 AM on June 8 to 6:00 PM on June 9 with a tune-up from
 * 9:00 to 10:30 AM and a wheel build from 1:00 to 3:00 PM on June 8.
 */
test.describe('GhostScheduler drawing @component:GhostScheduler', () => {
  async function openAppointments(page: Page, playgroundUrl: string) {
    const preview = await openExample(
      page,
      playgroundUrl,
      'scheduler/new-appointment',
    )
    const grid = preview.getByRole('grid', { name: 'Repair stand' })
    await grid.scrollIntoViewIfNeeded()
    const draft = grid.locator('[data-part="draft-interval"]')
    const kept = grid.locator('[data-part="selected-interval"]')
    /* The page position of a time, in hours after 8:00 AM. */
    const at = async (hours: number) => {
      const box = await grid.boundingBox()
      if (!box) throw new Error('No grid')
      const top = await grid.evaluate(
        (element) => element.clientTop - element.scrollTop,
      )
      return { x: box.x + box.width * 0.6, y: box.y + top + hours * HOUR }
    }
    const draw = async (from: number, to: number) => {
      const start = await at(from)
      const end = await at(to)
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(end.x, end.y, { steps: 6 })
    }
    const form = page.getByRole('dialog', { name: 'New appointment' })
    return {
      preview,
      grid,
      draft,
      kept,
      at,
      draw,
      form,
      work: form.getByRole('textbox', { name: 'Work' }),
      date: form.getByRole('combobox', { name: 'Date' }),
      start: form.getByRole('combobox', { name: 'Start' }),
      length: form.getByRole('textbox', { name: 'Length in minutes' }),
      add: form.getByRole('button', { name: 'Add appointment' }),
      cancel: form.getByRole('button', { name: 'Cancel' }),
      rows: grid.locator('[data-event-id]'),
    }
  }
  type Appointments = Awaited<ReturnType<typeof openAppointments>>

  const expectTimes = async (
    { form, start, length, date }: Appointments,
    day: string,
    time: string,
    minutes: string,
  ) => {
    await expect(form).toBeVisible()
    await expect(date).toHaveText(day)
    await expect(start).toHaveValue(time)
    await expect(length).toHaveValue(minutes)
  }

  test('a drawn span opens the form with its times, and Cancel leaves nothing @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const example = await openAppointments(page, playgroundUrl)
    const { draw, draft, kept, form, work, cancel, rows } = example
    // 11:05 to 11:50 AM snaps outward to 11:00 AM to 12:00 PM.
    await draw(3 + 5 / 60, 3 + 50 / 60)
    await expect(draft).toHaveText(
      'Tuesday, June 8 at 11:00 AM to Tuesday, June 8 at 12:00 PM',
    )
    expect(
      await draft.evaluate((element) => element.getBoundingClientRect().height),
    ).toBeCloseTo(HOUR, 0)
    await expect(form).toBeHidden()
    await page.mouse.up()
    await expectTimes(example, 'Tuesday, June 8', '11:00 AM', '60')
    await expect(draft).toHaveCount(0)
    await expect(kept).toHaveCount(1)
    await expect(work).toBeFocused()

    await cancel.click()
    await expect(form).toBeHidden()
    await expect(kept).toHaveCount(0)
    await expect(rows).toHaveCount(3)

    // Upwards gives the same span.
    await draw(3 + 50 / 60, 3 + 5 / 60)
    await page.mouse.up()
    await expectTimes(example, 'Tuesday, June 8', '11:00 AM', '60')
  })

  test('a click draws nothing, and focus stays where it was', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, at, form, draft, draw } = await openAppointments(
      page,
      playgroundUrl,
    )
    const button = preview.getByRole('button', { name: 'New appointment' })
    await button.focus()
    const { x, y } = await at(3.5)
    await page.mouse.click(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 3)
    await page.mouse.up()
    await expect(draft).toHaveCount(0)
    await expect(form).toBeHidden()
    await expect(button).toBeFocused()

    await draw(3, 4)
    await expect(draft).toBeVisible()
    await expect(button).toBeFocused()
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(button).toBeFocused()
  })

  test('one pixel inside an event moves it, one pixel outside draws, also on shading', async ({
    page,
    playgroundUrl,
  }) => {
    const example = await openAppointments(page, playgroundUrl)
    const { grid, at, draft, form, cancel } = example
    const tuneUp = row(grid, 'tune-up')
    const box = await tuneUp.boundingBox()
    if (!box) throw new Error('No row')
    const { x } = await at(0)
    const drag = async (y: number, dy: number) => {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x, y + dy, { steps: 6 })
    }

    for (const inside of [box.y + 1, box.y + box.height - 1]) {
      await drag(inside, HOUR / 2)
      await expect(tuneUp).toHaveAttribute('data-state', 'previewing')
      await expect(draft).toHaveCount(0)
      await page.keyboard.press('Escape')
      await page.mouse.up()
    }
    for (const [outside, dy, time] of [
      [box.y - 1, -HOUR / 2 + 2, '8:30 AM'],
      [box.y + box.height + 1, HOUR / 2 - 2, '10:30 AM'],
    ] as const) {
      await drag(outside, dy)
      await expect(draft).toBeVisible()
      await expect(tuneUp).not.toHaveAttribute('data-state', 'previewing')
      await page.mouse.up()
      await expectTimes(example, 'Tuesday, June 8', time, '30')
      await cancel.click()
      await expect(form).toBeHidden()
    }

    // The closed night can be drawn on; the page refuses it on Save.
    await grid.evaluate((element, hour) => {
      element.scrollTop = 9 * hour
    }, HOUR)
    await example.draw(12, 13)
    await page.mouse.up()
    await expectTimes(example, 'Tuesday, June 8', '8:00 PM', '60')
    await example.work.fill('Night job')
    await example.add.click()
    await expect(form).toContainText('The workshop is closed at that time.')
    await expect(example.start).toBeFocused()
  })

  test('Escape, lost capture, blur, a hidden page and another view cancel without a form', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid, at, draw, draft, kept, form } =
      await openAppointments(page, playgroundUrl)
    // Pressed from script: the pointer is busy drawing.
    const show = (name: string) =>
      preview.getByRole('button', { name }).evaluate((button) => {
        ;(button as HTMLElement).click()
      })
    const interruptions: [string, () => Promise<unknown>][] = [
      ['Escape', () => page.keyboard.press('Escape')],
      [
        'lost capture',
        async () => {
          await grid.evaluate((element) => {
            for (const id of [1, 2, 3]) {
              if (element.hasPointerCapture(id)) {
                element.releasePointerCapture(id)
              }
            }
          })
          // The browser reports the loss with the next pointer event.
          const { x, y } = await at(4)
          await page.mouse.move(x, y + 2)
        },
      ],
      [
        'blur',
        () => page.evaluate(() => window.dispatchEvent(new Event('blur'))),
      ],
      [
        'hidden page',
        () =>
          page.evaluate(() => {
            Object.defineProperty(document, 'visibilityState', {
              configurable: true,
              get: () => 'hidden',
            })
            document.dispatchEvent(new Event('visibilitychange'))
            Reflect.deleteProperty(document, 'visibilityState')
          }),
      ],
      ['another view', () => show('Agenda')],
    ]
    for (const [name, interrupt] of interruptions) {
      await draw(3, 4)
      await expect(draft, name).toBeVisible()
      await interrupt()
      await expect(draft, name).toHaveCount(0)
      await page.mouse.up()
      // Long enough for a late call to open the form.
      await page.waitForTimeout(100)
      await expect(form, name).toBeHidden()
      await expect(kept, name).toHaveCount(0)
    }
    await show('Timeline')
    await expect(grid).toBeVisible()
    await expect(draft).toHaveCount(0)
  })

  test('Enter and the exposed methods do nothing while a span is drawn', async ({
    page,
    playgroundUrl,
  }) => {
    const example = await openAppointments(page, playgroundUrl)
    const { grid, draw, draft } = example
    await row(grid, 'tune-up').focus()
    await draw(3, 4)
    await expect(draft).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(editor(page)).toBeHidden()

    /*
     * No page offers these calls during a press, so the test finds the
     * scheduler's public instance through the mounted tree.
     */
    const answers = await page.evaluate(() => {
      interface Node {
        component?: { exposed?: Record<string, unknown>; subTree: Node } | null
        children?: unknown
      }
      const find = (node: Node): Record<string, unknown> | undefined => {
        const exposed = node.component?.exposed
        if (exposed && 'scrollToTime' in exposed) return exposed
        const inner = node.component
          ? [node.component.subTree]
          : Array.isArray(node.children)
            ? (node.children as unknown[]).filter(
                (child): child is Node =>
                  typeof child === 'object' && child !== null,
              )
            : []
        for (const child of inner) {
          const found = find(child)
          if (found) return found
        }
        return undefined
      }
      const root = Array.from(document.querySelectorAll('*')).find(
        (element) => '__vue_app__' in element && '_vnode' in element,
      ) as unknown as { _vnode: Node } | undefined
      const exposed = root && find(root._vnode)
      if (!exposed) throw new Error('No scheduler instance')
      const call = (name: string, argument: unknown) =>
        (exposed[name] as (value: unknown) => unknown)(argument)
      return [call('openReschedule', 'tune-up'), call('focusEvent', 'wheel')]
    })
    expect(answers).toEqual([false, false])
    await expect(row(grid, 'tune-up')).toBeFocused()
    await expect(draft).toBeVisible()
    await page.mouse.up()
    await expectTimes(example, 'Tuesday, June 8', '11:00 AM', '60')
  })

  test('a taken time keeps the form and adds nothing; another time is added and focused', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid, draw, form, work, start, add, rows, kept } =
      await openAppointments(page, playgroundUrl)
    // Drawn from the free hour into the wheel build.
    await draw(4, 5.5)
    await page.mouse.up()
    await page.keyboard.type('Flat tire')
    await page.keyboard.press('Enter')
    await expect(form).toContainText(
      'The stand is taken by Wheel build at that time.',
    )
    await expect(start).toBeFocused()
    await expect(start).toHaveAttribute('aria-invalid', 'true')
    await expect(work).toHaveValue('Flat tire')
    await expect(rows).toHaveCount(3)
    await expect(kept).toHaveCount(1)

    await start.fill('11:00 AM')
    await add.click()
    await expect(form).toBeHidden()
    await expect(rows).toHaveCount(4)
    await expect(kept).toHaveCount(0)
    const added = row(grid, 'new-1')
    await expect(added).toBeFocused()
    await expect(added).toHaveAccessibleName(
      'Flat tire Tuesday, June 8 at 11:00 AM to Tuesday, June 8 at 12:30 PM, 1 hour 30 minutes',
    )
  })

  for (const view of ['timeline', 'agenda'] as const) {
    test(`the New appointment form works by keyboard in the ${view}`, async ({
      page,
      playgroundUrl,
    }) => {
      const example = await openAppointments(page, playgroundUrl)
      const { preview, grid, form, work, date, start, length } = example
      const button = preview.getByRole('button', { name: 'New appointment' })
      if (view === 'agenda') {
        await preview.getByRole('button', { name: 'Agenda' }).focus()
        await page.keyboard.press('Enter')
        await expect(
          preview.getByRole('region', { name: 'Repair stand' }),
        ).toBeVisible()
      }
      await button.focus()
      await page.keyboard.press('Enter')
      await expect(work).toBeFocused()
      await expectNoAxeViolations(page, { include: '[role="dialog"]' })

      // Canceling returns to the button.
      await page.keyboard.press('Escape')
      await expect(form).toBeHidden()
      await expect(button).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(work).toBeFocused()
      // Without a title nothing is added.
      await page.keyboard.press('Enter')
      await expect(form).toContainText('Enter what the appointment is for.')
      await expect(work).toBeFocused()
      await page.keyboard.type('New chain')
      await page.keyboard.press('Tab')
      await expect(date).toBeFocused()
      await page.keyboard.press('Enter')
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(date).toHaveText('Wednesday, June 9')
      await page.keyboard.press('Tab')
      await expect(start).toBeFocused()
      await page.keyboard.type('1:30 pm')
      await expect(start).toHaveValue('1:30 pm')
      await length.focus()
      await replaceText(page, '45')
      await page.keyboard.press('Enter')
      await expect(form).toBeHidden()
      const added =
        view === 'timeline' ? row(grid, 'new-1') : item(preview, 'new-1')
      await expect(added).toContainText('New chain')
      await expect(added).toContainText('1:30 PM')
      await expect(added).toContainText('45 minutes')
      if (view === 'timeline') await expect(added).toBeFocused()
      else await expect(added.locator(':focus')).toHaveCount(1)
      await expect(added).toBeInViewport()
      await expectNoAxeViolations(page, { include: '[data-ghost-scheduler]' })
    })
  }

  test.describe('touch', () => {
    test.use({ hasTouch: true })

    test('a swipe scrolls, a tap does nothing, a hold draws and a second touch cancels', async ({
      page,
      playgroundUrl,
    }) => {
      const example = await openAppointments(page, playgroundUrl)
      const { grid, at, draft, form, cancel } = example
      const touch = touchscreen(await page.context().newCDPSession(page))

      const from = await at(4.5)
      await touch.start(from.x, from.y)
      for (let step = 1; step <= 6; step += 1) {
        await touch.move(from.x, from.y - step * 10)
      }
      await touch.end()
      await expect.poll(() => gridScroll(grid)).toBeGreaterThan(0)
      await page.waitForTimeout(600)
      await grid.evaluate((element) => {
        element.scrollTop = 0
      })
      const free = await at(3)
      await touch.start(free.x, free.y + 1)
      await touch.end()
      await expect(draft).toHaveCount(0)
      await expect(form).toBeHidden()

      await touch.start(free.x, free.y + 1)
      await page.waitForTimeout(650)
      for (let step = 1; step <= 4; step += 1) {
        await touch.move(free.x, free.y + (step * (HOUR - 2)) / 4)
      }
      await expect(draft).toBeVisible()
      expect(await gridScroll(grid)).toBe(0)
      await touch.end()
      await expectTimes(example, 'Tuesday, June 8', '11:00 AM', '60')
      await cancel.click()
      await expect(form).toBeHidden()

      await touch.start(free.x, free.y + 1)
      await page.waitForTimeout(650)
      await touch.move(free.x, free.y + HOUR / 2)
      await expect(draft).toBeVisible()
      await touch.second(free.x, free.y + HOUR / 2, {
        x: free.x + 40,
        y: free.y,
      })
      await expect(draft).toHaveCount(0)
      await touch.end()
      await page.waitForTimeout(100)
      await expect(form).toBeHidden()
    })
  })
})
