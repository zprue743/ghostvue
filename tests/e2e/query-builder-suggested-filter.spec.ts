import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * examples/query-builder/suggested-filter: a filter from a sentence, from a
 * stand-in that takes 40 ms for each character
 * (docs/components/query-builder-spec.md, "Two examples").
 */

const EXAMPLE_ID = 'query-builder/suggested-filter'

function parts(page: Page) {
  const root = page.getByRole('group', { name: 'Orders', exact: true })
  return {
    root,
    rules: root.locator('[data-part="rule"]'),
    orders: page.locator('.qb-suggest__list > li'),
    input: page.getByRole('textbox', { name: 'Describe the orders you need' }),
    preview: page.getByRole('group', { name: 'Suggested filter' }),
    message: page
      .locator('.qb-suggest__note[role="status"]')
      .filter({ visible: true })
      .first(),
    use: page.getByRole('button', { name: 'Use this filter' }),
  }
}

/** Nothing about the user's own filter has changed. */
async function expectUnchanged(page: Page): Promise<void> {
  const { root, rules, orders } = parts(page)
  await expect(rules).toHaveCount(1)
  await expect(rules.getByRole('combobox', { name: 'Value' })).toHaveText(
    'Returned',
  )
  await expect(root.getByText('Unapplied changes')).toBeHidden()
  await expect(orders).toHaveText([/#1041/, /#1042/, /#1043/])
}

test.describe('Suggested filter example @component:GhostQueryBuilder', () => {
  test('previews a suggestion and uses it only when asked', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const { rules, orders, input, preview, message, use } = parts(page)
    await input.fill('Paid orders over 200')
    await page.keyboard.press('Enter')
    await expect(message).toContainText('A filter is ready.')
    await expect(preview).toContainText(/Status\s*is\s*Paid/)
    await expect(preview).toContainText(/Total \(\$\)\s*is greater than\s*200/)
    await expect(preview.getByRole('button')).toHaveCount(0)
    await expect(input).toBeFocused()
    await expectUnchanged(page)

    await page.getByRole('button', { name: 'Dismiss' }).press('Enter')
    await expect(preview).toHaveCount(0)
    await expect(input).toBeFocused()
    await expectUnchanged(page)

    await page.keyboard.press('Enter')
    await expect(use).toBeVisible()
    await use.press('Enter')
    await expect(preview).toHaveCount(0)
    await expect(input).toBeFocused()
    await expect(rules).toHaveCount(2)
    await expect(orders).toHaveText([/#1041/])
  })

  test('a late answer to an older sentence is ignored', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const { input, preview, message } = parts(page)
    // The longer sentence is asked first and answers last.
    const older = 'Please show me all of the gifts that were returned'
    await input.fill(older)
    await page.keyboard.press('Enter')
    await input.fill('paid')
    await page.keyboard.press('Enter')
    await page.clock.runFor(4 * 40 + 20)
    await expect(preview).toContainText(/Status\s*is\s*Paid/)
    await page.clock.runFor(older.length * 40)
    await expect(preview).toContainText(/Status\s*is\s*Paid/)
    await expect(preview).not.toContainText('Returned')
    await expect(message).toContainText('A filter is ready.')
    await expectUnchanged(page)
  })

  test('an unknown field is explained, and no answer changes nothing', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
    const { input, preview, message } = parts(page)
    const sample = page.getByRole('button', {
      name: 'Orders from unhappy customers',
    })
    await sample.press('Enter')
    await expect(message).toHaveText(
      'Orders have no field called “mood”. Your filter did not change.',
    )
    await expect(sample).toBeFocused()
    await expect(preview).toHaveCount(0)
    await expectUnchanged(page)

    await input.fill('blue')
    await page.keyboard.press('Enter')
    await expect(message).toHaveText(
      'No filter fits this sentence. Your filter did not change.',
    )
    await expectUnchanged(page)
  })

  test('axe: with a suggestion and with an explanation, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID, mode)
      const { preview, message } = parts(page)
      await page.getByRole('button', { name: 'Paid orders over 200' }).click()
      await expect(preview).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('button', { name: /unhappy/ }).click()
      await expect(message).toContainText('“mood”')
      await expectNoAxeViolations(page)
    }
  })
})
