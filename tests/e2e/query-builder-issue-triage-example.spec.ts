import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The query-builder/issue-triage example: a team lead negates a group,
 * applies, saves and reopens filters, repairs a saved filter with a retired
 * field, hits an incomplete date range, uses the custom person picker, and
 * applies twice while the first search is still running. Every step presses
 * the documented key on the control and asserts real focus, the builder's
 * ARIA state and the matching issue IDs.
 */

const EXAMPLE_ID = 'query-builder/issue-triage'

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
  const root = preview.getByRole('group', { name: 'Issue filter' })
  await expect(root).toBeVisible()
  // The default filter is applied at revision 1 and searched on mount.
  await expect(rowIds(page)).toHaveText(['GV-101', 'GV-102'])
  await expect(resultsStatus(page)).toHaveText('Revision 1: 2 issues match.')
  return { preview, root }
}

function rowIds(page: Page): Locator {
  return page
    .getByRole('region', { name: 'Matching issues' })
    .locator('tbody th[scope="row"]')
}

function resultsStatus(page: Page): Locator {
  return page.locator('.qb-triage__results > [role="status"]')
}

function savedStatus(page: Page): Locator {
  return page.locator('.qb-triage section > [role="status"]')
}

/** The builder's own polite status region. */
function builderStatus(root: Locator): Locator {
  return root.locator(':scope > [data-part="status"]')
}

function rootGroup(root: Locator): Locator {
  return root.locator(':scope > [data-part="group"]')
}

/** The nested group that holds the urgent conditions. */
function urgentGroup(root: Locator): Locator {
  return rootGroup(root).locator(
    ':scope > [data-part="children"] > li > [data-part="group"]',
  )
}

function urgentNot(root: Locator): Locator {
  return urgentGroup(root)
    .locator(':scope > [data-part="group-header"]')
    .getByRole('checkbox', { name: /^NOT/ })
}

/** Presses `key` on a control that already has focus and checks it kept it. */
async function press(control: Locator, key: string): Promise<void> {
  await control.focus()
  await expect(control).toBeFocused()
  await control.page().keyboard.press(key)
}

/** Appends a condition to the root group from the keyboard, then picks its field. */
async function addCondition(
  page: Page,
  root: Locator,
  field: string,
): Promise<Locator> {
  const group = rootGroup(root)
  await press(group.locator(':scope > [data-part="add-rule"]'), 'Enter')
  const added = group
    .locator(':scope > [data-part="children"] > li > [data-part="rule"]')
    .last()
  const fieldControl = added.getByRole('combobox', { name: 'Field' })
  await expect(fieldControl).toBeFocused()
  await page.keyboard.press('ArrowDown')
  const listbox = page.getByRole('listbox')
  await expect(listbox).toBeVisible()
  await listbox.getByRole('option', { name: field, exact: true }).click()
  await expect(listbox).toBeHidden()
  await expect(fieldControl).toHaveText(field)
  return added
}

test.describe('Issue triage example @component:GhostQueryBuilder', () => {
  test('negates a group, applies, saves separately and reopens with the same IDs', async ({
    page,
    playgroundUrl,
  }) => {
    const { root } = await openExample(page, playgroundUrl)
    const apply = root.getByRole('button', { name: 'Apply filter' })

    // Space on NOT edits only the draft: the applied results stay.
    const not = urgentNot(root)
    await press(not, 'Space')
    await expect(not).toBeChecked()
    await expect(not).toBeFocused()
    await expect(urgentGroup(root)).toHaveAccessibleName(
      'Group 2: NOT any condition (OR)',
    )
    await expect(rowIds(page)).toHaveText(['GV-101', 'GV-102'])
    await expect(resultsStatus(page)).toHaveText('Revision 1: 2 issues match.')
    // Save stores the applied filter, and says so while the draft differs.
    await expect(
      root.getByRole('button', { name: 'Save applied filter' }),
    ).toBeEnabled()

    await press(apply, 'Enter')
    await expect(builderStatus(root)).toHaveText('Filter applied.')
    await expect(apply).toBeFocused()
    await expect(rowIds(page)).toHaveText(['GV-104', 'GV-105'])
    await expect(resultsStatus(page)).toHaveText('Revision 2: 2 issues match.')

    const save = root.getByRole('button', { name: 'Save filter' })
    await press(save, 'Enter')
    await expect(save).toBeFocused()
    await expect(savedStatus(page)).toHaveText(
      'Saved the applied filter as “My filter 4”.',
    )

    // Another saved filter replaces the results...
    const urgent = page.getByRole('button', {
      name: 'Open “Urgent open issues”',
    })
    await press(urgent, 'Enter')
    await expect(urgent).toBeFocused()
    await expect(rowIds(page)).toHaveText(['GV-101', 'GV-102'])
    await expect(resultsStatus(page)).toHaveText('Revision 3: 2 issues match.')
    await expect(urgentNot(root)).not.toBeChecked()

    // ...and reopening the saved one brings back its group NOT and IDs.
    const mine = page.getByRole('button', { name: 'Open “My filter 4”' })
    await press(mine, 'Space')
    await expect(mine).toBeFocused()
    await expect(savedStatus(page)).toHaveText('Opened “My filter 4”.')
    await expect(urgentGroup(root)).toHaveAccessibleName(
      'Group 2: NOT any condition (OR)',
    )
    await expect(urgentNot(root)).toBeChecked()
    await expect(rowIds(page)).toHaveText(['GV-104', 'GV-105'])
    await expect(resultsStatus(page)).toHaveText('Revision 4: 2 issues match.')
    await expectNoAxeViolations(page, { include: '.qb-triage' })
  })

  test('a restored retired field blocks Apply until it is removed', async ({
    page,
    playgroundUrl,
  }) => {
    const { root } = await openExample(page, playgroundUrl)
    const apply = root.getByRole('button', { name: 'Apply filter' })

    await press(
      page.getByRole('button', { name: 'Open “Last quarter triage”' }),
      'Enter',
    )
    const severity = root.locator('[data-part="rule"][data-retired]')
    const field = severity.getByRole('combobox', { name: 'Field' })
    await expect(field).toHaveText('Severity')
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toHaveAccessibleDescription(
      'Severity is no longer available. Choose another field or remove this condition.',
    )
    await expect(builderStatus(root)).toHaveText(
      'Saved filter opened. 1 condition needs attention.',
    )
    await expect(savedStatus(page)).toHaveText(
      '“Last quarter triage” needs repair. Fix or remove the marked conditions, then apply it.',
    )

    // Apply is blocked: focus moves to the invalid Field control and the
    // previous results stay, labelled as the previous filter's.
    await press(apply, 'Enter')
    await expect(field).toBeFocused()
    await expect(builderStatus(root)).toHaveText(
      'Filter not applied. 1 condition needs attention.',
    )
    await expect(rowIds(page)).toHaveText(['GV-101', 'GV-102'])
    await expect(resultsStatus(page)).toHaveText(
      "Revision 1: 2 issues match. These are the previous filter's results until the opened one is repaired and applied.",
    )
    await expectNoAxeViolations(page, { include: '.qb-triage' })

    // Removing the condition moves focus to the remove button now in its place.
    await press(
      severity.getByRole('button', { name: /^Remove condition 2: Severity/ }),
      'Enter',
    )
    await expect(
      urgentGroup(root).getByRole('button', {
        name: /^Remove condition 2: Overdue/,
      }),
    ).toBeFocused()
    await expect(root.locator('[data-retired]')).toHaveCount(0)

    await press(apply, 'Enter')
    await expect(builderStatus(root)).toHaveText('Filter applied.')
    await expect(rowIds(page)).toHaveText(['GV-101', 'GV-102'])
    await expect(resultsStatus(page)).toHaveText('Revision 2: 2 issues match.')

    // The guide's next step: after the repair, a half range is the only
    // issue, so a failed Apply focuses its To control.
    const added = await addCondition(page, root, 'Due date')
    await added.getByRole('combobox', { name: 'Operator' }).click()
    await page.getByRole('option', { name: 'is between', exact: true }).click()
    const range = added.getByRole('group', { name: 'Value' })
    const from = range.getByRole('textbox', { name: 'From' })
    await from.fill('2026-12-01')
    await from.press('Enter')
    await press(apply, 'Enter')
    await expect(range.getByRole('textbox', { name: 'To' })).toBeFocused()
    await expect(resultsStatus(page)).toHaveText('Revision 2: 2 issues match.')
  })

  test('an OR root with its last condition removed matches every issue', async ({
    page,
    playgroundUrl,
  }) => {
    const { root } = await openExample(page, playgroundUrl)
    const header = rootGroup(root).locator(
      ':scope > [data-part="group-header"]',
    )
    await press(
      header.getByRole('radio', { name: 'All conditions (AND)' }),
      'ArrowRight',
    )
    await expect(
      header.getByRole('radio', { name: 'Any condition (OR)' }),
    ).toBeChecked()
    await press(root.getByRole('button', { name: 'Remove group 2' }), 'Enter')
    await press(
      root.getByRole('button', { name: /^Remove condition 1: Status/ }),
      'Enter',
    )
    await expect(
      rootGroup(root).locator(':scope > [data-part="add-rule"]'),
    ).toBeFocused()
    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(builderStatus(root)).toHaveText('Filter applied.')
    await expect(rowIds(page)).toHaveText([
      'GV-101',
      'GV-102',
      'GV-103',
      'GV-104',
      'GV-105',
    ])
    await expect(resultsStatus(page)).toHaveText('Revision 2: 5 issues match.')
  })

  test('an incomplete date range keeps the applied results and focuses To', async ({
    page,
    playgroundUrl,
  }) => {
    const { root } = await openExample(page, playgroundUrl)
    const added = await addCondition(page, root, 'Due date')

    // Arrow keys move through the operators; Enter picks "is between".
    await press(added.getByRole('combobox', { name: 'Operator' }), 'ArrowDown')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()
    await expectNoAxeViolations(page, {
      include: ['.qb-triage', '.ghost-query-builder-listbox'],
    })
    const between = listbox.getByRole('option', { name: 'is between' })
    while (
      !(await between.evaluate((node) => node === document.activeElement))
    ) {
      await page.keyboard.press('ArrowDown')
    }
    await page.keyboard.press('Enter')
    await expect(listbox).toBeHidden()

    const range = added.getByRole('group', { name: 'Value' })
    const from = range.getByRole('textbox', { name: 'From' })
    const to = range.getByRole('textbox', { name: 'To' })
    await from.fill('2026-12-01')
    await from.press('Enter')
    await expect(from).toBeFocused()

    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(to).toBeFocused()
    await expect(to).toHaveAttribute('aria-invalid', 'true')
    await expect(to).toHaveAccessibleDescription(/Enter both dates\./)
    await expect(rowIds(page)).toHaveText(['GV-101', 'GV-102'])
    await expect(resultsStatus(page)).toHaveText('Revision 1: 2 issues match.')

    await to.fill('2026-12-15')
    await to.press('Enter')
    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(builderStatus(root)).toHaveText('Filter applied.')
    // GV-101 is due 2026-12-20 and GV-102 2026-11-28: nothing matches.
    await expect(resultsStatus(page)).toHaveText('Revision 2: 0 issues match.')
    await expect(rowIds(page)).toHaveCount(0)
    await expect(
      page.getByRole('cell', { name: 'No issues match this filter.' }),
    ).toBeVisible()
  })

  test('the custom person picker blocks Apply on an unknown name and Enter applies a known one', async ({
    page,
    playgroundUrl,
  }) => {
    const { root } = await openExample(page, playgroundUrl)
    const added = await addCondition(page, root, 'Assignee')
    await expect(added.getByRole('combobox', { name: 'Operator' })).toHaveText(
      'equals',
    )
    const person = added.getByRole('combobox', { name: 'Value' })
    await person.fill('zed')
    // Enter submits the form natively, which applies.
    await person.press('Enter')
    await expect(person).toBeFocused()
    await expect(person).toHaveAttribute('aria-invalid', 'true')
    await expect(person).toHaveAccessibleDescription(
      'Pick one of: ana, ben, cy.',
    )
    await expect(person).toHaveValue('zed')
    await expect(resultsStatus(page)).toHaveText('Revision 1: 2 issues match.')
    await expectNoAxeViolations(page, { include: '.qb-triage' })

    await person.fill('ana')
    await person.press('Enter')
    await expect(builderStatus(root)).toHaveText('Filter applied.')
    await expect(person).toBeFocused()
    await expect(rowIds(page)).toHaveText(['GV-101'])
    await expect(resultsStatus(page)).toHaveText('Revision 2: 1 issue matches.')
  })

  test('only the latest applied filter shows when searches resolve out of order', async ({
    page,
    playgroundUrl,
  }) => {
    // The demo search answers on timers; the page clock steps them.
    await page.clock.install()
    const { root } = await openExample(page, playgroundUrl)
    await page.clock.pauseAt(new Date(Date.now() + 60_000))
    const apply = root.getByRole('button', { name: 'Apply filter' })
    const results = page.getByRole('region', { name: 'Matching issues' })

    // A: Open AND (High priority OR Overdue), revision 2, three conditions.
    await press(apply, 'Enter')
    await expect(resultsStatus(page)).toHaveText(
      'Loading results for revision 2…',
    )
    // B: Open AND Overdue, revision 3, two conditions, so it answers first.
    await press(
      urgentGroup(root).getByRole('button', {
        name: /^Remove condition 1: Priority/,
      }),
      'Enter',
    )
    await expect(
      urgentGroup(root).getByRole('button', {
        name: /^Remove condition 1: Overdue/,
      }),
    ).toBeFocused()
    await press(apply, 'Enter')
    await expect(resultsStatus(page)).toHaveText(
      'Loading results for revision 3…',
    )
    await expect(results).toHaveAttribute('aria-busy', 'true')
    // The previous rows stay while the newer search runs.
    await expect(rowIds(page)).toHaveText(['GV-101', 'GV-102'])

    await page.clock.runFor(800)
    await expect(rowIds(page)).toHaveText(['GV-102'])
    await expect(resultsStatus(page)).toHaveText('Revision 3: 1 issue matches.')
    await expect(results).toHaveAttribute('aria-busy', 'false')

    // A answers last and is discarded.
    await page.clock.runFor(400)
    await expect(rowIds(page)).toHaveText(['GV-102'])
    await expect(resultsStatus(page)).toHaveText('Revision 3: 1 issue matches.')
    await expect(results).toHaveAttribute('aria-busy', 'false')
  })

  test('labels NOT with its own issue wording instead of the neutral default', async ({
    page,
    playgroundUrl,
  }) => {
    const { root } = await openExample(page, playgroundUrl)
    // The example overrides messages.notLabel; the default says "records".
    const issueNot = root.getByRole('checkbox', {
      name: 'NOT: exclude issues that match this group',
      exact: true,
    })
    await expect(issueNot).toHaveCount(2)
    await expect(
      rootGroup(root)
        .locator(':scope > [data-part="group-header"]')
        .getByRole('checkbox', {
          name: 'NOT: exclude issues that match this group',
          exact: true,
        }),
    ).toBeVisible()
    await expect(urgentNot(root)).toHaveAccessibleName(
      'NOT: exclude issues that match this group',
    )
    await expect(
      root.getByRole('checkbox', { name: /exclude records/ }),
    ).toHaveCount(0)
  })

  test('fits a 320px viewport without page overflow', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await openExample(page, playgroundUrl)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0)
    await expectNoAxeViolations(page, { include: '.qb-triage' })
  })
})
