import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * The example of a month (docs/components/scheduler-spec.md, "Answered with
 * examples"): a calendar whose days show titles, and have them in their names
 * through `cellText` (docs/components/calendar-spec.md#calendar-cell-text).
 */

const WIDE = { width: 1280, height: 900 }
const NARROW = { width: 320, height: 900 }
const CROWDED = 'Wednesday, December 15, 2027, 15 Yoga Seniors lunch 2 more'

const item = (preview: Locator, id: string) =>
  preview.locator(`[data-part="item"][data-event-id="${id}"]`)

async function open(
  page: Page,
  playgroundUrl: string,
  mode: 'light' | 'dark' = 'light',
) {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'scheduler/month-overview',
    { mode },
  )
  return {
    preview,
    summary: preview.locator('.month-overview__summary'),
    cell: (name: string) =>
      preview.getByRole('gridcell', { name, exact: true }),
    items: preview.locator('[data-part="item"]'),
  }
}

test.describe('Month overview example @component:GhostScheduler @component:GhostCalendar', () => {
  test('keys reach a crowded day and the next year, and the agenda follows @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, summary, cell, items } = await open(page, playgroundUrl)
    const crowded = cell(CROWDED)
    await expect(crowded.locator('.month-overview__title')).toHaveText([
      'Yoga',
      'Seniors lunch',
      '2 more',
    ])
    await expect(summary).toHaveText('Wednesday, December 15: 4 bookings.')
    await expect(items).toHaveCount(4)

    // December 15 + 2 weeks + 2 days is December 31.
    await crowded.focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(
      cell('Friday, December 31, 2027, 31 New Year party'),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(summary).toHaveText('Friday, December 31: 1 booking.')
    await expect(item(preview, 'party')).toBeVisible()

    await page.keyboard.press('ArrowRight')
    // The party ends at 1:00 AM, so it is on January 1 too.
    await expect(
      cell('Saturday, January 1, 2028, 1 New Year party'),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(summary).toHaveText('Saturday, January 1: 1 booking.')
    await expect(item(preview, 'party')).toBeVisible()

    await page.keyboard.press('ArrowRight')
    await expect(cell('Sunday, January 2, 2028')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(summary).toHaveText('Sunday, January 2: no bookings.')
    await expect(items).toHaveCount(0)
  })

  test('a booking moved to another month takes the calendar, the agenda and focus with it', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, summary, cell } = await open(page, playgroundUrl)
    await item(preview, 'council').getByRole('button').focus()
    await page.keyboard.press('Enter')
    const editor = page.getByRole('dialog', { name: /^Reschedule/ })
    await expect(editor).toBeVisible()
    await editor.getByRole('textbox', { name: 'Date' }).focus()
    await page.keyboard.press('ControlOrMeta+A')
    await page.keyboard.type('2028-01-05')
    await editor.getByRole('button', { name: 'Save' }).focus()
    await page.keyboard.press('Enter')

    await expect(editor).toBeHidden()
    await expect(summary).toHaveText('Wednesday, January 5: 1 booking.')
    await expect(cell('Wednesday, January 5, 2028, 5 Council')).toBeVisible()
    await expect(item(preview, 'council').getByRole('button')).toBeFocused()
    await expect(
      preview.locator('[data-ghost-scheduler] > [data-part="status"]'),
    ).toContainText('Council moved to')
  })

  test('narrow: a mark replaces the titles, which stay in the name, and nothing scrolls sideways', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(NARROW)
    const { cell } = await open(page, playgroundUrl)
    await expect(cell(CROWDED).getByText('Yoga')).toBeHidden()
    await expect(cell(CROWDED).locator('.month-overview__mark')).toBeVisible()
    await expect(
      cell('Thursday, December 16, 2027').locator('.month-overview__mark'),
    ).toHaveCount(0)
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0)
  })

  for (const [size, viewport] of Object.entries({ WIDE, NARROW })) {
    for (const mode of ['light', 'dark'] as const) {
      test(`passes axe ${size.toLowerCase()} in ${mode} mode`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize(viewport)
        const { cell } = await open(page, playgroundUrl, mode)
        await expect(cell(CROWDED)).toBeVisible()
        await expectNoAxeViolations(page)
      })
    }
  }
})
