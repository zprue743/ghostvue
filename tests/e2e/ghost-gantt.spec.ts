import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostGantt keyboard, focus, and Edit dates evidence
 * (docs/components/gantt-spec.md, "Test plan", browser tests for the timeline
 * and Edit dates delivery). Every case presses the documented key and asserts
 * real focus with `toBeFocused()` and ARIA state. Gesture evidence belongs to
 * the dependent bar dragging and edge resizing delivery.
 */

function ganttRow(chart: Locator, title: string): Locator {
  return chart.getByRole('row').filter({
    has: chart.page().getByRole('rowheader', { name: title, exact: true }),
  })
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

    // Structural validation keeps the editor open.
    await page.keyboard.press('Enter')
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

  test('narrow viewport: the named treegrid scrolls horizontally and the page does not', async ({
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
    const overflow = await chart.evaluate((element) => ({
      chart: element.scrollWidth > element.clientWidth,
      page:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    }))
    expect(overflow).toEqual({ chart: true, page: false })
    await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })
  })
})
