import type { Locator, Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { docsTest } from '../support/docs'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The data-table/workload-by-period example: a planner picks a planning
 * period, finds an overbooked person, expands their assignments and reassigns
 * one in the app's dialog editor. Every step runs from the keyboard and
 * asserts real focus, because the expand buttons, the period control and the
 * editor are the parts a keyboard user has to reach.
 */

const EXAMPLE_ID = 'data-table/workload-by-period'

function ownerRow(table: Locator, owner: string): Locator {
  return table.locator('tbody > tr').filter({
    has: table.page().getByRole('button', {
      name: `Show assignments for ${owner}`,
      exact: true,
    }),
  })
}

/** Owner, known hours, unestimated count, availability and capacity cells. */
async function expectSummary(
  table: Locator,
  owner: string,
  summary: readonly [string, string, string, string],
): Promise<void> {
  await expect(ownerRow(table, owner).getByRole('cell')).toHaveText([
    /./,
    owner,
    ...summary,
  ])
}

/** The detail row the owner's expand button controls. */
async function detailOf(page: Page, table: Locator, owner: string) {
  const button = table.getByRole('button', {
    name: `Show assignments for ${owner}`,
    exact: true,
  })
  const id = await button.getAttribute('aria-controls')
  expect(id).toBeTruthy()
  return page.locator(`[id="${String(id)}"]`)
}

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
  const table = preview.getByRole('table', { name: 'Workload by owner' })
  await expect(table).toBeVisible()
  return { preview, table }
}

test.describe('Workload drill-down example @component:GhostDataTablePreset', () => {
  test('switches planning periods from the keyboard and updates summaries and assignments', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, table } = await openExample(page, playgroundUrl)
    const periodGroup = preview.getByRole('group', { name: 'Planning period' })
    const first = periodGroup.getByRole('button', { name: 'Dec 1–12' })
    const second = periodGroup.getByRole('button', { name: 'Dec 15–26' })
    await expect(first).toHaveAttribute('aria-pressed', 'true')
    await expect(second).toHaveAttribute('aria-pressed', 'false')
    await expectSummary(table, 'Maya', ['14 h', 'None', '12 h', 'Over by 2 h'])

    // Expand Maya first, so the period switch must also replace her list.
    const expandMaya = table.getByRole('button', {
      name: 'Show assignments for Maya',
      exact: true,
    })
    await expandMaya.focus()
    await page.keyboard.press('Enter')
    await expect(expandMaya).toBeFocused()
    await expect(expandMaya).toHaveAttribute('aria-expanded', 'true')
    const mayaDetail = await detailOf(page, table, 'Maya')
    await expect(
      mayaDetail
        .getByRole('list', { name: 'Maya, Dec 1–12' })
        .getByRole('listitem'),
    ).toHaveCount(3)

    // The period control is a single Tab stop on the pressed period.
    await first.focus()
    await page.keyboard.press('ArrowRight')
    await expect(second).toBeFocused()
    await expect(first).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Space')
    await expect(second).toHaveAttribute('aria-pressed', 'true')
    await expect(first).toHaveAttribute('aria-pressed', 'false')
    await expect(second).toBeFocused()

    await expectSummary(table, 'Maya', ['5 h', 'None', '8 h', 'Has room'])
    await expectSummary(table, 'Sam', ['8 h', 'None', '6 h', 'Over by 2 h'])
    await expectSummary(table, 'Unassigned work', ['2 h', 'None', '—', ''])
    await expect(expandMaya).toHaveAttribute('aria-expanded', 'true')
    const decemberList = mayaDetail.getByRole('list', {
      name: 'Maya, Dec 15–26',
    })
    await expect(decemberList.getByRole('listitem')).toHaveCount(2)
    await expect(decemberList).toContainText('Release retrospective')
    await expect(mayaDetail).not.toContainText('Release notes')

    await page.keyboard.press('ArrowLeft')
    await expect(first).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(first).toHaveAttribute('aria-pressed', 'true')
    await expectSummary(table, 'Maya', ['14 h', 'None', '12 h', 'Over by 2 h'])
    await expect(
      mayaDetail.getByRole('list', { name: 'Maya, Dec 1–12' }),
    ).toContainText('Release notes')
  })

  test('reports known hours and unestimated work, and leaves unassigned work unrated', async ({
    page,
    playgroundUrl,
  }) => {
    const { table } = await openExample(page, playgroundUrl)

    // 10 known hours of 12 plus one item nobody has estimated yet.
    await expectSummary(table, 'Priya', [
      '10 h',
      '1 unestimated',
      '12 h',
      'Near limit',
    ])
    const expandPriya = table.getByRole('button', {
      name: 'Show assignments for Priya',
      exact: true,
    })
    await expandPriya.focus()
    await page.keyboard.press('Space')
    await expect(expandPriya).toHaveAttribute('aria-expanded', 'true')
    const priyaItems = (await detailOf(page, table, 'Priya'))
      .getByRole('list', { name: 'Priya, Dec 1–12' })
      .getByRole('listitem')
    await expect(priyaItems).toHaveCount(3)
    await expect(
      priyaItems.filter({ hasText: 'Accessibility audit' }),
    ).toContainText('Not estimated')

    // The unassigned row has known effort and an unestimated count, but no
    // availability and therefore no capacity rating.
    await expectSummary(table, 'Unassigned work', [
      '4 h',
      '1 unestimated',
      '—',
      '',
    ])
    const unassigned = ownerRow(table, 'Unassigned work')
    await expect(
      unassigned.getByText(/Over by|Near limit|Has room/),
    ).toHaveCount(0)
    const expandUnassigned = table.getByRole('button', {
      name: 'Show assignments for Unassigned work',
      exact: true,
    })
    await expandUnassigned.focus()
    await page.keyboard.press('Enter')
    await expect(expandUnassigned).toBeFocused()
    await expect(expandUnassigned).toHaveAttribute('aria-expanded', 'true')
    const unassignedItems = (await detailOf(page, table, 'Unassigned work'))
      .getByRole('list', { name: 'Unassigned work, Dec 1–12' })
      .getByRole('listitem')
    await expect(unassignedItems).toHaveCount(2)
    await expect(unassignedItems.nth(0)).toContainText('Flaky test triage')
    await expect(unassignedItems.nth(0)).toContainText('4 h')
    await expect(unassignedItems.nth(1)).toContainText('Vendor contract review')
    await expect(unassignedItems.nth(1)).toContainText('Not estimated')

    await expectNoAxeViolations(page, {
      include: '.ghost-data-table[data-themed]',
    })

    // Collapsing from the keyboard keeps focus on the toggle.
    await page.keyboard.press('Enter')
    await expect(expandUnassigned).toBeFocused()
    await expect(expandUnassigned).toHaveAttribute('aria-expanded', 'false')
    await expect(unassignedItems).toHaveCount(0)
  })

  test('reassigns an assignment in the editor by keyboard and moves its hours after confirmation', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, table } = await openExample(page, playgroundUrl)
    await expectSummary(table, 'Maya', ['14 h', 'None', '12 h', 'Over by 2 h'])
    await expectSummary(table, 'Sam', ['6 h', 'None', '16 h', 'Has room'])

    const expandMaya = table.getByRole('button', {
      name: 'Show assignments for Maya',
      exact: true,
    })
    await expandMaya.focus()
    await page.keyboard.press('Enter')
    await expect(expandMaya).toHaveAttribute('aria-expanded', 'true')

    // The detail row follows Maya's row, so its Edit buttons come next in
    // Tab order: Checkout copy review, Billing API spike, Release notes.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    const editReleaseNotes = table.getByRole('button', {
      name: 'Edit Release notes',
    })
    await expect(editReleaseNotes).toBeFocused()
    await page.keyboard.press('Enter')

    const editor = page.getByRole('dialog', { name: 'Edit assignment' })
    await expect(editor).toBeVisible()
    await expect(editor).toContainText('Release notes, 4 h, Dec 1–12')
    const owners = editor.getByRole('group', { name: 'Owner' })
    const maya = owners.getByRole('radio', { name: 'Maya' })
    const sam = owners.getByRole('radio', { name: 'Sam' })
    await expect(maya).toBeFocused()
    await expect(maya).toBeChecked()
    await expectNoAxeViolations(page)

    await page.keyboard.press('ArrowDown')
    await expect(sam).toBeFocused()
    await expect(sam).toBeChecked()

    // Nothing moves until the app confirms the save.
    await expectSummary(table, 'Maya', ['14 h', 'None', '12 h', 'Over by 2 h'])
    await page.keyboard.press('Tab')
    await expect(editor.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(editor.getByRole('button', { name: 'Save' })).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(editor).toBeHidden()
    await expectSummary(table, 'Maya', ['10 h', 'None', '12 h', 'Near limit'])
    await expectSummary(table, 'Sam', ['10 h', 'None', '16 h', 'Has room'])
    await expect(preview.getByRole('status')).toHaveText(
      'Release notes moved from Maya to Sam.',
    )

    // The assignment now appears under Sam, whose row opened to show it, and
    // focus lands on its Edit button there instead of on the removed opener.
    const expandSam = table.getByRole('button', {
      name: 'Show assignments for Sam',
      exact: true,
    })
    await expect(expandSam).toHaveAttribute('aria-expanded', 'true')
    const samList = (await detailOf(page, table, 'Sam')).getByRole('list', {
      name: 'Sam, Dec 1–12',
    })
    await expect(samList.getByRole('listitem')).toHaveCount(2)
    await expect(samList).toContainText('Release notes')
    const mayaList = (await detailOf(page, table, 'Maya')).getByRole('list', {
      name: 'Maya, Dec 1–12',
    })
    await expect(mayaList.getByRole('listitem')).toHaveCount(2)
    await expect(mayaList).not.toContainText('Release notes')
    await expect(
      samList.getByRole('button', { name: 'Edit Release notes' }),
    ).toBeFocused()
  })

  test('leaves totals unchanged when the editor is dismissed and returns focus to the opener', async ({
    page,
    playgroundUrl,
  }) => {
    const { table } = await openExample(page, playgroundUrl)
    const expandMaya = table.getByRole('button', {
      name: 'Show assignments for Maya',
      exact: true,
    })
    await expandMaya.focus()
    await page.keyboard.press('Enter')
    const edit = table.getByRole('button', { name: 'Edit Release notes' })
    await edit.focus()
    await page.keyboard.press('Enter')

    const editor = page.getByRole('dialog', { name: 'Edit assignment' })
    await expect(editor).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await expect(editor.getByRole('radio', { name: 'Sam' })).toBeChecked()
    await page.keyboard.press('Escape')

    await expect(editor).toBeHidden()
    await expect(edit).toBeFocused()
    await expectSummary(table, 'Maya', ['14 h', 'None', '12 h', 'Over by 2 h'])
    await expectSummary(table, 'Sam', ['6 h', 'None', '16 h', 'Has room'])
  })
})

docsTest(
  'renders the workload drill-down in the DataTable guide with its source',
  async ({ page, docsUrl }) => {
    await page.goto(`${docsUrl}/components/data-table.html#workload-drill-down`)
    const example = page.locator(`[data-example-id="${EXAMPLE_ID}"]`)
    const table = example.getByRole('table', { name: 'Workload by owner' })
    await expect(table).toBeVisible()
    await expectSummary(table, 'Maya', ['14 h', 'None', '12 h', 'Over by 2 h'])

    // The docs preview is live: expansion works after hydration.
    const expandMaya = table.getByRole('button', {
      name: 'Show assignments for Maya',
      exact: true,
    })
    await expect(async () => {
      await expandMaya.focus()
      await page.keyboard.press('Enter')
      await expect(expandMaya).toHaveAttribute('aria-expanded', 'true', {
        timeout: 500,
      })
    }).toPass()
    await expect(expandMaya).toBeFocused()
    await expect(
      table.getByRole('list', { name: 'Maya, Dec 1–12' }).getByRole('listitem'),
    ).toHaveCount(3)

    await openExampleSource(page, EXAMPLE_ID)
    await expect(exampleSourceBlock(page, EXAMPLE_ID)).toContainText(
      'GhostDataTablePreset',
    )
  },
)
