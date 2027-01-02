import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * The example for recurring appointments (docs/components/scheduler-spec.md,
 * "Answered with examples"), with the `canceled` outcome in a browser (trace 5
 * of the 0.10.0 additions).
 */

const item = (scope: Locator, id: string) =>
  scope.locator(`[data-part="item"][data-event-id="${id}"]`)
const row = (scope: Locator, id: string) =>
  scope.locator(`[data-part="row"][data-event-id="${id}"]`)
const editor = (page: Page) => page.getByRole('dialog', { name: /^Reschedule/ })
const status = (scope: Locator) =>
  scope.locator('[data-ghost-scheduler] > [data-part="status"]')

/* Opens the editor from the agenda by keyboard and types a new start. */
async function reschedule(
  page: Page,
  preview: Locator,
  id: string,
  change: { date?: string; time?: string },
): Promise<void> {
  await item(preview, id).getByRole('button').focus()
  await page.keyboard.press('Enter')
  await expect(editor(page)).toBeVisible()
  if (change.date !== undefined) {
    await editor(page).getByRole('textbox', { name: 'Date' }).focus()
    await page.keyboard.press('ControlOrMeta+A')
    await page.keyboard.type(change.date)
  }
  if (change.time !== undefined) {
    await editor(page).getByLabel('Start time').focus()
    await page.keyboard.press('ControlOrMeta+A')
    await page.keyboard.type(change.time)
  }
  await editor(page).getByRole('button', { name: 'Save' }).focus()
  await page.keyboard.press('Enter')
}

test.describe('Weekly series example @component:GhostScheduler', () => {
  async function openSeries(
    page: Page,
    playgroundUrl: string,
    view: 'Agenda' | 'Timeline' = 'Agenda',
  ) {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'scheduler/weekly-series',
    )
    // It starts on the timeline, at the first morning of the week.
    await expect(row(preview, 'sync-1')).toBeInViewport({ ratio: 1 })
    if (view === 'Agenda') {
      await preview.getByRole('button', { name: 'Agenda' }).click()
    }
    const question = page.getByRole('dialog', { name: 'Move Weekly sync' })
    const next = preview.getByRole('button', { name: 'Next week' })
    /* The Weekly sync's times in week `week` of the series, as text. */
    const expectSync = (week: number, text: string) =>
      expect(item(preview, `sync-${String(week)}`)).toContainText(text)
    return { preview, question, next, expectSync }
  }

  test('Escape in the question keeps the editor and its times, with nothing announced @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, question, expectSync } = await openSeries(
      page,
      playgroundUrl,
    )
    // Everything that the scheduler's status regions ever say.
    await page.evaluate(() => {
      const said: string[] = []
      Object.assign(window, { said })
      new MutationObserver(() => {
        for (const region of document.querySelectorAll('[data-part="status"]'))
          if (region.textContent.trim()) said.push(region.textContent.trim())
      }).observe(document.body, {
        childList: true,
        characterData: true,
        subtree: true,
      })
    })
    await reschedule(page, preview, 'sync-1', { time: '10:30 AM' })
    await expect(question).toBeVisible()
    await expect(question).toContainText(
      'From Monday 9:00 AM to Monday 10:30 AM.',
    )
    await page.keyboard.press('Escape')
    await expect(question).toBeHidden()
    await expect(editor(page)).toBeVisible()
    await expect(editor(page).getByLabel('Start time')).toHaveValue('10:30 AM')
    await expect(
      editor(page).getByRole('button', { name: 'Save' }),
    ).toBeFocused()
    await expect(editor(page).getByRole('alert')).toHaveCount(0)
    await expectSync(1, '9:00 AM to 9:45 AM')
    expect(
      await page.evaluate(() => (window as unknown as { said: string[] }).said),
    ).toEqual([])

    // The editor works on: Save asks again.
    await page.keyboard.press('Enter')
    await expect(question).toBeVisible()
    await question.getByRole('button', { name: 'Only this one' }).focus()
    await page.keyboard.press('Enter')
    await expect(question).toBeHidden()
    await expect(editor(page)).toBeHidden()
    await expect(item(preview, 'sync-1').getByRole('button')).toBeFocused()
    await expect(status(preview)).toHaveText(
      'Weekly sync moved to Monday, March 8 at 10:30 AM to Monday, March 8 at 11:15 AM.',
    )
  })

  test('each answer changes the weeks it names, at the same local time after the clocks change', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, question, next, expectSync } = await openSeries(
      page,
      playgroundUrl,
    )
    const previous = preview.getByRole('button', { name: 'Previous week' })
    const answer = async (name: string) => {
      await question.getByRole('button', { name }).click()
      await expect(editor(page)).toBeHidden()
    }
    // The clocks go forward on March 14, between these two Mondays.
    await expectSync(1, '9:00 AM to 9:45 AM')
    await next.click()
    await expect(preview.getByText('Week of March 15, 2027')).toBeVisible()
    await expectSync(2, '9:00 AM to 9:45 AM')

    await reschedule(page, preview, 'sync-2', { time: '11:00 AM' })
    await answer('Only this one')
    await expectSync(2, '11:00 AM to 11:45 AM')
    await next.click()
    await expectSync(3, '9:00 AM to 9:45 AM')

    await reschedule(page, preview, 'sync-3', { time: '8:00 AM' })
    await answer('This and the following')
    await next.click()
    await expectSync(4, '8:00 AM to 8:45 AM')
    await previous.click()
    await previous.click()
    await expectSync(2, '11:00 AM to 11:45 AM')
    await previous.click()
    await expectSync(1, '9:00 AM to 9:45 AM')

    await reschedule(page, preview, 'sync-1', { time: '1:00 PM' })
    await answer('All of them')
    for (const week of [1, 2, 3, 4]) {
      await expectSync(week, '1:00 PM to 1:45 PM')
      await next.click()
    }
  })

  test('a single appointment is saved without a question', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview } = await openSeries(page, playgroundUrl)
    await reschedule(page, preview, 'fire-drill', { time: '3:00 PM' })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(item(preview, 'fire-drill')).toContainText(
      '3:00 PM to 3:30 PM',
    )
  })

  test('a canceled drop puts the event back, with focus on it', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, question } = await openSeries(
      page,
      playgroundUrl,
      'Timeline',
    )
    const target = row(preview, 'sync-1')
    await target.scrollIntoViewIfNeeded()
    const before = await target.boundingBox()
    if (!before) throw new Error('The row is not rendered')
    const x = before.x + before.width / 2
    const y = before.y + 8
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 48, { steps: 6 })
    await page.mouse.up()
    await expect(question).toContainText(
      'From Monday 9:00 AM to Monday 10:00 AM.',
    )
    await question.getByRole('button', { name: 'Cancel' }).click()
    await expect(question).toBeHidden()
    await expect(target).toBeFocused()
    await expect(target).toHaveAccessibleName(
      'Weekly sync Monday, March 8 at 9:00 AM to Monday, March 8 at 9:45 AM, 45 minutes',
    )
    expect((await target.boundingBox())?.y).toBeCloseTo(before.y, 0)
    await expect(status(preview)).toHaveText('')
  })

  test('passes axe with the question open', async ({ page, playgroundUrl }) => {
    const { preview, question } = await openSeries(page, playgroundUrl)
    await reschedule(page, preview, 'sync-1', { time: '10:30 AM' })
    await expect(question).toBeVisible()
    await expectNoAxeViolations(page)
  })
})
