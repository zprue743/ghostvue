import type { CDPSession, Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { ganttBar, ganttLane, ganttRow, ganttView } from '../support/gantt'
import {
  expect,
  gotoPlaygroundSection,
  playgroundTest as test,
} from '../support/playground'

/* Day column widths of the fixtures' stylesheets (1.75rem and 1.5rem). */
const EXAMPLE_DAY = 28
const REFERENCE_DAY = 24

/*
 * GhostGantt keyboard, focus, and Edit dates evidence
 * (docs/components/gantt-spec.md, "Test plan", browser tests for the timeline
 * and Edit dates delivery). Every case presses the documented key and asserts
 * real focus with `toBeFocused()` and ARIA state. Gesture cases drag real
 * bars and edges with the mouse and, through the Chrome DevTools Protocol,
 * with touch, and assert requests, visible dates, announcements, focus, and
 * scroll positions.
 */

async function centerOf(target: Locator): Promise<{ x: number; y: number }> {
  await target.scrollIntoViewIfNeeded()
  const box = await target.boundingBox()
  if (!box) throw new Error('Gesture target is not rendered')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** Presses `target` with the mouse and moves `days` day columns, holding the button. */
async function pressAndDrag(
  page: Page,
  target: Locator,
  days: number,
  dayWidth: number,
): Promise<{ x: number; y: number }> {
  const start = await centerOf(target)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + days * dayWidth, start.y, { steps: 8 })
  return start
}

/** The GanttReference playground section, which lists requests without applying them. */
async function openReference(page: Page, playgroundUrl: string) {
  await gotoPlaygroundSection(page, playgroundUrl, 'Gantt')
  const section = page.getByTestId('gantt-reference')
  await section.scrollIntoViewIfNeeded()
  const chart = section.getByRole('treegrid', { name: 'Release plan' })
  await expect(chart).toBeVisible()
  return {
    section,
    chart,
    requests: section.getByTestId('gantt-reference-requests').locator('li'),
    status: section.locator('[data-part="status"]'),
  }
}

/** One-finger touch through CDP, so pointer events carry pointerType "touch". */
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

async function openChart(
  page: Page,
  playgroundUrl: string,
  id: 'gantt/release-plan' | 'gantt/edit-dates',
  name: string,
): Promise<Locator> {
  const preview = await waitForExamplePreview(page, playgroundUrl, id)
  const chart = preview.getByRole('treegrid', { name })
  await expect(chart).toBeVisible()
  return chart
}

test.describe('GhostGantt @component:GhostGantt', () => {
  test('navigation keys: Tab entry and exit, arrows, Home, End, Ctrl+Home, Ctrl+End, Page keys', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openChart(
      page,
      playgroundUrl,
      'gantt/release-plan',
      'Release plan',
    )
    const release = ganttRow(chart, 'Release')
    const design = ganttRow(chart, 'Design')
    const build = ganttRow(chart, 'Build')
    const docs = ganttRow(chart, 'Docs')

    // One Tab stop: the first row.
    await release.evaluate((element) => {
      const before = document.createElement('button')
      before.textContent = 'Before'
      before.id = 'gantt-before'
      element.closest('[data-ghost-gantt]')?.before(before)
    })
    await page.locator('#gantt-before').focus()
    await page.keyboard.press('Tab')
    await expect(release).toBeFocused()
    await expect(release).toHaveAttribute('aria-level', '1')
    await expect(release).toHaveAttribute('aria-expanded', 'true')

    await page.keyboard.press('ArrowUp')
    await expect(release).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(design).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(build).toBeFocused()
    await expect(build).toHaveAccessibleName('Build June 4 to June 6, 3 days')
    await expect(build).toHaveAccessibleDescription(
      'After Design finishes (finish-to-start) Before Review starts (finish-to-start)',
    )
    await page.keyboard.press('End')
    await expect(docs).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(docs).toBeFocused()
    await page.keyboard.press('Home')
    await expect(release).toBeFocused()
    await page.keyboard.press('Control+End')
    await expect(docs).toBeFocused()
    await page.keyboard.press('Control+Home')
    await expect(release).toBeFocused()
    await page.keyboard.press('PageDown')
    await expect(release).not.toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(release).toBeFocused()

    // Re-entry returns to the remembered row; Tab and Shift+Tab leave.
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Shift+Tab')
    await expect(page.locator('#gantt-before')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(design).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(chart.locator(':focus')).toHaveCount(0)
    await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })
  })

  test('hierarchy keys: ArrowRight and ArrowLeft expand, collapse, and move in LTR and RTL', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openChart(
      page,
      playgroundUrl,
      'gantt/release-plan',
      'Release plan',
    )
    const release = ganttRow(chart, 'Release')
    const design = ganttRow(chart, 'Design')
    const launch = ganttRow(chart, 'Launch')

    await design.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(release).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(release).toHaveAttribute('aria-expanded', 'false')
    await expect(design).toHaveCount(0)
    await expect(release).toBeFocused()
    await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })
    await page.keyboard.press('ArrowRight')
    await expect(release).toHaveAttribute('aria-expanded', 'true')
    await expect(release).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(design).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(design).toBeFocused()

    // Launch reads what blocks it, including the link to a missing task.
    await launch.focus()
    await expect(launch).toHaveAccessibleName('Launch Milestone, June 9')
    await expect(launch).toHaveAccessibleDescription(
      'After Review finishes (finish-to-start) After a missing task, qa, finishes (finish-to-start; not in this schedule)',
    )

    // RTL, read from the root's computed direction at keypress.
    await chart.evaluate((element) => {
      element.closest('[data-ghost-gantt]')?.setAttribute('dir', 'rtl')
    })
    await design.focus()
    await page.keyboard.press('ArrowRight')
    await expect(release).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(release).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('ArrowLeft')
    await expect(release).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('ArrowLeft')
    await expect(design).toBeFocused()
  })

  test('selection: Space selects the focused row and arrows never change selection', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openChart(
      page,
      playgroundUrl,
      'gantt/edit-dates',
      'Editable release plan',
    )
    const design = ganttRow(chart, 'Design')
    const build = ganttRow(chart, 'Build')

    await design.focus()
    await expect(design).toHaveAttribute('aria-selected', 'false')
    await page.keyboard.press('Space')
    await expect(design).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(build).toBeFocused()
    await expect(design).toHaveAttribute('aria-selected', 'true')
    await expect(build).toHaveAttribute('aria-selected', 'false')
    await page.keyboard.press('Space')
    await expect(build).toHaveAttribute('aria-selected', 'true')
    await expect(design).toHaveAttribute('aria-selected', 'false')
  })

  test('Edit dates: Enter and F2 open the editor, Escape and Cancel discard, Save proposes once and the app accepts', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openChart(
      page,
      playgroundUrl,
      'gantt/edit-dates',
      'Editable release plan',
    )
    const release = ganttRow(chart, 'Release')
    const build = ganttRow(chart, 'Build')
    const review = ganttRow(chart, 'Review')
    const dialog = page.getByRole('dialog', { name: 'Edit dates: Build' })
    const status = page.locator('[data-part="status"]')

    // A read-only row has no editor.
    await release.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toHaveCount(0)

    // Escape discards.
    await build.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    const start = dialog.getByLabel('Start', { exact: true })
    const finish = dialog.getByLabel('Finish', { exact: true })
    await expect(start).toBeFocused()
    await expect(start).toHaveValue('2027-06-04')
    await expect(finish).toHaveValue('2027-06-06')
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })
    // Tab commits the typed date (Escape in a field with uncommitted text
    // belongs to the date picker), then Escape closes the editor.
    await finish.fill('2027-06-08')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(build).toBeFocused()
    await expect(build).toHaveAccessibleName('Build June 4 to June 6, 3 days')

    // Cancel discards.
    await page.keyboard.press('F2')
    await expect(start).toBeFocused()
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(build).toBeFocused()

    // Tab reaches Cancel before Save.
    await page.keyboard.press('Enter')
    await finish.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Save' })).toBeFocused()

    // Structural validation keeps the editor open.
    await finish.fill('2027-06-02')
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toBeVisible()
    await expect(finish).toHaveAttribute('aria-invalid', 'true')
    await expect(finish).toHaveAccessibleDescription(
      /Finish must be on or after start\./,
    )

    // Save closes, returns focus, and the application accepts.
    await finish.fill('2027-06-08')
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(build).toBeFocused()
    await expect(build).toHaveAccessibleName('Build June 4 to June 8, 5 days')
    await expect(review).toHaveAccessibleName('Review June 9, 1 day')
    await expect(status).toHaveText(
      /Review and Launch moved to keep their dependencies\./,
    )
    await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })
  })

  test('rejected edit: authoritative dates, visible and announced reason, retry available', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openChart(
      page,
      playgroundUrl,
      'gantt/edit-dates',
      'Editable release plan',
    )
    const design = ganttRow(chart, 'Design')
    const dialog = page.getByRole('dialog', { name: 'Edit dates: Design' })

    await design.focus()
    await page.keyboard.press('Enter')
    await dialog.getByLabel('Finish', { exact: true }).fill('2027-06-26')
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(design).toBeFocused()
    const message = 'Design not moved: the release freeze starts June 25.'
    await expect(design).toHaveAttribute('data-invalid', '')
    await expect(design).toContainText(message)
    await expect(design).toHaveAccessibleDescription(new RegExp(message))
    await expect(page.locator('[data-part="status"]')).toHaveText(message)
    await expect(design).toHaveAccessibleName('Design June 1 to June 3, 3 days')
    await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })

    // The editor shows the reason for recovery.
    await page.keyboard.press('Enter')
    await expect(dialog.getByText(message)).toBeVisible()
    await expect(
      dialog.getByLabel('Start', { exact: true }),
    ).toHaveAccessibleDescription(new RegExp(message))
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })
    await page.keyboard.press('Escape')
    await expect(design).toBeFocused()
  })

  test('narrow viewport: the chart scrolls horizontally and the page does not', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 400, height: 800 })
    const chart = await openChart(
      page,
      playgroundUrl,
      'gantt/release-plan',
      'Release plan',
    )
    const overflow = await ganttView(chart).evaluate((element) => ({
      chart: element.scrollWidth > element.clientWidth,
      page:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    }))
    expect(overflow).toEqual({ chart: true, page: false })
    await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })
  })

  test('pointer drag: move, start and finish resize, day snapping, one request on release, click only focuses', async ({
    page,
    playgroundUrl,
  }) => {
    const { section, chart, requests, status } = await openReference(
      page,
      playgroundUrl,
    )
    const design = ganttRow(chart, 'Design')
    const build = ganttRow(chart, 'Build')
    const outside = section.getByRole('button', { name: 'Reset' })
    await outside.focus()
    const scroll = await page.evaluate(() => window.scrollY)

    // Pressing does not move focus; activation does. Snapping rounds at half
    // a day: 1.4 columns preview one day, 2.6 preview three.
    const bar = ganttBar(chart, 'Design')
    const start = await centerOf(bar)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await expect(outside).toBeFocused()
    await page.mouse.move(start.x + 1.4 * REFERENCE_DAY, start.y, { steps: 4 })
    await expect(design).toBeFocused()
    await expect(bar).toHaveAttribute('data-state', 'previewing')
    await expect(design).toHaveAccessibleName('Design June 2 to June 4, 3 days')
    await page.mouse.move(start.x + 2.6 * REFERENCE_DAY, start.y, { steps: 4 })
    await expect(design).toHaveAccessibleName('Design June 4 to June 6, 3 days')
    await page.mouse.move(start.x + 2 * REFERENCE_DAY, start.y, { steps: 4 })
    await expect(design).toHaveAccessibleName('Design June 3 to June 5, 3 days')
    await expect(requests).toHaveCount(0)
    await page.mouse.up()
    await expect(requests).toHaveText([
      'design: move, 2027-06-03 to 2027-06-05',
    ])
    // The request is not shown as accepted; the reference never applies it.
    await expect(bar).not.toHaveAttribute('data-state', 'previewing')
    await expect(design).toHaveAccessibleName('Design June 1 to June 3, 3 days')
    await expect(design).toBeFocused()
    await expect(status).toHaveText('')
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll)

    // Finish edge from June 6 to June 8, start edge from June 4 to June 2.
    await pressAndDrag(
      page,
      ganttBar(chart, 'Build', 'finish-edge'),
      2,
      REFERENCE_DAY,
    )
    await expect(build).toHaveAccessibleName('Build June 4 to June 8, 5 days')
    await page.mouse.up()
    await pressAndDrag(
      page,
      ganttBar(chart, 'Build', 'start-edge'),
      -2,
      REFERENCE_DAY,
    )
    await expect(build).toHaveAccessibleName('Build June 2 to June 6, 5 days')
    await page.mouse.up()
    // A resize keeps at least one day.
    await pressAndDrag(
      page,
      ganttBar(chart, 'Build', 'start-edge'),
      6,
      REFERENCE_DAY,
    )
    await expect(build).toHaveAccessibleName('Build June 6, 1 day')
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(requests).toHaveText([
      'design: move, 2027-06-03 to 2027-06-05',
      'build: change-finish, 2027-06-04 to 2027-06-08',
      'build: change-start, 2027-06-02 to 2027-06-06',
    ])

    // A click without movement focuses the row and proposes nothing.
    await outside.focus()
    await ganttBar(chart, 'Launch', 'milestone').click()
    await expect(ganttRow(chart, 'Launch')).toBeFocused()
    await expect(requests).toHaveCount(3)
    // So does one on a bar that cannot be dragged, and the keys go on from there.
    await ganttBar(chart, 'Release').click()
    await expect(ganttRow(chart, 'Release')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(ganttRow(chart, 'Design')).toBeFocused()

    // RTL: later dates are to the left.
    await section.getByRole('button', { name: 'Direction: ltr' }).click()
    await pressAndDrag(
      page,
      ganttBar(chart, 'Launch', 'milestone'),
      -2,
      REFERENCE_DAY,
    )
    await expect(ganttRow(chart, 'Launch')).toHaveAccessibleName(
      'Launch Milestone, June 11',
    )
    await page.mouse.up()
    await expect(requests.last()).toHaveText('launch: move, 2027-06-11')
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll)
  })

  for (const direction of ['ltr', 'rtl'] as const) {
    test(`drawing dates in an empty row proposes what Edit dates proposes (${direction})`, async ({
      page,
      playgroundUrl,
    }) => {
      const { section, chart, requests } = await openReference(
        page,
        playgroundUrl,
      )
      if (direction === 'rtl') {
        await section.getByRole('button', { name: 'Direction: ltr' }).click()
      }
      const docs = ganttRow(chart, 'Docs')
      const lane = ganttLane(chart, 'Docs')
      const bar = ganttBar(chart, 'Docs')
      await docs.scrollIntoViewIfNeeded()
      const cases = [
        { from: 14, to: 16, start: 14, finish: 16, name: '3 days' },
        // The other way, and past both ends of the range.
        { from: 16, to: 14, start: 14, finish: 16, name: '3 days' },
        { from: 3, to: -1, start: 1, finish: 3, name: '3 days' },
        { from: 28, to: 33, start: 28, finish: 30, name: '3 days' },
        { from: 7, to: 7.3, start: 7, finish: 7, name: '1 day' },
      ]
      for (const { from, to, start, finish, name } of cases) {
        const timeline = await lane.boundingBox()
        if (!timeline) throw new Error('Timeline is not rendered')
        // The middle of a day of June.
        const x = (day: number) =>
          direction === 'ltr'
            ? timeline.x + (day - 0.5) * REFERENCE_DAY
            : timeline.x + timeline.width - (day - 0.5) * REFERENCE_DAY
        const y = timeline.y + timeline.height / 2
        await page.mouse.move(x(from), y)
        await page.mouse.down()
        await page.mouse.move(x(to), y, { steps: 8 })
        await expect(bar).toBeVisible()
        await expect(bar).toHaveAttribute('data-state', 'previewing')
        await expect(docs).toHaveAccessibleName(
          new RegExp(`^Docs June ${String(start)}.*${name}$`),
        )
        await expect(docs).toBeFocused()
        await page.mouse.up()
        await expect(bar).toHaveCount(0)
        const drawn = `docs: schedule, 2027-06-${String(start).padStart(2, '0')} to 2027-06-${String(finish).padStart(2, '0')}`
        await expect(requests.last()).toHaveText(drawn)

        await page.keyboard.press('Enter')
        const editor = page.getByRole('dialog', { name: 'Edit dates: Docs' })
        for (const [field, day] of [
          ['Start', start],
          ['Finish', finish],
        ] as const) {
          await editor
            .getByRole('textbox', { name: field })
            .fill(`2027-06-${String(day).padStart(2, '0')}`)
        }
        await editor.getByRole('button', { name: 'Save' }).press('Enter')
        await expect(editor).toBeHidden()
        await expect(requests.last()).toHaveText(drawn)
      }
      await expect(requests).toHaveCount(2 * cases.length)

      // A click proposes nothing, and Escape cancels.
      await lane.click()
      const start = await centerOf(lane)
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(start.x + 40, start.y, { steps: 4 })
      await expect(bar).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(bar).toHaveCount(0)
      await page.mouse.up()
      await expect(docs).toHaveAccessibleName('Docs Not scheduled')
      await expect(requests).toHaveCount(2 * cases.length)
    })
  }

  for (const direction of ['ltr', 'rtl'] as const) {
    test(`a sideways page scroll during a drag keeps the bar and the edge under the pointer (${direction})${direction === 'ltr' ? ' @cross-browser' : ''}`, async ({
      page,
      playgroundUrl,
    }) => {
      const { section, chart, requests } = await openReference(
        page,
        playgroundUrl,
      )
      if (direction === 'rtl') {
        await section.getByRole('button', { name: 'Direction: ltr' }).click()
      }
      await page.addStyleTag({ content: 'body { inline-size: 3000px; }' })
      const later = direction === 'ltr' ? 1 : -1
      const dayWidth = REFERENCE_DAY
      const left = async () => (await chart.boundingBox())?.x ?? 0
      const scrollPage = async (pixels: number) => {
        const before = await left()
        await page.mouse.wheel(pixels, 0)
        await expect.poll(async () => before - (await left())).toBe(pixels)
      }
      // Room to scroll either way.
      await page.evaluate(() => {
        window.scrollTo(200, window.scrollY)
      })

      const bar = ganttBar(chart, 'Design')
      const start = await pressAndDrag(page, bar, 2 * later, dayWidth)
      await scrollPage(3 * dayWidth * later)
      await expect(ganttRow(chart, 'Design')).toHaveAccessibleName(
        'Design June 6 to June 8, 3 days',
      )
      const box = await bar.boundingBox()
      if (!box) throw new Error('No bar')
      expect(
        Math.abs(box.x + box.width / 2 - (start.x + 2 * later * dayWidth)),
      ).toBeLessThanOrEqual(dayWidth / 2)
      await page.mouse.up()

      await pressAndDrag(
        page,
        ganttBar(chart, 'Build', 'finish-edge'),
        later,
        dayWidth,
      )
      await scrollPage(-2 * dayWidth * later)
      await expect(ganttRow(chart, 'Build')).toHaveAccessibleName(
        'Build June 4 to June 5, 2 days',
      )
      await page.mouse.up()
      await expect(requests).toHaveText([
        'design: move, 2027-06-06 to 2027-06-08',
        'build: change-finish, 2027-06-04 to 2027-06-05',
      ])
    })
  }

  test('Escape cancels a drag without emitting, and is not handled otherwise', async ({
    page,
    playgroundUrl,
  }) => {
    const { chart, requests, status } = await openReference(page, playgroundUrl)
    const design = ganttRow(chart, 'Design')
    const bar = ganttBar(chart, 'Design')
    await pressAndDrag(page, bar, 2, REFERENCE_DAY)
    await expect(bar).toHaveAttribute('data-state', 'previewing')
    await page.keyboard.press('Escape')
    await expect(bar).not.toHaveAttribute('data-state', 'previewing')
    await expect(design).toHaveAccessibleName('Design June 1 to June 3, 3 days')
    await page.mouse.up()
    await expect(requests).toHaveCount(0)
    await expect(status).toHaveText('')
    await expect(design).toBeFocused()
  })

  test('external updates during a drag: date change, rename, reorder, and removal', async ({
    page,
    playgroundUrl,
  }) => {
    const { section, chart, requests, status } = await openReference(
      page,
      playgroundUrl,
    )
    const later = (name: string) =>
      section.getByRole('button', { name }).click()

    // The dates change: the drag cancels, announces, and the release emits nothing.
    await later('Move Build to June 5–7 in 3 s')
    await pressAndDrag(page, ganttBar(chart, 'Build'), 3, REFERENCE_DAY)
    await expect(status).toHaveText(
      'Build changed to June 5 to June 7. Move canceled.',
      { timeout: 6000 },
    )
    const build = ganttRow(chart, 'Build')
    await expect(build).toHaveAccessibleName('Build June 5 to June 7, 3 days')
    await expect(build).toBeFocused()
    await page.mouse.up()
    await expect(requests).toHaveCount(0)
    await section.getByRole('button', { name: 'Reset' }).click()

    // A rename and a reorder keep the drag on the same task.
    await later('Rename Build in 3 s')
    await pressAndDrag(page, ganttBar(chart, 'Build'), 1, REFERENCE_DAY)
    const renamed = ganttRow(chart, 'Build and test')
    await expect(renamed).toBeVisible({ timeout: 6000 })
    await expect(ganttBar(chart, 'Build and test')).toHaveAttribute(
      'data-state',
      'previewing',
    )
    await page.mouse.up()
    await expect(requests).toHaveText(['build: move, 2027-06-05 to 2027-06-07'])
    await section.getByRole('button', { name: 'Reset' }).click()

    await later('Move Build after Launch in 3 s')
    await pressAndDrag(page, ganttBar(chart, 'Build'), 1, REFERENCE_DAY)
    await expect(chart.getByRole('rowheader')).toHaveText(
      ['Release', 'Design', 'Launch', 'Build', 'Docs'],
      { timeout: 6000 },
    )
    await expect(ganttBar(chart, 'Build')).toHaveAttribute(
      'data-state',
      'previewing',
    )
    await expect(ganttRow(chart, 'Build')).toBeFocused()
    await page.mouse.up()
    await expect(requests).toHaveText(['build: move, 2027-06-05 to 2027-06-07'])
    // Nothing new was announced: the status still holds the first case.
    await expect(status).toHaveText(
      'Build changed to June 5 to June 7. Move canceled.',
    )
    await section.getByRole('button', { name: 'Reset' }).click()

    // Removal: announced once, focus recovers to the next row.
    await later('Remove Design in 3 s')
    await pressAndDrag(page, ganttBar(chart, 'Design'), 2, REFERENCE_DAY)
    await expect(status).toHaveText('Design is no longer shown.', {
      timeout: 6000,
    })
    await expect(ganttRow(chart, 'Build')).toBeFocused()
    await page.mouse.up()
    await expect(requests).toHaveCount(0)
  })

  test('rejected drop: authoritative dates, visible and announced reason, Edit dates and a second drag available', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await openChart(
      page,
      playgroundUrl,
      'gantt/edit-dates',
      'Editable release plan',
    )
    const design = ganttRow(chart, 'Design')
    const message = 'Design not moved: the release freeze starts June 25.'
    // Past the example's June 25 freeze. Edge auto-scroll may carry the
    // preview further, up to the end of the range.
    await pressAndDrag(
      page,
      ganttBar(chart, 'Design', 'finish-edge'),
      23,
      EXAMPLE_DAY,
    )
    await expect(design).toHaveAccessibleName(
      /^Design June 1 to June (2[5-9]|30), \d+ days$/,
    )
    await page.mouse.up()
    await expect(design).toHaveAccessibleName('Design June 1 to June 3, 3 days')
    await expect(design).toHaveAttribute('data-invalid', '')
    await expect(design).toContainText(message)
    await expect(page.locator('[data-part="status"]')).toHaveText(message)
    await expect(design).toBeFocused()
    await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })

    // Edit dates shows the reason; a second drag is accepted.
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Edit dates: Design' })
    await expect(dialog.getByText(message)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(design).toBeFocused()
    await pressAndDrag(
      page,
      ganttBar(chart, 'Design', 'finish-edge'),
      1,
      EXAMPLE_DAY,
    )
    await page.mouse.up()
    await expect(design).toHaveAccessibleName('Design June 1 to June 4, 4 days')
    await expect(design).not.toHaveAttribute('data-invalid', '')
  })

  test('late rejection of a dragged edit leaves focus where the planner moved it', async ({
    page,
    playgroundUrl,
  }) => {
    const { section, chart, requests, status } = await openReference(
      page,
      playgroundUrl,
    )
    await pressAndDrag(
      page,
      ganttBar(chart, 'Build', 'finish-edge'),
      2,
      REFERENCE_DAY,
    )
    await page.mouse.up()
    await expect(requests).toHaveText([
      'build: change-finish, 2027-06-04 to 2027-06-08',
    ])
    const reject = section.getByRole('button', { name: 'Reject Build in 3 s' })
    await reject.click()
    await expect(reject).toBeFocused()
    await expect(status).toHaveText(
      'Build not moved: the release freeze starts June 7.',
      { timeout: 6000 },
    )
    await expect(reject).toBeFocused()
    const build = ganttRow(chart, 'Build')
    await expect(build).toHaveAccessibleName('Build June 4 to June 6, 3 days')
    await expect(ganttBar(chart, 'Build', 'finish-edge')).toHaveCount(1)
  })

  test('edge auto-scroll: the chart scrolls and the preview advances, the page never scrolls', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 900, height: 800 })
    const chart = await openChart(
      page,
      playgroundUrl,
      'gantt/edit-dates',
      'Editable release plan',
    )
    const design = ganttRow(chart, 'Design')
    const bar = ganttBar(chart, 'Design')
    const start = await centerOf(bar)
    const view = ganttView(chart)
    const box = await view.boundingBox()
    if (!box) throw new Error('No chart box')
    const page0 = await page.evaluate(() => [window.scrollX, window.scrollY])
    const scrollLeft = () => view.evaluate((element) => element.scrollLeft)
    const before = await scrollLeft()

    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    // Into the inline-end edge zone and hold still.
    await page.mouse.move(box.x + box.width - 8, start.y, { steps: 6 })
    await expect.poll(scrollLeft).toBeGreaterThan(before + 40)
    // The preview counts the scroll: further than the pointer alone.
    const pointerDays = Math.round(
      (box.x + box.width - 8 - start.x) / EXAMPLE_DAY,
    )
    const previewOffset = Number(
      await bar.evaluate((element) =>
        getComputedStyle(element).getPropertyValue('--ghost-gantt-offset'),
      ),
    )
    expect(previewOffset).toBeGreaterThan(pointerDays)

    // Leaving the zone stops scrolling. The table covers the start of the view.
    const table = await chart.boundingBox()
    if (!table) throw new Error('No table box')
    const middle = (table.x + table.width + box.x + box.width) / 2
    await page.mouse.move(middle, start.y, { steps: 4 })
    const stopped = await scrollLeft()
    await page.waitForTimeout(300)
    expect(await scrollLeft()).toBe(stopped)

    // Escape stops it too, and nothing is proposed.
    await page.mouse.move(box.x + box.width - 8, start.y, { steps: 4 })
    await expect.poll(scrollLeft).toBeGreaterThan(stopped)
    await page.keyboard.press('Escape')
    const canceled = await scrollLeft()
    await page.waitForTimeout(300)
    expect(await scrollLeft()).toBe(canceled)
    await expect(bar).not.toHaveAttribute('data-state', 'previewing')
    await page.mouse.up()
    await expect(design).toHaveAccessibleName('Design June 1 to June 3, 3 days')

    // Release in the zone stops it as well. The bar is under the table by now, where a
    // press would reach the table, so back to the start first.
    await view.evaluate((element) => {
      element.scrollLeft = 0
    })
    await expect.poll(scrollLeft).toBe(0)
    await pressAndDrag(page, bar, 1, EXAMPLE_DAY)
    await expect(bar).toHaveAttribute('data-state', 'previewing')
    await page.mouse.move(box.x + box.width - 8, start.y, { steps: 4 })
    await expect.poll(scrollLeft).toBeGreaterThan(40)
    await page.mouse.up()
    const released = await scrollLeft()
    await page.waitForTimeout(300)
    expect(await scrollLeft()).toBe(released)
    expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual(
      page0,
    )
  })

  test.describe('touch', () => {
    test.use({ hasTouch: true })

    test('swipe before the hold scrolls and emits nothing; hold moves the body and resizes each edge; a second touch cancels', async ({
      page,
      playgroundUrl,
    }) => {
      const { chart, requests } = await openReference(page, playgroundUrl)
      const touch = touchscreen(await page.context().newCDPSession(page))
      const design = ganttRow(chart, 'Design')
      const bar = ganttBar(chart, 'Design')

      // A swipe before 500 ms: the page or the chart scrolls, nothing is proposed.
      const swipe = await centerOf(bar)
      const scrolled = () =>
        page.evaluate(() => {
          const grid = document.querySelector(
            '[data-testid="gantt-reference"] [data-part="view"]',
          )
          return window.scrollY + (grid?.scrollTop ?? 0)
        })
      const before = await scrolled()
      await touch.start(swipe.x, swipe.y)
      for (let step = 1; step <= 6; step += 1) {
        await touch.move(swipe.x, swipe.y - step * 15)
      }
      await touch.end()
      await expect.poll(scrolled).not.toBe(before)
      await expect(bar).not.toHaveAttribute('data-state', 'previewing')
      await expect(requests).toHaveCount(0)

      // Hold the body, then drag two days.
      const body = await centerOf(bar)
      await touch.start(body.x, body.y)
      await page.waitForTimeout(650)
      await expect(bar).toHaveAttribute('data-state', 'previewing')
      await expect(design).toBeFocused()
      const pageBefore = await page.evaluate(() => window.scrollY)
      for (let step = 1; step <= 4; step += 1) {
        await touch.move(body.x + (step * 2 * REFERENCE_DAY) / 4, body.y + step)
      }
      await expect(design).toHaveAccessibleName(
        'Design June 3 to June 5, 3 days',
      )
      await touch.end()
      expect(await page.evaluate(() => window.scrollY)).toBe(pageBefore)
      await expect(requests).toHaveText([
        'design: move, 2027-06-03 to 2027-06-05',
      ])

      // Each edge resizes only its own end.
      for (const [part, days, expected] of [
        ['finish-edge', 2, 'build: change-finish, 2027-06-04 to 2027-06-08'],
        ['start-edge', -1, 'build: change-start, 2027-06-03 to 2027-06-06'],
      ] as const) {
        const edge = await centerOf(ganttBar(chart, 'Build', part))
        await touch.start(edge.x, edge.y)
        await page.waitForTimeout(650)
        for (let step = 1; step <= 4; step += 1) {
          await touch.move(edge.x + (step * days * REFERENCE_DAY) / 4, edge.y)
        }
        await touch.end()
        await expect(requests.last()).toHaveText(expected)
      }

      // A second touch point cancels.
      const again = await centerOf(bar)
      await touch.start(again.x, again.y)
      await page.waitForTimeout(650)
      await touch.move(again.x + 2 * REFERENCE_DAY, again.y)
      await expect(bar).toHaveAttribute('data-state', 'previewing')
      await touch.second(again.x + 2 * REFERENCE_DAY, again.y, {
        x: again.x,
        y: again.y + 60,
      })
      await expect(bar).not.toHaveAttribute('data-state', 'previewing')
      await touch.end()
      await expect(requests).toHaveCount(3)
    })

    test('a tap or swipe in an empty row proposes nothing, and a hold draws dates', async ({
      page,
      playgroundUrl,
    }) => {
      const { chart, requests } = await openReference(page, playgroundUrl)
      const touch = touchscreen(await page.context().newCDPSession(page))
      const timeline = ganttLane(chart, 'Docs')
      const press = await centerOf(timeline)

      await touch.start(press.x, press.y)
      await touch.end()
      // Sideways and up: the chart or the page scrolls.
      for (const [x, y] of [
        [-15, 0],
        [0, -15],
      ] as const) {
        const from = await centerOf(timeline)
        await touch.start(from.x, from.y)
        for (let step = 1; step <= 6; step += 1) {
          await touch.move(from.x + step * x, from.y + step * y)
        }
        await touch.end()
      }
      await page.waitForTimeout(650)
      await expect(ganttBar(chart, 'Docs')).toHaveCount(0)
      await expect(requests).toHaveCount(0)

      const box = await timeline.boundingBox()
      if (!box) throw new Error('Timeline is not rendered')
      const hold = await centerOf(timeline)
      const day = Math.floor((hold.x - box.x) / REFERENCE_DAY) + 1
      await touch.start(hold.x, hold.y)
      await page.waitForTimeout(650)
      await expect(ganttBar(chart, 'Docs')).toHaveAttribute(
        'data-state',
        'previewing',
      )
      for (let step = 1; step <= 4; step += 1) {
        await touch.move(hold.x + (step * 2 * REFERENCE_DAY) / 4, hold.y)
      }
      await touch.end()
      await expect(requests).toHaveText([
        `docs: schedule, 2027-06-${String(day).padStart(2, '0')} to 2027-06-${String(day + 2).padStart(2, '0')}`,
      ])
    })
  })
})
