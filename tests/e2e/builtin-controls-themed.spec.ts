import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Built-in controls of GhostQueryBuilder, GhostBoard and GhostGantt carry the
 * recipe classes of their standalone themed components, so on a
 * `.ghost-theme` page they compute the same styles as a themed GhostButton or
 * GhostSelectTrigger with the same attributes. The fixture page
 * (apps/playground/builtin-controls.html) puts the theme host on <body> and
 * adds no consumer CSS, so every value below comes from the recipes.
 */

const PROPERTIES = [
  'background-color',
  'background-image',
  'border-top-color',
  'border-top-width',
  'border-top-left-radius',
  'color',
  'font-size',
  'min-height',
] as const

async function paint(locator: Locator): Promise<Record<string, string>> {
  return locator.evaluate((element, properties) => {
    const style = getComputedStyle(element)
    return Object.fromEntries(
      properties.map((name) => [name, style.getPropertyValue(name)]),
    )
  }, PROPERTIES)
}

async function expectSamePaint(actual: Locator, standalone: Locator) {
  const expected = await paint(standalone)
  // Guard against comparing two unstyled user-agent buttons.
  expect(expected['border-top-left-radius']).not.toBe('0px')
  expect(await paint(actual)).toEqual(expected)
}

async function openPage(page: Page, playgroundUrl: string): Promise<void> {
  await page.goto(new URL('/builtin-controls.html', playgroundUrl).href)
  await expect(page.getByTestId('standalone-solid')).toBeVisible()
}

/** Keeps hover styles out of the comparison after a pointer click. */
async function parkPointer(page: Page): Promise<void> {
  await page.mouse.move(0, 0)
}

test.describe('Built-in controls on a themed page @component:GhostQueryBuilder @component:GhostBoard @component:GhostGantt', () => {
  test('a query builder button matches the themed GhostButton', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl)
    const builder = page.getByRole('group', { name: 'Query builder' })
    await expectSamePaint(
      builder.getByRole('button', { name: 'Add condition' }),
      page.getByTestId('standalone-neutral'),
    )
    await expectSamePaint(
      builder.locator(
        '[data-part="rule"] [data-part="field"] [role="combobox"]',
      ),
      page.getByTestId('standalone-select-trigger'),
    )
  })

  test('a board dialog select trigger matches the themed GhostSelectTrigger', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl)
    const move = page.getByRole('button', { name: 'Move to… Fix login' })
    await expectSamePaint(move, page.getByTestId('standalone-neutral-sm'))
    await move.click()
    await parkPointer(page)
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    // Column holds focus on open, so compare the unfocused Position trigger.
    await expectSamePaint(
      dialog.getByRole('combobox', { name: 'Position' }),
      page.getByTestId('standalone-select-trigger'),
    )
    await expectSamePaint(
      dialog.locator('[data-board-part="move-cancel"]'),
      page.getByTestId('standalone-neutral'),
    )
    await expect(dialog).not.toHaveCSS('border-top-left-radius', '0px')
    await expectNoAxeViolations(page)
  })

  test('a Gantt editor button matches the themed GhostButton', async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl)
    const edit = page.locator('[data-part="edit-button"]')
    await expectSamePaint(edit, page.getByTestId('standalone-neutral-sm'))
    await edit.click()
    await parkPointer(page)
    const editor = page.getByRole('dialog', { name: 'Edit dates: Build' })
    await expect(editor).toBeVisible()
    await expect(editor).toHaveAttribute('data-ghost-gantt-editor', '')
    await expectSamePaint(
      editor.getByRole('button', { name: 'Save' }),
      page.getByTestId('standalone-solid'),
    )
    await expectSamePaint(
      editor.getByRole('button', { name: 'Cancel' }),
      page.getByTestId('standalone-neutral'),
    )
    // The dialog recipe styles the editor surface and its backdrop.
    await expect(editor).toHaveCSS('position', 'fixed')
    await expect(editor).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(page.locator('[data-ghost-gantt-editor-overlay]')).toHaveCSS(
      'position',
      'fixed',
    )
  })
})
