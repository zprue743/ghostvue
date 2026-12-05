import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostQueryBuilder keyboard, focus and accessibility evidence
 * (docs/components/query-builder-spec.md, "Test plan", browser tests). The
 * keyboard walkthrough runs on examples/query-builder/text-filter; restore,
 * reset, clear, schema changes, RTL and read-only run on the playground
 * QueryBuilderReference fixture (`?query-builder`). Every case presses the
 * documented key and asserts real focus with toBeFocused().
 */

type ReferenceHook =
  'restoreSaved' | 'restoreValid' | 'reset' | 'clear' | 'retireTitle'

interface ReferenceHooks {
  __ghostQueryBuilder: Record<ReferenceHook, () => void>
}

/** Runs a fixture action without moving focus (see QueryBuilderReference.vue). */
async function hook(page: Page, name: ReferenceHook): Promise<void> {
  await page.evaluate((hookName) => {
    ;(window as unknown as ReferenceHooks).__ghostQueryBuilder[hookName]()
  }, name)
}

async function openTextFilter(page: Page, playgroundUrl: string) {
  await page.goto(
    `${playgroundUrl}/examples.html?id=${encodeURIComponent('query-builder/text-filter')}`,
  )
  const root = page.getByRole('group', { name: 'Issue filter' })
  await expect(root).toBeVisible()
  return root
}

async function openReference(page: Page, playgroundUrl: string) {
  await page.goto(`${playgroundUrl}/?query-builder`)
  const root = page.getByRole('group', { name: 'Issue filter' })
  await expect(root).toBeVisible()
  return root
}

/** A condition, scoped to its own group so "Condition 1" is unambiguous. */
function condition(group: Locator, name: string): Locator {
  return group
    .locator(':scope > [data-part="children"] > li > [data-part="rule"]')
    .and(group.page().getByRole('group', { name, exact: true }))
}

function nestedGroup(group: Locator, name: string): Locator {
  return group
    .locator(':scope > [data-part="children"] > li > [data-part="group"]')
    .and(group.page().getByRole('group', { name }))
}

/** The root's own group element (the root part holds it). */
function rootGroup(root: Locator): Locator {
  return root.locator(':scope > [data-part="group"]')
}

function header(group: Locator): Locator {
  return group.locator(':scope > [data-part="group-header"]')
}

function status(root: Locator): Locator {
  return root.locator(':scope > [data-part="status"]')
}

async function runApplyScenario(root: Locator): Promise<void> {
  const group = rootGroup(root)
  const title = condition(group, 'Condition 1').getByRole('textbox', {
    name: 'Value',
  })
  await title.focus()
  // Native implicit submission: the example's form calls apply().
  await title.press('Enter')
  await expect(status(root)).toHaveText('Filter applied.')
  await expect(
    root.page().getByText('Applied filter (revision 1)'),
  ).toBeVisible()
  await expect(title).toBeFocused()
}

/**
 * Empties the reference builder and adds one condition on `field` (and
 * `operator`), picking both with the pointer so each editor case starts
 * from its own editor.
 */
async function addEditorRule(
  page: Page,
  root: Locator,
  field: string,
  operator?: string,
): Promise<Locator> {
  await hook(page, 'clear')
  const group = rootGroup(root)
  await group.locator(':scope > [data-part="add-rule"]').click()
  const added = condition(group, 'Condition 1')
  await added.getByRole('combobox', { name: 'Field' }).click()
  await page.getByRole('option', { name: field, exact: true }).click()
  if (operator !== undefined) {
    await added.getByRole('combobox', { name: 'Operator' }).click()
    await page.getByRole('option', { name: operator, exact: true }).click()
  }
  return added
}

test.describe('GhostQueryBuilder @component:GhostQueryBuilder', () => {
  test('Tab and Shift+Tab move through every control in document order', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openTextFilter(page, playgroundUrl)
    const group = rootGroup(root)
    const owner = nestedGroup(group, 'Group 2: Any condition (OR)')
    const first = condition(group, 'Condition 1')
    const missing = condition(owner, 'Condition 1')
    const reporter = condition(owner, 'Condition 2')

    const order: Locator[] = [
      header(group).getByRole('radio', { name: 'All conditions (AND)' }),
      header(group).getByRole('checkbox', { name: /^NOT/ }),
      first.getByRole('combobox', { name: 'Field' }),
      first.getByRole('combobox', { name: 'Operator' }),
      first.getByRole('textbox', { name: 'Value' }),
      first.getByRole('button', {
        name: 'Remove condition 1: Title contains crash',
      }),
      header(owner).getByRole('radio', { name: 'Any condition (OR)' }),
      header(owner).getByRole('checkbox', { name: /^NOT/ }),
      header(owner).getByRole('button', { name: 'Remove group 2' }),
      missing.getByRole('combobox', { name: 'Field' }),
      missing.getByRole('combobox', { name: 'Operator' }),
      missing.getByRole('button', {
        name: 'Remove condition 1: Assignee is missing',
      }),
      reporter.getByRole('combobox', { name: 'Field' }),
      reporter.getByRole('combobox', { name: 'Operator' }),
      reporter.getByRole('textbox', { name: 'Value' }),
      reporter.getByRole('button', {
        name: 'Remove condition 2: Reporter equals ana',
      }),
      owner.locator(':scope > [data-part="add-rule"]'),
      owner.locator(':scope > [data-part="add-group"]'),
      group.locator(':scope > [data-part="add-rule"]'),
      group.locator(':scope > [data-part="add-group"]'),
      root.getByRole('button', { name: 'Apply filter' }),
    ]
    await order[0]?.focus()
    for (const next of order.slice(1)) {
      await page.keyboard.press('Tab')
      await expect(next).toBeFocused()
    }
    for (const previous of order.slice(0, -1).reverse()) {
      await page.keyboard.press('Shift+Tab')
      await expect(previous).toBeFocused()
    }
  })

  test('Match arrows and NOT Space update the group name and connectors', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openTextFilter(page, playgroundUrl)
    const owner = nestedGroup(rootGroup(root), 'Group 2')
    const or = header(owner).getByRole('radio', { name: 'Any condition (OR)' })
    const and = header(owner).getByRole('radio', {
      name: 'All conditions (AND)',
    })
    await or.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(and).toBeFocused()
    await expect(and).toBeChecked()
    await expect(owner).toHaveAccessibleName('Group 2: All conditions (AND)')
    await expect(
      owner.locator(':scope > [data-part="children"] [data-part="connector"]'),
    ).toHaveText('AND')
    await page.keyboard.press('ArrowRight')
    await expect(or).toBeFocused()
    await expect(owner).toHaveAccessibleName('Group 2: Any condition (OR)')

    const not = header(owner).getByRole('checkbox', { name: /^NOT/ })
    await not.focus()
    await page.keyboard.press('Space')
    await expect(not).toBeChecked()
    await expect(not).toBeFocused()
    await expect(owner).toHaveAccessibleName('Group 2: NOT any condition (OR)')
    await expect(owner).toHaveAttribute('data-negated', '')
    await page.keyboard.press('Space')
    await expect(not).not.toBeChecked()
  })

  test('Field and Operator selects: arrows open and move, Enter picks, Escape closes only the popup', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openTextFilter(page, playgroundUrl)
    const owner = nestedGroup(rootGroup(root), 'Group 2')
    const reporter = condition(owner, 'Condition 2')
    const field = reporter.getByRole('combobox', { name: 'Field' })
    await field.focus()
    await page.keyboard.press('ArrowDown')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()
    await expect(
      listbox.getByRole('option', { name: 'Reporter' }),
    ).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(
      listbox.getByRole('option', { name: 'Assignee' }),
    ).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()
    await expect(field).toBeFocused()
    await expect(field).toHaveText('Reporter')
    // Escape belonged to the popup: the builder and its form are unchanged.
    await expect(root).toBeVisible()

    await page.keyboard.press('ArrowUp')
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    // A field change keeps focus on the Field control; the operator and
    // value carry over because the new field supports them.
    await expect(field).toBeFocused()
    await expect(field).toHaveText('Assignee')
    await expect(
      reporter.getByRole('combobox', { name: 'Operator' }),
    ).toHaveText('equals')
    await expect(reporter.getByRole('textbox', { name: 'Value' })).toHaveValue(
      'ana',
    )

    const missing = condition(owner, 'Condition 1')
    const operator = missing.getByRole('combobox', { name: 'Operator' })
    await operator.focus()
    await page.keyboard.press('ArrowDown')
    await expect(
      page.getByRole('listbox').getByRole('option', { name: 'is missing' }),
    ).toBeFocused()
    // Text operators in table order: equals … is not empty text, is missing.
    for (let step = 0; step < 7; step += 1) await page.keyboard.press('ArrowUp')
    await expect(
      page
        .getByRole('listbox')
        .getByRole('option', { name: 'equals', exact: true }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(operator).toBeFocused()
    await expect(operator).toHaveText('equals')
    await expect(missing.getByRole('textbox', { name: 'Value' })).toHaveValue(
      '',
    )
  })

  test('Enter and Space on Add actions append and focus the new Field control', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openTextFilter(page, playgroundUrl)
    const group = rootGroup(root)
    await group.locator(':scope > [data-part="add-rule"]').focus()
    await page.keyboard.press('Enter')
    const added = condition(group, 'Condition 3')
    await expect(added.getByRole('combobox', { name: 'Field' })).toBeFocused()
    await expect(status(root)).toHaveText('Condition added.')

    await group.locator(':scope > [data-part="add-group"]').focus()
    await page.keyboard.press('Space')
    const newGroup = nestedGroup(group, 'Group 4: All conditions (AND)')
    await expect(
      condition(newGroup, 'Condition 1').getByRole('combobox', {
        name: 'Field',
      }),
    ).toBeFocused()
    // Group 4 is at depth 2 of 3: it still offers Add group; a group inside it does not.
    await newGroup.locator(':scope > [data-part="add-group"]').focus()
    await page.keyboard.press('Enter')
    const deepest = nestedGroup(newGroup, 'Group 4.2')
    await expect(
      condition(deepest, 'Condition 1').getByRole('combobox', {
        name: 'Field',
      }),
    ).toBeFocused()
    await expect(deepest.locator('[data-part="add-group"]')).toHaveCount(0)
  })

  test('Enter on Remove recovers focus after the first, middle and last conditions and groups', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openTextFilter(page, playgroundUrl)
    const group = rootGroup(root)

    // Two more conditions so the root has a first, middle and last item.
    await group.locator(':scope > [data-part="add-rule"]').click()
    await group.locator(':scope > [data-part="add-rule"]').click()
    // Last item: focus goes to the previous item's remove button.
    await condition(group, 'Condition 4')
      .getByRole('button', { name: /^Remove condition 4/ })
      .focus()
    await page.keyboard.press('Enter')
    await expect(status(root)).toHaveText('Condition 4 removed.')
    await expect(
      condition(group, 'Condition 3').getByRole('button', {
        name: /^Remove condition 3/,
      }),
    ).toBeFocused()

    // First item: focus goes to the remove button now at that position.
    await condition(group, 'Condition 1')
      .getByRole('button', { name: /^Remove condition 1/ })
      .focus()
    await page.keyboard.press('Enter')
    const owner = nestedGroup(group, 'Group 1: Any condition (OR)')
    await expect(
      header(owner).getByRole('button', { name: 'Remove group 1' }),
    ).toBeFocused()

    // Middle item inside the group, then its last item.
    await condition(owner, 'Condition 1')
      .getByRole('button', { name: 'Remove condition 1: Assignee is missing' })
      .focus()
    await page.keyboard.press('Enter')
    await expect(
      condition(owner, 'Condition 1').getByRole('button', {
        name: 'Remove condition 1: Reporter equals ana',
      }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    // The group is empty now: its own Add condition button.
    await expect(owner.locator(':scope > [data-part="add-rule"]')).toBeFocused()
    await expect(
      owner.getByText('Add a condition to this group or remove it.'),
    ).toHaveCount(0)

    // A group as the middle item, then the last remaining item.
    await header(owner).getByRole('button', { name: 'Remove group 1' }).focus()
    await page.keyboard.press('Enter')
    await expect(status(root)).toHaveText('Group 1 removed.')
    const remaining = condition(group, 'Condition 1').getByRole('button', {
      name: /^Remove condition 1/,
    })
    await expect(remaining).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(group.locator(':scope > [data-part="add-rule"]')).toBeFocused()
    await expect(group.locator(':scope > [data-part="empty"]')).toHaveText(
      'No conditions. All issues match.',
    )
  })

  test('Enter applies through the form; a failed Apply focuses the first invalid control and is announced', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openTextFilter(page, playgroundUrl)
    await expectNoAxeViolations(page, { include: '.qb-text-filter' })
    await runApplyScenario(root)

    const group = rootGroup(root)
    const title = condition(group, 'Condition 1').getByRole('textbox', {
      name: 'Value',
    })
    await title.fill('')
    // Add a second invalid condition so the focus target is the first in document order.
    await group.locator(':scope > [data-part="add-rule"]').click()
    await title.focus()
    await page.keyboard.press('Enter')
    await expect(status(root)).toHaveText(
      'Filter not applied. 2 conditions need attention.',
    )
    await expect(title).toBeFocused()
    await expect(title).toHaveAttribute('aria-invalid', 'true')
    await expect(title).toHaveAccessibleDescription(
      'Enter a value. To match an empty value, choose "is empty text" or "is missing".',
    )
    const added = condition(group, 'Condition 3').getByRole('combobox', {
      name: 'Field',
    })
    await expect(added).toHaveAttribute('aria-invalid', 'true')
    await expect(added).toHaveAccessibleDescription('Choose a field.')
    // The applied expression is unchanged.
    await expect(page.getByText('Applied filter (revision 1)')).toBeVisible()
    await expectNoAxeViolations(page, { include: '.qb-text-filter' })

    // axe with a picker open.
    await added.focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('listbox')).toBeVisible()
    await expectNoAxeViolations(page, {
      include: ['.qb-text-filter', '.ghost-query-builder-listbox'],
    })
  })

  test('custom editor: pending text blocks Apply and focus moves to the editor', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=${encodeURIComponent('query-builder/custom-editor')}`,
    )
    const root = page.getByRole('group', { name: 'Assignment filter' })
    const person = root.getByRole('combobox', { name: 'Value' })
    await expect(person).toHaveValue('ben')
    await person.fill('be')
    await root.getByRole('button', { name: 'Apply filter' }).click()
    await expect(person).toBeFocused()
    await expect(person).toHaveAccessibleDescription(
      'Pick one of: ana, ben, cy.',
    )
    // The failed Apply re-renders the slot; the uncommitted text stays.
    await expect(person).toHaveValue('be')
    // Replacing the editor drops its uncommitted text: after a field change
    // and back, the input shows the committed person again.
    const field = root.getByRole('combobox', { name: 'Field' })
    await field.click()
    await page.getByRole('option', { name: 'Title' }).click()
    await field.click()
    await page.getByRole('option', { name: 'Assignee' }).click()
    await expect(person).toHaveValue('ben')
    await person.fill('cy')
    await root.getByRole('button', { name: 'Apply filter' }).click()
    await expect(page.getByTestId('applied-summary')).toContainText(
      'Applied revision 1',
    )
    await expect(page.getByTestId('applied-summary')).toContainText('"cy"')
  })

  test('choice value: Select keys pick one or many active options; Escape closes only the popup', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openReference(page, playgroundUrl)
    const added = await addEditorRule(page, root, 'Status')
    const value = added.getByRole('combobox', { name: 'Value' })
    await value.focus()
    await page.keyboard.press('ArrowDown')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()
    await expect(listbox.getByRole('option')).toHaveText(['Open', 'Closed'])
    await expectNoAxeViolations(page, {
      include: ['.qb-reference', '.ghost-query-builder-listbox'],
    })
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(listbox).toBeHidden()
    await expect(value).toBeFocused()
    await expect(value).toHaveText('Closed')

    // "is any of" switches to a multiple select: Space toggles and keeps it open.
    await added.getByRole('combobox', { name: 'Operator' }).click()
    await page.getByRole('option', { name: 'is any of', exact: true }).click()
    await value.focus()
    await page.keyboard.press('ArrowDown')
    await expect(listbox).toHaveAttribute('aria-multiselectable', 'true')
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Space')
    await expect(listbox).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()
    await expect(value).toBeFocused()
    await expect(value).toHaveText('Open, Closed')
    await root.getByRole('button', { name: 'Apply filter' }).click()
    await expect(status(root)).toHaveText('Filter applied.')
  })

  test('yes/no value: no selection until picked, arrows select, a failed Apply focuses the group', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openReference(page, playgroundUrl)
    const added = await addEditorRule(page, root, 'Overdue')
    const group = added.getByRole('radiogroup', { name: 'Value' })
    const yes = group.getByRole('radio', { name: 'Yes' })
    const no = group.getByRole('radio', { name: 'No' })
    await expect(yes).not.toBeChecked()
    await expect(no).not.toBeChecked()
    await root.getByRole('button', { name: 'Apply filter' }).click()
    await expect(status(root)).toHaveText(
      'Filter not applied. 1 condition needs attention.',
    )
    await expect(yes).toBeFocused()
    await expect(group).toHaveAttribute('aria-invalid', 'true')
    await expect(group).toHaveAccessibleDescription(
      'Enter a value. To match an empty value, choose "is empty text" or "is missing".',
    )
    await expectNoAxeViolations(page, { include: '.qb-reference' })
    await page.keyboard.press('ArrowRight')
    await expect(no).toBeFocused()
    await expect(no).toBeChecked()
    await page.keyboard.press('ArrowLeft')
    await expect(yes).toBeChecked()
    await page.keyboard.press('ArrowRight')
    await root.getByRole('button', { name: 'Apply filter' }).click()
    await expect(status(root)).toHaveText('Filter applied.')
    await expect(group).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('number value: arrows step, Enter applies, a half range focuses its To input', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openReference(page, playgroundUrl)
    const added = await addEditorRule(page, root, 'Estimate')
    const value = added.getByRole('spinbutton', { name: 'Value' })
    await value.focus()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowDown')
    await expect(value).toHaveValue('0')
    // Enter commits and submits the form; 0 is an ordinary value.
    await page.keyboard.press('Enter')
    await expect(status(root)).toHaveText('Filter applied.')
    await expect(value).toBeFocused()

    await added.getByRole('combobox', { name: 'Operator' }).click()
    await page.getByRole('option', { name: 'is between', exact: true }).click()
    const range = added.getByRole('group', { name: 'Value' })
    const from = range.getByRole('spinbutton', { name: 'From' })
    const to = range.getByRole('spinbutton', { name: 'To' })
    await from.fill('2')
    await page.keyboard.press('Tab')
    await expect(to).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(status(root)).toHaveText(
      'Filter not applied. 1 condition needs attention.',
    )
    await expect(to).toBeFocused()
    await expect(to).toHaveAccessibleDescription('Enter both numbers.')
    await expect(page.getByTestId('qb-state')).toContainText('revision 1')
    await expectNoAxeViolations(page, { include: '.qb-reference' })
    await to.fill('5')
    await page.keyboard.press('Enter')
    await expect(status(root)).toHaveText('Filter applied.')
    await expect(page.getByTestId('qb-state')).toContainText('revision 2')
  })

  test('date value: Enter commits typed dates, an incomplete range keeps the applied filter and focuses To', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openReference(page, playgroundUrl)
    await hook(page, 'restoreValid')
    await expect(page.getByTestId('qb-last-apply')).toHaveText(
      'applied revision 1',
    )
    const added = await addEditorRule(page, root, 'Due date', 'is between')
    const range = added.getByRole('group', { name: 'Value' })
    const from = range.getByRole('textbox', { name: 'From' })
    const to = range.getByRole('textbox', { name: 'To' })
    await from.fill('2026-12-01')
    await from.press('Enter')
    await expect(from).toBeFocused()
    await root.getByRole('button', { name: 'Apply filter' }).click()
    await expect(to).toBeFocused()
    await expect(to).toHaveAttribute('aria-invalid', 'true')
    await expect(to).toHaveAccessibleDescription(/Enter both dates\./)
    await expect(status(root)).toHaveText(
      'Filter not applied. 1 condition needs attention.',
    )
    await expect(page.getByTestId('qb-last-apply')).toHaveText(
      'applied revision 1',
    )
    await expectNoAxeViolations(page, { include: '.qb-reference' })

    // Text the picker cannot commit blocks Apply: inside a form the picker's
    // native validity stops the submit, and the input explains why.
    await to.fill('2026-12')
    await root.getByRole('button', { name: 'Apply filter' }).click()
    await expect(to).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByTestId('qb-last-apply')).toHaveText(
      'applied revision 1',
    )

    await to.fill('2026-12-15')
    await to.press('Enter')
    await root.getByRole('button', { name: 'Apply filter' }).click()
    await expect(status(root)).toHaveText('Filter applied.')
    await expect(page.getByTestId('qb-last-apply')).toHaveText(
      'applied revision 2',
    )

    // The calendar opens from its trigger, passes axe open, and Escape
    // returns focus to the trigger.
    const calendar = range.getByRole('button', { name: /^Choose date/ }).last()
    await calendar.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expectNoAxeViolations(page, {
      include: ['.qb-reference', '.ghost-query-builder-calendar'],
    })
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(calendar).toBeFocused()
  })

  test('restore, reset and clear move focus from a removed node to the root Add condition button', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openReference(page, playgroundUrl)
    const group = rootGroup(root)
    const urgent = nestedGroup(group, 'Group 2')

    // Restore-time issues show at once, with the retired label and static text.
    const sev = condition(urgent, 'Condition 2')
    await expect(sev).toHaveAttribute('data-retired', '')
    await expect(sev.getByRole('combobox', { name: 'Field' })).toHaveText(
      'Severity',
    )
    await expect(
      sev.getByRole('combobox', { name: 'Field' }),
    ).toHaveAccessibleDescription(
      'Severity is no longer available. Choose another field or remove this condition.',
    )
    await expectNoAxeViolations(page, { include: '.qb-reference' })

    await sev.getByRole('button', { name: /^Remove condition 2/ }).focus()
    await hook(page, 'restoreValid')
    await expect(group.locator(':scope > [data-part="add-rule"]')).toBeFocused()
    await expect(page.getByTestId('qb-last-apply')).toHaveText(
      'applied revision 1',
    )
    await expect(status(root)).toHaveText('Filter applied.')

    // Focus on a surviving control stays on it after reset remounts editors.
    const title = condition(group, 'Condition 1').getByRole('textbox', {
      name: 'Value',
    })
    await title.fill('crashes')
    await hook(page, 'reset')
    await expect(title).toHaveValue('crash')
    await expect(title).toBeFocused()

    await hook(page, 'clear')
    await expect(group.locator(':scope > [data-part="add-rule"]')).toBeFocused()
    await expect(
      header(group).getByRole('checkbox', { name: /^NOT/ }),
    ).toBeDisabled()
    await expectNoAxeViolations(page, { include: '.qb-reference' })

    // Restoring a filter with issues announces them without moving focus.
    await hook(page, 'restoreSaved')
    await expect(status(root)).toHaveText(
      'Saved filter opened. 1 condition needs attention.',
    )
    await expect(group.locator(':scope > [data-part="add-rule"]')).toBeFocused()
  })

  test('a schema change flags the applied expression as stale and shows the issue at once', async ({
    page,
    playgroundUrl,
  }) => {
    const root = await openReference(page, playgroundUrl)
    await hook(page, 'restoreValid')
    await expect(page.getByTestId('qb-state')).toContainText('revision 1')
    await hook(page, 'retireTitle')
    await expect(page.getByTestId('qb-state')).toContainText('1 stale')
    await expect(page.getByTestId('qb-last-apply')).toHaveText(
      'applied revision 1',
    )
    const rule = condition(rootGroup(root), 'Condition 1')
    await expect(rule).toHaveAttribute('data-retired', '')
    await expect(
      rule.getByRole('combobox', { name: 'Field' }),
    ).toHaveAccessibleDescription(
      'Title is no longer available. Choose another field or remove this condition.',
    )
  })

  test('read-only renders text with no Tab stops; right-to-left keeps the keyboard contract; narrow widths do not overflow', async ({
    page,
    playgroundUrl,
  }) => {
    await openReference(page, playgroundUrl)
    const readonly = page.getByRole('group', { name: 'Read-only filter' })
    await expect(readonly).toHaveAttribute('data-readonly', '')
    await expect(
      readonly.locator(
        'button, input, select, textarea, [tabindex], [role="combobox"]',
      ),
    ).toHaveCount(0)
    await expect(readonly).toContainText('Severity')

    const rtl = page.getByRole('group', { name: 'Right-to-left filter' })
    const and = header(rootGroup(rtl)).getByRole('radio', {
      name: 'All conditions (AND)',
    })
    const or = header(rootGroup(rtl)).getByRole('radio', {
      name: 'Any condition (OR)',
    })
    await and.focus()
    // In right-to-left, ArrowLeft moves to the next radio in reading order.
    await page.keyboard.press('ArrowLeft')
    await expect(or).toBeFocused()
    await expect(or).toBeChecked()
    await page.keyboard.press('ArrowRight')
    await expect(and).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(
      header(rootGroup(rtl)).getByRole('checkbox', { name: /^NOT/ }),
    ).toBeFocused()

    // The example's layout CSS wraps conditions at phone width.
    await page.setViewportSize({ width: 360, height: 800 })
    await openTextFilter(page, playgroundUrl)
    const overflow = await page
      .locator('.qb-text-filter')
      .evaluate((element) => element.scrollWidth > element.clientWidth + 1)
    expect(overflow).toBe(false)
  })
})
