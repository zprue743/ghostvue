import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The examples that use the planning functions of `@ghostvue/core/gantt`
 * (docs/components/gantt-spec.md#gantt-additions-0-10-functions). Dates are
 * changed with Edit dates, so each path is also the keyboard's.
 */

const row = (scope: Locator, title: string) =>
  scope.getByRole('row', { name: new RegExp(`^${title}`) })

/** Gives a task a new finish with the keyboard. */
async function finishOn(
  page: Page,
  scope: Locator,
  title: string,
  day: number,
) {
  await row(scope, title).press('Enter')
  const editor = page.getByRole('dialog', { name: `Edit dates: ${title}` })
  await editor
    .getByRole('textbox', { name: 'Finish' })
    .fill(`2027-06-${String(day).padStart(2, '0')}`)
  await editor.getByRole('button', { name: 'Save' }).press('Enter')
  await expect(editor).toBeHidden()
}

test.describe('Gantt planning examples @component:GhostGantt', () => {
  test('a delay is previewed, canceled and saved as a whole', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'gantt/cascade-preview',
    )
    const status = preview.locator('[data-part="status"]')
    const plan = async (dates: Record<string, string>) => {
      for (const [title, text] of Object.entries(dates)) {
        await expect(row(preview, title)).toContainText(text)
      }
    }
    const accepted = {
      Release: 'June 1 to June 11',
      Design: 'June 1 to June 3',
      Build: 'June 4 to June 9',
      Docs: 'June 4 to June 7',
      Review: 'June 10',
      Launch: 'June 11',
    }
    const pushed = {
      Release: 'June 1 to June 15',
      Design: 'June 1 to June 7',
      Build: 'June 8 to June 11',
      Docs: 'June 8 to June 9',
      Review: 'June 14',
      Launch: 'June 15',
    }
    await plan(accepted)

    await finishOn(page, preview, 'Design', 7)
    await plan(pushed)
    await expect(status).toContainText('4 more tasks move later.')
    await expect(row(preview, 'Design')).toBeFocused()
    await expect(row(preview, 'Build')).toHaveAccessibleDescription(
      /^4 working days\. Baseline June 4 to June 9, 6 days\./,
    )

    const cancel = preview.getByRole('button', { name: 'Cancel' })
    await cancel.press('Enter')
    await plan(accepted)
    await expect(cancel).toBeFocused()
    await expect(cancel).toHaveAttribute('aria-disabled', 'true')
    await expect(row(preview, 'Build')).toHaveAccessibleDescription(
      /^4 working days\. After Design finishes/,
    )

    await finishOn(page, preview, 'Design', 7)
    await preview.getByRole('button', { name: 'Accept' }).press('Enter')
    await plan(pushed)
    await expect(status).toHaveText('The new plan is saved.')
    await expect(row(preview, 'Build')).toHaveAccessibleDescription(
      /^4 working days\. After Design finishes/,
    )
  })

  test('the critical path follows an edit, in words too', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'gantt/critical-path',
    )
    await expect(row(preview, 'Build')).toHaveAccessibleName(/^Build Critical/)
    await expect(row(preview, 'Docs')).toHaveAccessibleName(
      /^Docs 3 days of slack/,
    )
    await expect(row(preview, 'Docs')).not.toHaveAttribute('data-critical')

    // Four working days longer than its slack of three.
    await finishOn(page, preview, 'Docs', 11)
    await expect(row(preview, 'Docs')).toHaveAccessibleName(/^Docs Critical/)
    await expect(row(preview, 'Docs')).toHaveAttribute('data-critical')
    await expect(row(preview, 'Build')).toHaveAccessibleName(
      /^Build 1 day of slack/,
    )
    await expect(row(preview, 'Launch')).toContainText('June 14')
    await expect(row(preview, 'Docs')).toBeFocused()
  })

  test('an overload follows its tasks and the person who has them', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'gantt/resources',
    )
    const overloaded = row(preview, 'Overloaded')
    await expect(overloaded).toHaveCount(1)
    await expect(overloaded).toHaveAccessibleName(
      'Overloaded, 150% June 5 to June 7, 3 days',
    )

    await row(preview, 'Layout, 100%').press('Enter')
    const editor = page.getByRole('dialog', {
      name: 'Edit dates: Layout, 100%',
    })
    await editor.getByRole('textbox', { name: 'Finish' }).fill('2027-06-05')
    await editor.getByRole('button', { name: 'Save' }).press('Enter')
    await expect(overloaded).toHaveAccessibleName(
      'Overloaded, 150% June 5, 1 day',
    )
    await expect(row(preview, 'Layout, 100%')).toBeFocused()

    const assign = preview.getByRole('button', { name: 'Assign' })
    await assign.press('Enter')
    await expect(overloaded).toHaveCount(0)
    await expect(assign).toBeFocused()
    await expect(preview.locator('[data-part="status"]')).toHaveText(
      'Icons is now with Sam. Nobody is overloaded.',
    )
    await expect(row(preview, 'Sam')).toContainText('June 2 to June 10')
    // The chart is still one Tab stop, on the row that had it.
    await expect(preview.locator('[role="row"][tabindex="0"]')).toHaveCount(1)
    await expect(row(preview, 'Layout, 100%')).toHaveAttribute('tabindex', '0')
  })

  for (const id of [
    'gantt/cascade-preview',
    'gantt/critical-path',
    'gantt/resources',
  ] as const satisfies readonly GhostExampleId[]) {
    for (const mode of ['light', 'dark'] as const) {
      test(`axe passes for ${id} in ${mode}`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.emulateMedia({ colorScheme: mode })
        await waitForExamplePreview(page, playgroundUrl, id, { mode })
        await expectNoAxeViolations(page, {
          include: '[data-testid="ghost-example-preview"]',
        })
      })
    }
  }
})
