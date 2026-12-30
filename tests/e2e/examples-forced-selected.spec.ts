import { expect, type Locator } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { playgroundTest as test } from '../support/playground'

/*
 * Muted text is plain text in contrast themes. On the highlight of a selected
 * option or row it has to take the text color that belongs to the highlight.
 */
async function expectColorOfParent(muted: Locator): Promise<void> {
  const color = await muted
    .locator('..')
    .evaluate((node) => getComputedStyle(node).color)
  await expect(muted).toHaveCSS('color', color)
}

test.describe('muted text of a selected item in forced colors', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
  })

  for (const { id, meta } of [
    { id: 'listbox/mail-list', meta: '.mail-list-example__meta' },
    {
      id: 'listbox/mail-list-multiple',
      meta: '.mail-multiple-example__date',
    },
    { id: 'tree/roadmap-milestones', meta: '.roadmap-tree__meta' },
  ] as const) {
    test(id, async ({ page, playgroundUrl }) => {
      const stage = await waitForExamplePreview(page, playgroundUrl, id)
      const item = stage
        .locator('[role="option"], [role="treeitem"]')
        .filter({ has: page.locator(meta) })
        .first()
      if ((await item.getAttribute('aria-selected')) !== 'true') {
        await item.locator(meta).first().click()
      }
      await expect(item).toHaveAttribute('aria-selected', 'true')
      await expectColorOfParent(item.locator(meta).first())
    })
  }

  for (const { id, meta } of [
    { id: 'combobox/assignee-search', meta: '.assignee-option__meta' },
    { id: 'select/billing-preferences', meta: '.billing__option-meta' },
    { id: 'query-builder/themed-custom-editor', meta: '.qb-people__team' },
  ] as const) {
    test(id, async ({ page, playgroundUrl }) => {
      const stage = await waitForExamplePreview(page, playgroundUrl, id)
      const fields = stage.getByRole('combobox')
      const input = stage.locator('input[role="combobox"]')
      const field = ((await input.count()) > 0 ? input : fields).first()
      const option = page
        .getByRole('option')
        .filter({ has: page.locator(meta) })
        .first()
      await field.click()
      await option.click()
      await field.click()
      await expect(option).toHaveAttribute('aria-selected', 'true')
      await expectColorOfParent(option.locator(meta))
    })
  }

  test('data-table/phone-list', async ({ page, playgroundUrl }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    const stage = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/phone-list',
    )
    await stage
      .getByRole('checkbox', { name: /^Select invoice/ })
      .first()
      .check()
    const cell = stage.locator('tbody tr').first().getByRole('cell').nth(1)
    await expectColorOfParent(cell.locator('.phone-list__label'))
  })
})
