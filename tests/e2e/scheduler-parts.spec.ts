import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

// A change is at its end at once. `scheduler-motion.spec.ts` has what moves.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

/*
 * The parts of GhostScheduler in a browser
 * (docs/components/scheduler-spec.md#scheduler-0-12-parts): an editor of the
 * page in place of the built-in one, parts in elements of the page, and a page
 * with one view. That GhostScheduler is the same arrangement is a unit test
 * (packages/vue/src/scheduler-parts.test.ts).
 */

const event = (scope: Locator, id: string) =>
  scope.locator(`[data-event-id="${id}"]`)
const status = (scope: Locator) =>
  scope.locator('[data-ghost-scheduler] > [data-part="status"]')

/** Drags an event by its title. The theme's hour is 48 pixels high. */
async function drag(
  page: Page,
  handle: Locator,
  to: { x?: number; y?: number },
): Promise<void> {
  const box = await handle.boundingBox()
  if (!box) throw new Error('The event is not in the page.')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 1, y + 8)
  await page.mouse.move(x + (to.x ?? 0), y + (to.y ?? 0), { steps: 4 })
  await page.mouse.up()
}

test.describe('Scheduler with an editor of the page @component:GhostScheduler', () => {
  async function openClinic(page: Page, playgroundUrl: string) {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'scheduler/own-editor',
    )
    const dialog = page.getByRole('dialog', { name: 'Move Vaccine, Mei' })
    return { preview, dialog, vaccine: event(preview, 'vaccine') }
  }

  test('Enter opens it, a refusal keeps it open, and the focus goes back to the event @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, dialog, vaccine } = await openClinic(page, playgroundUrl)
    await vaccine.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await expect(dialog).toContainText('Now 9:30 AM to 10:00 AM.')
    await expectNoAxeViolations(page)

    const move = dialog.getByRole('button', { name: 'Move visit' })
    const time = (name: string) => dialog.getByRole('radio', { name })
    // From the last time up: in Safari, arrows do not go around the ends.
    await time('12:30 PM').focus()
    await page.keyboard.press('ArrowUp')
    await expect(time('11:30 AM')).toBeChecked()
    await move.focus()
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('alert')).toHaveText(
      'The doctor is out from 11:30 AM to noon.',
    )
    await expect(vaccine).toContainText('9:30 AM')

    await time('11:30 AM').focus()
    await page.keyboard.press('ArrowUp')
    await expect(time('10:00 AM')).toBeChecked()
    await move.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(vaccine).toBeFocused()
    await expect(vaccine).toContainText('10:00 AM to 10:30 AM')
    await expect(status(preview)).toHaveText(
      'Vaccine, Mei moved to 10:00 AM to 10:30 AM.',
    )
  })

  test('Reschedule opens it, Escape closes it with the focus on the event, and a drag asks by itself @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { dialog, preview, vaccine } = await openClinic(page, playgroundUrl)
    await vaccine.focus()
    await vaccine.getByRole('button', { name: /^Reschedule/ }).click()
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(vaccine).toBeFocused()

    await drag(page, vaccine.locator('[data-part="title"]'), { y: -24 })
    await expect(vaccine).toContainText('9:00 AM to 9:30 AM')
    await expect(dialog).toBeHidden()
    await expect(status(preview)).toHaveText(
      'Vaccine, Mei moved to 9:00 AM to 9:30 AM.',
    )
  })
})

test.describe('Scheduler parts in a layout of the page @component:GhostScheduler', () => {
  async function openDesk(page: Page, playgroundUrl: string) {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'scheduler/own-layout',
    )
    return {
      preview,
      choir: event(preview, 'choir'),
      panel: preview.getByRole('complementary', { name: 'To confirm' }),
      show: (name: string) => preview.getByText(name, { exact: true }).click(),
    }
  }

  test('a drag to another room works in an element of the page @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { choir, preview } = await openDesk(page, playgroundUrl)
    const hall = await event(preview, 'chess').boundingBox()
    const studio = await event(preview, 'pottery').boundingBox()
    if (!hall || !studio) throw new Error('The rooms are not in the page.')
    // Free in the studio from 1:00 PM, after Pottery.
    await drag(page, choir.locator('[data-part="title"]'), {
      x: studio.x - hall.x,
      y: 192,
    })
    await expect(status(preview)).toHaveText(
      'Choir moved to Studio, 2:00 PM to 4:00 PM.',
    )
    await expect(choir).toBeFocused()
  })

  test('the panel moves the focus to an event and opens the editor in each view @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { choir, panel, preview, show } = await openDesk(page, playgroundUrl)
    const editor = page.getByRole('dialog', { name: /^Reschedule/ })
    await expectNoAxeViolations(page)

    await panel.getByRole('button', { name: 'Confirm Choir' }).press('Enter')
    await expect(choir).toBeFocused()
    await expect(status(preview)).toHaveText('Choir is confirmed.')
    await expect(panel).toContainText('Every booking shown is confirmed.')

    for (const [view, part] of [
      ['Days', 'timeline'],
      ['List', 'agenda'],
    ] as const) {
      await show(view)
      await expect(preview.locator(`[data-part="${part}"]`)).toBeVisible()
      await expect(
        preview.locator('[data-part="timeline"], [data-part="agenda"]'),
      ).toHaveCount(1)
      await panel.getByRole('button', { name: 'Move Dance' }).press('Enter')
      await expect(editor).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(editor).toBeHidden()
      // On the row in the days, and on the event's button in the list.
      await expect
        .poll(() =>
          event(preview, 'dance').evaluate((element) =>
            element.contains(document.activeElement),
          ),
        )
        .toBe(true)
      await expectNoAxeViolations(page)
    }
  })
})

test('a page with only the agenda has no timeline and nothing to move @component:GhostScheduler', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'scheduler/only-agenda',
  )
  await expect(
    preview.getByRole('region', { name: 'Your shifts' }),
  ).toBeVisible()
  await expect(preview.getByRole('grid')).toHaveCount(0)
  await expect(preview.getByRole('button')).toHaveCount(0)
  await expect(event(preview, 'sorting')).toContainText('Warehouse, door 3')
  await expect(preview).toContainText('No shift on this day')
  await expectNoAxeViolations(page)
})
