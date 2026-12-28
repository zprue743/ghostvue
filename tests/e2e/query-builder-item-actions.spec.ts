import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Duplicate and move through the `item-actions` slot
 * (docs/components/query-builder-spec.md, "Duplicate and move amendment").
 * The menu runs on examples/query-builder/themed-saved-filters, plain buttons
 * on the playground's `?query-builder=actions` fixture. Every key is pressed on
 * the element that has focus, and focus is never set on the expected target.
 */

/** Every text the builder's own status region shows, in order. */
async function recordStatus(root: Locator): Promise<() => Promise<string[]>> {
  const status = root.locator(':scope > [data-part="status"]')
  const texts = await status.evaluateHandle((node) => {
    const seen: string[] = []
    new MutationObserver(() => {
      const text = node.textContent.trim()
      if (text !== '') seen.push(text)
    }).observe(node, { characterData: true, childList: true, subtree: true })
    return seen
  })
  return () => texts.evaluate((seen) => seen.splice(0))
}

test.describe('Query builder item actions in a menu @component:GhostQueryBuilder', () => {
  const EXAMPLE_ID = 'query-builder/themed-saved-filters'

  async function openExample(page: Page, playgroundUrl: string) {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const root = page.getByRole('group', { name: 'Support queue' })
    await expect(root).toBeVisible()
    return {
      root,
      rules: root.locator('[data-part="rule"]'),
      actions: (name: string) =>
        root.getByRole('button', { name: `Actions for ${name}`, exact: true }),
    }
  }

  /** Opens the menu of the focused button and picks an entry with the keyboard. */
  async function pick(page: Page, name: string): Promise<void> {
    await page.keyboard.press('Enter')
    const item = page.getByRole('menuitem', { name, exact: true })
    await expect(item).toBeVisible()
    for (let step = 0; step < 6; step += 1) {
      if (await item.evaluate((node) => node === document.activeElement)) break
      await page.keyboard.press('ArrowDown')
    }
    await expect(item).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toHaveCount(0)
  }

  test('duplicates, moves in and between groups, and keeps focus on the item @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, rules, actions } = await openExample(page, playgroundUrl)
    const said = await recordStatus(root)
    const tickets = page.locator('.qb-saved__ticket-key')
    await expect(tickets).toHaveText(['SUP-410'])

    // Duplicate: focus goes to the first control of the copy, as after Add.
    await actions('Condition 1: Plan is Business').focus()
    await pick(page, 'Duplicate')
    await expect(rules).toHaveCount(3)
    await expect(
      rules.nth(1).getByRole('combobox', { name: 'Field' }),
    ).toBeFocused()
    await expect.poll(said).toEqual(['Condition duplicated.'])

    // Two moves in a row from the same button, without a search for it.
    await actions('Condition 1: Plan is Business').focus()
    await pick(page, 'Move down')
    await expect(actions('Condition 2: Plan is Business')).toBeFocused()
    await expect
      .poll(said)
      .toEqual(['Condition moved to position 2 in Top level.'])
    await pick(page, 'Move down')
    await expect(actions('Condition 3: Plan is Business')).toBeFocused()
    await expect
      .poll(said)
      .toEqual(['Condition moved to position 3 in Top level.'])

    // Into a group and back out. The group is announced by its visible heading.
    await root.getByRole('button', { name: 'Add group' }).press('Enter')
    await expect(rules).toHaveCount(4)
    await expect.poll(said).toHaveLength(1)
    await actions('Condition 3: Plan is Business').focus()
    await pick(page, 'Group 4: All conditions (AND)')
    const group = root.locator('[data-part="group"][data-depth="2"]')
    await expect(group.locator('[data-part="rule"]')).toHaveCount(2)
    await expect(
      group.getByRole('button', {
        name: 'Actions for Condition 2: Plan is Business',
      }),
    ).toBeFocused()
    await expect
      .poll(said)
      .toEqual([
        'Condition moved to position 2 in Group 3: All conditions (AND).',
      ])
    await pick(page, 'Top level')
    await expect(group.locator('[data-part="rule"]')).toHaveCount(1)
    await expect(actions('Condition 4: Plan is Business')).toBeFocused()

    // Only the draft changed.
    await expect(tickets).toHaveText(['SUP-410'])
    await expect(root.getByRole('button', { name: 'Reset' })).toBeEnabled()
  })

  test('Escape closes the menu and the button keeps focus', async ({
    page,
    playgroundUrl,
  }) => {
    const { rules, actions } = await openExample(page, playgroundUrl)
    const button = actions('Condition 2: Escalated is Yes')
    await button.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(button).toBeFocused()
    await expect(rules).toHaveCount(2)
    // The app's control is an ordinary Tab stop before Remove.
    await page.keyboard.press('Tab')
    await expect(
      rules.nth(1).getByRole('button', { name: /^Remove/ }),
    ).toBeFocused()
  })

  test('axe: the menu closed and open, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID, mode)
      const root = page.getByRole('group', { name: 'Support queue' })
      await root.getByRole('button', { name: 'Add group' }).press('Enter')
      await expectNoAxeViolations(page)
      await root
        .getByRole('button', { name: /^Actions for Condition 1/ })
        .first()
        .press('Enter')
      await expect(
        page.getByRole('menu').getByRole('group', { name: 'Move to' }),
      ).toBeVisible()
      // The menu is portaled out of the page's landmarks, as every overlay is.
      await expectNoAxeViolations(page, {
        include: ['[data-testid="ghost-example-preview"]', '[role="menu"]'],
      })
    }
  })
})

test.describe('Query builder item actions as plain buttons @component:GhostQueryBuilder', () => {
  async function openFixture(page: Page, playgroundUrl: string) {
    await page.goto(`${playgroundUrl}/?query-builder=actions`)
    const root = page.getByRole('group', { name: 'Issue filter' })
    await expect(root).toBeVisible()
    return { root, groups: root.locator('[data-part="group"][data-depth="2"]') }
  }

  test('the used button keeps focus until it is disabled or gone @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, groups } = await openFixture(page, playgroundUrl)
    const said = await recordStatus(root)
    const rules = groups.first().locator('[data-part="rule"]')
    const button = (index: number, name: string) =>
      rules.nth(index).getByRole('button', { name })
    await expect(rules).toHaveCount(3)

    await button(0, 'Move down').focus()
    await page.keyboard.press('Enter')
    await expect(button(1, 'Move down')).toBeFocused()
    await expect.poll(said).toHaveLength(1)
    // At the last place "Down" is disabled, so the item's first button takes over.
    await page.keyboard.press('Enter')
    await expect(button(2, 'Move down')).toBeDisabled()
    await expect(button(2, 'Duplicate')).toBeFocused()
    await expect(rules.nth(2).getByRole('textbox')).toHaveValue('crash')
    await expect
      .poll(said)
      .toEqual([
        'Condition moved to position 3 in Group 2: Any condition (OR).',
      ])

    // To the top level: the button for that target is gone after the move.
    await button(2, 'to Top level').focus()
    await page.keyboard.press('Space')
    await expect(rules).toHaveCount(2)
    const moved = root.locator('[data-part="rule"]').last()
    await expect(moved.getByRole('textbox')).toHaveValue('crash')
    await expect(moved.getByRole('button', { name: 'Duplicate' })).toBeFocused()
  })

  test('moves a group with everything in it and never offers its own groups @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, groups } = await openFixture(page, playgroundUrl)
    await expect(groups).toHaveCount(2)
    const actions = groups
      .first()
      .locator(
        ':scope > [data-part="group-header"] > [data-part="item-actions"]',
      )
    await expect(actions.getByRole('button')).toHaveText([
      'Duplicate',
      'Up',
      'Down',
      'To Group 3: NOT any condition (OR)',
    ])
    await actions.getByRole('button', { name: 'to Group 3' }).focus()
    await page.keyboard.press('Enter')
    await expect(groups).toHaveCount(1)
    const nested = root.locator('[data-part="group"][data-depth="3"]')
    await expect(nested.locator('[data-part="rule"]')).toHaveCount(3)
    await expect(
      nested
        .locator(':scope > [data-part="group-header"]')
        .getByRole('button', { name: 'Duplicate' }),
    ).toBeFocused()
  })
})
