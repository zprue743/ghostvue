import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder, gotoPlaygroundSection } from '../support'

const KEYBOARD_TEST_TITLE =
  'supports Tab/Shift+Tab order, Space toggling, Enter no-op, and focus after removal @cross-browser'

test.describe('GhostCheckboxGroup', () => {
  test(KEYBOARD_TEST_TITLE, async ({ page }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await gotoPlaygroundSection(page, playground.url, 'CheckboxGroup')

      const selectAll = page.getByTestId('cg-select-all')
      const mentions = page.getByTestId('cg-opt-mentions')
      const assignments = page.getByTestId('cg-opt-assignments')
      const digest = page.getByTestId('cg-opt-digest')
      const security = page.getByTestId('cg-opt-security')
      const submit = page.getByTestId('cg-submit')

      await expect(security).toBeDisabled()
      await expect(selectAll).toHaveJSProperty('indeterminate', true)

      await selectAll.focus()
      await expect(selectAll).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(mentions).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(assignments).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(digest).toBeFocused()
      // Security is disabled and skipped by Tab.
      await page.keyboard.press('Tab')
      await expect(submit).toBeFocused()

      await page.keyboard.press('Shift+Tab')
      await expect(digest).toBeFocused()

      // Space toggles the focused member; Enter does not toggle.
      await page.keyboard.press('Space')
      await expect(digest).toBeChecked()
      await expect(page.getByTestId('cg-model-readout')).toContainText(
        '"digest"',
      )

      await page.keyboard.press('Enter')
      await expect(digest).toBeChecked()

      // CG5: Removing focused middle member moves focus to next enabled member.
      await assignments.focus()
      await expect(assignments).toBeFocused()
      await page.evaluate(() => {
        document
          .querySelector<HTMLButtonElement>(
            '[data-testid="cg-remove-assignments"]',
          )
          ?.click()
      })
      await expect(digest).toBeFocused()

      // Removing focused last enabled member moves focus to previous enabled member.
      await page.evaluate(() => {
        document
          .querySelector<HTMLButtonElement>('[data-testid="cg-remove-digest"]')
          ?.click()
      })
      await expect(mentions).toBeFocused()

      // Restore options for subsequent checks.
      await page.getByTestId('cg-reset-options').click()
      await expect(assignments).toBeVisible()
    } finally {
      await playground.close()
    }
  })

  test('submits FormData.getAll in DOM order across insert, reorder, and locked exclusion', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await gotoPlaygroundSection(page, playground.url, 'CheckboxGroup')

      const digest = page.getByTestId('cg-opt-digest')
      const submit = page.getByTestId('cg-submit')
      const submitReadout = page.getByTestId('cg-submit-readout')

      await digest.click()
      await submit.click()
      // Locked `security` is in model but excluded from FormData.
      await expect(submitReadout).toHaveText('Submitted: ["mentions","digest"]')

      // Insert before digest while unselected; reorder options -> FormData reflects DOM order.
      await page.getByTestId('cg-insert-product').click()
      await page.getByTestId('cg-reorder').click()
      await submit.click()
      await expect(submitReadout).toHaveText('Submitted: ["digest","mentions"]')

      // Unnamed group submission: unnamed checked option omitted; named checked option submitted.
      await page.getByTestId('cg-unnamed-digest').click()
      await page.getByTestId('cg-unnamed-submit').click()
      await expect(page.getByTestId('cg-unnamed-readout')).toHaveText(
        '["digest-opt-in=digest","opted-in=opted"]',
      )
    } finally {
      await playground.close()
    }
  })

  test('select-all reset regression emits baseline once and never []', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await gotoPlaygroundSection(page, playground.url, 'CheckboxGroup')

      const parent = page.getByTestId('cg-sa-reset-parent')
      await expect(parent).toHaveJSProperty('indeterminate', true)

      await parent.click()
      await expect(parent).toBeChecked()
      await expect(parent).toHaveJSProperty('indeterminate', false)
      await expect(page.getByTestId('cg-sa-digest')).toBeChecked()

      await page.getByTestId('cg-sa-reset-btn').click()
      await expect(page.getByTestId('cg-sa-digest')).not.toBeChecked()
      await expect(parent).toHaveJSProperty('indeterminate', true)
      await expect(parent).not.toBeChecked()

      // Only the baseline array is emitted on reset (last entry in emit log).
      const emitsText = await page.getByTestId('cg-sa-emits').textContent()
      const emits = JSON.parse(emitsText ?? '[]') as string[][]
      expect(emits.at(-1)).toEqual(['mentions', 'assignments'])
      expect(emits).not.toContainEqual([])

      await page.getByTestId('cg-sa-submit-btn').click()
      await expect(page.getByTestId('cg-sa-submitted')).toHaveText(
        '["mentions","assignments"]',
      )
    } finally {
      await playground.close()
    }
  })

  test('enforces ancestor form ownership and ignores external form attributes', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await gotoPlaygroundSection(page, playground.url, 'CheckboxGroup')

      // Two-form fixture: digest inside Form A had form="cg-form-b", which is stripped.
      const digestInput = page.getByTestId('cg-form-a-digest')
      await expect(digestInput).not.toHaveAttribute('form', /.*/)
      const ownerFormId = await digestInput.evaluate(
        (el) => (el as HTMLInputElement).form?.id ?? null,
      )
      expect(ownerFormId).toBe('cg-form-a')

      await digestInput.click()
      await page.getByTestId('cg-form-a-submit').click()
      await page.getByTestId('cg-form-b-submit').click()
      await expect(page.getByTestId('cg-form-a-result')).toHaveText(
        '["mentions","digest"]',
      )
      await expect(page.getByTestId('cg-form-b-result')).toHaveText('[]')

      // Resetting Form B leaves Form A untouched.
      await page.getByTestId('cg-form-b-reset').click()
      await expect(page.getByTestId('cg-form-a-model')).toHaveText(
        '["mentions","digest"]',
      )
      await expect(digestInput).toBeChecked()

      // Resetting Form A restores baseline ['mentions'].
      await page.getByTestId('cg-form-a-reset').click()
      await expect(page.getByTestId('cg-form-a-model')).toHaveText(
        '["mentions"]',
      )
      await expect(digestInput).not.toBeChecked()
      await page.getByTestId('cg-form-a-submit').click()
      await expect(page.getByTestId('cg-form-a-result')).toHaveText(
        '["mentions"]',
      )

      // External form attribute on root outside any form is omitted and never submits/resets.
      const extGroup = page.getByTestId('cg-external-group')
      await expect(extGroup).not.toHaveAttribute('form', /.*/)
      await page.getByTestId('cg-external-digest').click()
      await expect(page.getByTestId('cg-external-model')).toHaveText(
        '["mentions","digest"]',
      )
      await page.getByTestId('cg-external-submit').click()
      await expect(page.getByTestId('cg-external-result')).toHaveText('[]')
      await page.getByTestId('cg-external-reset').click()
      await expect(page.getByTestId('cg-external-model')).toHaveText(
        '["mentions","digest"]',
      )

      // Sequential user clicks accumulate on a controlled group.
      await page.getByTestId('cg-seq-a').click()
      await page.getByTestId('cg-seq-b').click()
      await expect(page.getByTestId('cg-seq-readout')).toHaveText('["a","b"]')
      await page.getByTestId('cg-seq-submit').click()
      await expect(page.getByTestId('cg-seq-submitted')).toHaveText('["a","b"]')
    } finally {
      await playground.close()
    }
  })

  test('passes axe on playground states and all checkbox-group examples', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await gotoPlaygroundSection(page, playground.url, 'CheckboxGroup')
      const playgroundResults = await new AxeBuilder({ page })
        .include('[data-testid="checkbox-group-section"]')
        .analyze()
      expect(playgroundResults.violations).toEqual([])

      for (const id of [
        'checkbox-group/notification-preferences',
        'checkbox-group/basic',
        'checkbox-group/form',
        'checkbox-group/field',
        'checkbox-group/headless',
      ]) {
        await page.goto(`${playground.url}/examples.html?id=${id}`)
        const results = await new AxeBuilder({ page }).analyze()
        expect(results.violations).toEqual([])
      }
    } finally {
      await playground.close()
    }
  })
})
