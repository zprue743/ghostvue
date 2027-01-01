import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The themed query builder examples: a release-blocker report, saved filters
 * with a retired field, and a GhostCombobox person lookup in the `value`
 * slot. Each test presses the documented key on the focused control and
 * asserts real focus, ARIA state and the results the example shows. Axe runs
 * with the portaled lists closed and open.
 */

/** Presses `key` on a control after focusing it and checking it has focus. */
async function press(control: Locator, key: string): Promise<void> {
  await control.focus()
  await expect(control).toBeFocused()
  await control.page().keyboard.press(key)
}

function rootGroup(root: Locator): Locator {
  return root.locator(':scope > [data-part="group"]')
}

function rootRules(root: Locator): Locator {
  return rootGroup(root).locator(
    ':scope > [data-part="children"] > li > [data-part="rule"]',
  )
}

function nestedGroup(root: Locator): Locator {
  return rootGroup(root).locator(
    ':scope > [data-part="children"] > li > [data-part="group"]',
  )
}

/** The builder's own polite status region. */
function builderStatus(root: Locator): Locator {
  return root.locator(':scope > [data-part="status"]')
}

/*
 * The examples paint their portaled lists themselves, because the lists open
 * outside the example's theme scope. These checks hold that copy to the select
 * recipe: as wide as the trigger, rows of the small control height, and a mark
 * on the chosen row that is not color alone.
 */
async function expectListLikeRecipe(
  trigger: Locator,
  listbox: Locator,
): Promise<void> {
  const list = listbox.locator(
    'xpath=ancestor::*[contains(concat(" ", @class, " "), " ghost-query-builder-listbox ")][1]',
  )
  const triggerWidth = await trigger.evaluate(
    (node) => node.getBoundingClientRect().width,
  )
  const listWidth = await list.evaluate(
    (node) => node.getBoundingClientRect().width,
  )
  expect(listWidth).toBeGreaterThanOrEqual(triggerWidth - 0.5)

  const rowMin = await list.evaluate((node) => {
    const probe = document.createElement('div')
    probe.style.blockSize = 'var(--ghost-control-size-sm-min)'
    node.append(probe)
    const size = probe.getBoundingClientRect().height
    probe.remove()
    return size
  })
  expect(rowMin).toBeGreaterThanOrEqual(28)
  const heights = await listbox
    .getByRole('option')
    .evaluateAll((rows) =>
      rows.map((row) => row.getBoundingClientRect().height),
    )
  expect(heights.length).toBeGreaterThan(0)
  for (const height of heights) {
    expect(height).toBeGreaterThanOrEqual(rowMin - 0.5)
  }
}

/** The painted mark of an option: the start bar or the end check. */
async function optionMark(
  option: Locator,
): Promise<{ bar: number; check: number }> {
  return option.evaluate((node) => {
    const size = (pseudo: string) => {
      const style = getComputedStyle(node, pseudo)
      return style.content === 'none' || style.content === 'normal'
        ? 0
        : parseFloat(style.inlineSize) || 0
    }
    return { bar: size('::before'), check: size('::after') }
  })
}

test.describe('Themed issue report example @component:GhostQueryBuilder', () => {
  const EXAMPLE_ID = 'query-builder/themed-issue-report'

  async function openReport(page: Page) {
    const root = page.getByRole('group', { name: 'Release blockers' })
    await expect(root).toBeVisible()
    await expect(issueKeys(page)).toHaveText(['TL-201', 'TL-202', 'TL-203'])
    await expect(resultsStatus(page)).toHaveText('Revision 1: 3 issues match.')
    return root
  }

  function resultsCard(page: Page): Locator {
    return page.locator('section[aria-labelledby="qb-report-results-heading"]')
  }

  function issueKeys(page: Page): Locator {
    return resultsCard(page).locator('tbody th[scope="row"]')
  }

  function resultsStatus(page: Page): Locator {
    return resultsCard(page).getByRole('status')
  }

  test('edits the draft while the applied results stay, then applies with Enter', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = await openReport(page)
    const group = nestedGroup(root)

    // Arrow Up steps the themed number input; only the draft changes.
    const estimate = rootRules(root)
      .nth(1)
      .getByRole('spinbutton', { name: 'Value' })
    await press(estimate, 'ArrowUp')
    await expect(estimate).toHaveValue('6')
    await expect(estimate).toBeFocused()
    await expect(root.getByText('Unapplied changes')).toBeVisible()
    await expect(
      root.getByRole('button', { name: 'Save applied filter' }),
    ).toBeEnabled()
    await expect(issueKeys(page)).toHaveText(['TL-201', 'TL-202', 'TL-203'])

    // Enter in the themed text value submits the form, which applies.
    const title = group.getByRole('textbox', { name: 'Value' })
    await title.fill('sync')
    await press(title, 'Enter')
    await expect(builderStatus(root)).toHaveText('Filter applied.')
    await expect(title).toBeFocused()
    await expect(issueKeys(page)).toHaveText(['TL-201', 'TL-203'])
    await expect(resultsStatus(page)).toHaveText('Revision 2: 2 issues match.')
    await expect(root.getByText('Unapplied changes')).toBeHidden()
    await expect(root.getByRole('button', { name: 'Reset' })).toBeDisabled()

    const save = root.getByRole('button', { name: 'Save filter' })
    await press(save, 'Enter')
    await expect(
      page.locator('.qb-report__note[role="status"]').first(),
    ).toHaveText('Saved the applied filter as “Report filter 1”.')
  })

  test('blocks Apply on an empty value and keeps the applied results', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = await openReport(page)
    const title = nestedGroup(root).getByRole('textbox', { name: 'Value' })
    await title.fill('')

    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(title).toBeFocused()
    await expect(title).toHaveAttribute('aria-invalid', 'true')
    await expect(title).toHaveAccessibleDescription(/^Enter a value\./)
    await expect(issueKeys(page)).toHaveText(['TL-201', 'TL-202', 'TL-203'])
    await expect(resultsStatus(page)).toHaveText('Revision 1: 3 issues match.')

    // Reset returns the draft to the applied filter.
    await press(root.getByRole('button', { name: 'Reset' }), 'Enter')
    await expect(
      nestedGroup(root).getByRole('textbox', { name: 'Value' }),
    ).toHaveValue('crash')
  })

  test('paints its portaled list like the select recipe', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = await openReport(page)
    const field = nestedGroup(root)
      .getByRole('combobox', { name: 'Field' })
      .first()
    await expect(field).toHaveText('Priority')
    await press(field, 'ArrowDown')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()
    await expectListLikeRecipe(field, listbox)

    // One choice: a bar marks the chosen row, and no other row has one.
    const chosen = listbox.getByRole('option', { name: 'Priority' })
    await expect(chosen).toHaveAttribute('aria-selected', 'true')
    expect((await optionMark(chosen)).bar).toBeGreaterThan(0)
    const other = listbox.locator('[role="option"][aria-selected="false"]')
    expect((await optionMark(other.first())).bar).toBe(0)

    // Forced colors drop the fill; the chosen row keeps a system highlight.
    await page.emulateMedia({ forcedColors: 'active' })
    const fill = (row: Locator) =>
      row.evaluate((node) => getComputedStyle(node).backgroundColor)
    expect(await fill(chosen)).not.toBe(await fill(other.last()))
    expect((await optionMark(chosen)).bar).toBeGreaterThan(0)
  })

  test('picks a themed choice value with the keyboard', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = await openReport(page)
    const priority = nestedGroup(root)
      .getByRole('combobox', { name: 'Value' })
      .first()
    await expect(priority).toHaveText('Urgent')

    await press(priority, 'ArrowDown')
    await expect(priority).toHaveAttribute('aria-expanded', 'true')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()
    await expectNoAxeViolations(page, {
      include: ['.qb-report', '[role="listbox"]'],
    })
    await page.keyboard.press('End')
    await expect(listbox.getByRole('option', { name: 'Low' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(listbox).toBeHidden()
    await expect(priority).toBeFocused()
    await expect(priority).toHaveText('Low')

    // Escape closes the list without changing the value.
    await press(priority, 'ArrowDown')
    await expect(listbox).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()
    await expect(priority).toBeFocused()
    await expect(priority).toHaveText('Low')
  })

  test('moves focus after adding and removing conditions and groups', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = await openReport(page)
    const group = nestedGroup(root)

    // Add condition appends a condition and focuses its Field control.
    await press(group.locator(':scope > [data-part="add-rule"]'), 'Enter')
    const added = group
      .locator(':scope > [data-part="children"] > li > [data-part="rule"]')
      .last()
    await expect(added).toHaveAccessibleName('Condition 4')
    await expect(added.getByRole('combobox', { name: 'Field' })).toBeFocused()

    // Removing the first condition focuses the Remove button now in its place.
    await press(
      group.getByRole('button', { name: /^Remove condition 1: Priority/ }),
      'Enter',
    )
    await expect(
      group.getByRole('button', {
        name: /^Remove condition 1: Customer reported/,
      }),
    ).toBeFocused()
    await expect(builderStatus(root)).not.toHaveText('')

    // Removing the last condition focuses the previous item's Remove button.
    await press(
      group.getByRole('button', { name: 'Remove condition 3' }),
      'Enter',
    )
    await expect(
      group.getByRole('button', { name: /^Remove condition 2: Title/ }),
    ).toBeFocused()

    // Removing the group, the root's last item, focuses the previous
    // condition's Remove button.
    await press(root.getByRole('button', { name: 'Remove group 4' }), 'Enter')
    await expect(group).toHaveCount(0)
    await expect(
      rootGroup(root).getByRole('button', {
        name: /^Remove condition 3: Due date/,
      }),
    ).toBeFocused()

    // The applied results do not change until Apply.
    await expect(issueKeys(page)).toHaveText(['TL-201', 'TL-202', 'TL-203'])
    await expectNoAxeViolations(page, { include: '.qb-report' })
  })

  test('commits a typed date with Enter and opens the themed calendar', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = await openReport(page)
    const due = rootRules(root).nth(2)
    const input = due.getByRole('textbox', { name: 'Value' })

    // Half-typed text is pending: Apply is blocked and focus moves to it.
    await input.fill('2026-12')
    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(input).toBeFocused()
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(resultsStatus(page)).toHaveText('Revision 1: 3 issues match.')

    await input.fill('2026-12-10')
    await press(input, 'Enter')
    await expect(input).toHaveValue('2026-12-10')
    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(issueKeys(page)).toHaveText(['TL-201', 'TL-203'])
    await expect(resultsStatus(page)).toHaveText('Revision 2: 2 issues match.')

    const calendar = due.getByRole('button', { name: /^Choose date/ })
    await press(calendar, 'Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expectNoAxeViolations(page, {
      include: ['.qb-report', '[role="dialog"]'],
    })
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(calendar).toBeFocused()
  })

  test('fits a 390px viewport without page overflow', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID, 'dark')
    await openReport(page)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0)
    await expectNoAxeViolations(page, { include: '.qb-report' })
  })
})

test.describe('Themed saved filters example @component:GhostQueryBuilder', () => {
  const EXAMPLE_ID = 'query-builder/themed-saved-filters'

  function ticketKeys(page: Page): Locator {
    return page.locator('.qb-saved__ticket-key')
  }

  async function openSaved(page: Page, name: string): Promise<void> {
    const picker = page.getByRole('combobox', { name: 'Saved filter' })
    await press(picker, 'ArrowDown')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()
    const option = listbox.getByRole('option', { name })
    // Arrow keys move through the saved filters until the wanted one has focus.
    for (let step = 0; step < 4; step += 1) {
      if (await option.evaluate((node) => node === document.activeElement)) {
        break
      }
      await page.keyboard.press('ArrowDown')
    }
    await expect(option).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(listbox).toBeHidden()
    await expect(picker).toHaveText(name)
    const open = page.getByRole('button', { name: 'Open filter' })
    await press(open, 'Enter')
    await expect(open).toBeFocused()
  }

  test('restores a saved filter and applies it', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Support queue' })
    await expect(ticketKeys(page)).toHaveText(['SUP-410'])

    await openSaved(page, 'Waiting a day or more')
    await expect(ticketKeys(page)).toHaveText(['SUP-410', 'SUP-412', 'SUP-413'])
    await expect(
      page.locator('.qb-saved__header [role="status"]').first(),
    ).toHaveText('Opened “Waiting a day or more”.')
    await expect(
      rootRules(root).first().getByRole('combobox', { name: 'Field' }),
    ).toHaveText('Waiting (hours)')
  })

  test('a saved period applies, changes and stays apart from dates @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Support queue' })
    await openSaved(page, 'Reply due this week')
    await expect(ticketKeys(page)).toHaveText(['SUP-411', 'SUP-412'])
    const rule = rootRules(root).first()
    const operator = rule.getByRole('combobox', { name: 'Operator' })
    const period = rule.getByRole('combobox', { name: 'Value' })
    await expect(operator).toHaveText('is within')
    await expect(period).toHaveText('this week')

    // One option down is next week. The results wait for Apply.
    await press(period, 'ArrowDown')
    await expect(page.getByRole('option')).toHaveText([
      'today',
      'tomorrow',
      'this week',
      'next week',
    ])
    await expect(page.getByRole('option', { name: 'this week' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(period).toBeFocused()
    await expect(period).toHaveText('next week')
    await expect(
      rule.getByRole('button', {
        name: 'Remove condition 1: Reply due is within next week',
      }),
    ).toBeVisible()
    await expect(ticketKeys(page)).toHaveText(['SUP-411', 'SUP-412'])
    const apply = root.getByRole('button', { name: 'Apply filter' })
    await press(apply, 'Enter')
    await expect(ticketKeys(page)).toHaveText(['SUP-410'])

    // A period is no date: "is on" starts empty and blocks Apply.
    await press(operator, 'ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(operator).toHaveText('is on')
    await press(apply, 'Enter')
    const date = rule.getByRole('textbox', { name: 'Value' })
    await expect(date).toBeFocused()
    await expect(date).toHaveValue('')
    await expect(date).toHaveAttribute('aria-invalid', 'true')
    await expect(ticketKeys(page)).toHaveText(['SUP-410'])
  })

  test('a saved rule on labels applies, and keeps its labels when the operator changes @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Support queue' })
    await openSaved(page, 'Not labelled Bug')
    // SUP-413 has an empty list, which includes none of the labels.
    await expect(ticketKeys(page)).toHaveText(['SUP-411', 'SUP-413'])
    const rule = rootRules(root).first()
    const operator = rule.getByRole('combobox', { name: 'Operator' })
    const labels = rule.getByRole('combobox', { name: 'Value' })
    await expect(operator).toHaveText('includes none of')
    await expect(labels).toHaveText('Bug')

    // Add Billing with the keyboard: up from the selected Bug.
    await press(labels, 'ArrowDown')
    const billing = page.getByRole('option', { name: 'Billing' })
    await expect(page.getByRole('option', { name: 'Bug' })).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(billing).toBeFocused()
    await page.keyboard.press('Space')
    await expect(billing).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Escape')
    await expect(labels).toBeFocused()

    // From "includes none of" one up to "includes all of".
    await press(operator, 'ArrowDown')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect(operator).toHaveText('includes all of')
    await expect(
      rule.getByRole('button', {
        name: /^Remove condition 1: Labels includes all of (Bug, Billing|Billing, Bug)$/,
      }),
    ).toBeVisible()
    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(ticketKeys(page)).toHaveText(['SUP-410'])
  })

  test('marks chosen labels with a check in its portaled list', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Support queue' })
    await openSaved(page, 'Not labelled Bug')
    const labels = rootRules(root)
      .first()
      .getByRole('combobox', { name: 'Value' })
    await press(labels, 'ArrowDown')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toHaveAttribute('aria-multiselectable', 'true')
    await expectListLikeRecipe(labels, listbox)

    // Several choices: a check at the end replaces the bar.
    const bug = await optionMark(listbox.getByRole('option', { name: 'Bug' }))
    expect(bug.check).toBeGreaterThan(0)
    expect(bug.bar).toBe(0)
    const billing = listbox.getByRole('option', { name: 'Billing' })
    expect((await optionMark(billing)).check).toBe(0)
  })

  test('has no axe violations with the period list open', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    await openSaved(page, 'Reply due this week')
    const root = page.getByRole('group', { name: 'Support queue' })
    await press(
      rootRules(root).first().getByRole('combobox', { name: 'Value' }),
      'ArrowDown',
    )
    await expect(page.getByRole('option', { name: 'this week' })).toBeVisible()
    await expectNoAxeViolations(page, {
      include: ['.qb-saved', '[role="listbox"]'],
    })
  })

  test('blocks Apply for a retired field until the condition is removed', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Support queue' })
    await expect(ticketKeys(page)).toHaveText(['SUP-410'])

    await openSaved(page, 'Q3 critical queue')
    const alert = page.getByRole('heading', {
      name: '“Q3 critical queue” needs repair',
    })
    await expect(alert).toBeVisible()
    await expect(builderStatus(root)).toHaveText(
      'Saved filter opened. 1 condition needs attention.',
    )
    const retired = rootRules(root).nth(1)
    await expect(retired).toHaveAttribute('data-retired', '')
    const field = retired.getByRole('combobox', { name: 'Field' })
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toHaveAccessibleDescription(
      'Severity is no longer available. Choose another field or remove this condition.',
    )
    await expectNoAxeViolations(page, { include: '.qb-saved' })

    // Apply is blocked: focus moves to the retired field, results stay.
    const apply = root.getByRole('button', { name: 'Apply filter' })
    await press(apply, 'Enter')
    await expect(field).toBeFocused()
    await expect(ticketKeys(page)).toHaveText(['SUP-410'])

    // Removing the last condition focuses the previous Remove button.
    await press(
      root.getByRole('button', { name: /^Remove condition 2: Severity/ }),
      'Enter',
    )
    await expect(
      root.getByRole('button', { name: /^Remove condition 1: Channel/ }),
    ).toBeFocused()
    await expect(alert).toBeHidden()

    // Removing the only condition left focuses Add condition.
    await press(
      root.getByRole('button', { name: /^Remove condition 1: Channel/ }),
      'Enter',
    )
    await expect(
      rootGroup(root).locator(':scope > [data-part="add-rule"]'),
    ).toBeFocused()
    await press(apply, 'Enter')
    await expect(ticketKeys(page)).toHaveText([
      'SUP-410',
      'SUP-411',
      'SUP-412',
      'SUP-413',
    ])
  })

  test('Reset after a filter that needs repair keeps the applied name', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Support queue' })
    const summary = page.locator(
      'section[aria-labelledby="qb-saved-results-heading"] [role="status"]',
    )
    await expect(summary).toHaveText('Business plan, escalated: 1 ticket.')

    await openSaved(page, 'Q3 critical queue')
    const alert = page.getByRole('heading', {
      name: '“Q3 critical queue” needs repair',
    })
    await expect(alert).toBeVisible()

    // Reset brings back the applied filter, so its name comes back too.
    const reset = root.getByRole('button', { name: 'Reset' })
    await press(reset, 'Enter')
    await expect(alert).toBeHidden()
    await expect(
      rootRules(root).first().getByRole('combobox', { name: 'Field' }),
    ).toHaveText('Plan')

    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(ticketKeys(page)).toHaveText(['SUP-410'])
    await expect(summary).toHaveText('Business plan, escalated: 1 ticket.')

    await press(root.getByRole('button', { name: 'Save a copy' }), 'Enter')
    await expect(
      page.locator('.qb-saved__header [role="status"]').first(),
    ).toHaveText(
      'Saved the applied filter as “Business plan, escalated (copy)”.',
    )
  })

  test('toggles NOT with Space and switches Match with arrow keys', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Support queue' })
    const header = rootGroup(root).locator(
      ':scope > [data-part="group-header"]',
    )

    const not = header.getByRole('checkbox', { name: /^NOT/ })
    await press(not, 'Space')
    await expect(not).toBeChecked()
    await expect(not).toBeFocused()

    const all = header.getByRole('radio', { name: 'All conditions (AND)' })
    const any = header.getByRole('radio', { name: 'Any condition (OR)' })
    await press(all, 'ArrowRight')
    await expect(any).toBeChecked()
    await expect(any).toBeFocused()

    // NOT (Business OR Escalated) leaves the tickets on other plans, unescalated.
    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(ticketKeys(page)).toHaveText(['SUP-411', 'SUP-413'])
  })
})

test.describe('Themed person lookup example @component:GhostQueryBuilder', () => {
  const EXAMPLE_ID = 'query-builder/themed-custom-editor'

  function issueKeys(page: Page): Locator {
    return page.locator('.qb-people__list .ghost-badge')
  }

  test('searches, picks a person with the keyboard and applies', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Review queue' })
    await expect(issueKeys(page)).toHaveText(['TL-301', 'TL-303'])

    const lookup = rootRules(root)
      .first()
      .getByRole('combobox', { name: 'Value' })
    await expect(lookup).toHaveValue('Priya Raman')
    await lookup.fill('mar')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()
    await expect(lookup).toHaveAttribute('aria-expanded', 'true')
    await expectNoAxeViolations(page, {
      include: ['.qb-people', '[role="listbox"]'],
    })

    await page.keyboard.press('ArrowDown')
    await expect(lookup).toBeFocused()
    await expect(lookup).toHaveAttribute('aria-activedescendant', /.+/)
    await page.keyboard.press('Enter')
    await expect(listbox).toBeHidden()
    await expect(lookup).toHaveValue('Marcus Reed')
    await expect(
      root.getByRole('button', {
        name: 'Remove condition 1: Assignee equals Marcus Reed',
      }),
    ).toBeVisible()

    // The reviewer condition is present, and TL-302 has none: nothing matches.
    await press(root.getByRole('button', { name: 'Apply filter' }), 'Enter')
    await expect(page.getByRole('status').last()).toHaveText(
      'Revision 2: 0 issues match.',
    )
  })

  test('blocks Apply after the chosen person is cleared', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Review queue' })
    const lookup = rootRules(root)
      .first()
      .getByRole('combobox', { name: 'Value' })
    await expect(lookup).toHaveValue('Priya Raman')

    // An empty lookup is an empty value: Enter must not apply Priya again.
    await lookup.fill('')
    await page.keyboard.press('Escape')
    await press(lookup, 'Enter')
    await expect(lookup).toBeFocused()
    await expect(lookup).toHaveValue('')
    await expect(lookup).toHaveAttribute('aria-invalid', 'true')
    await expect(lookup).toHaveAccessibleDescription(/^Enter a value\./)
    await expect(page.getByRole('status').last()).toHaveText(
      'Revision 1: 2 issues match.',
    )
  })

  test('blocks Apply while the lookup holds an unpicked name', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Review queue' })
    const lookup = rootRules(root)
      .first()
      .getByRole('combobox', { name: 'Value' })

    await lookup.fill('Nobody')
    await page.keyboard.press('Escape')
    // Enter submits the form; the pending text blocks Apply and keeps focus.
    await press(lookup, 'Enter')
    await expect(lookup).toBeFocused()
    await expect(lookup).toHaveAttribute('aria-invalid', 'true')
    await expect(lookup).toHaveAccessibleDescription(
      'Choose a person from the list.',
    )
    await expect(page.getByRole('status').last()).toHaveText(
      'Revision 1: 2 issues match.',
    )
    await expectNoAxeViolations(page, { include: '.qb-people' })
  })
})
