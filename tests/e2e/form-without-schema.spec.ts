import { expect, type Page } from '@playwright/test'

import { expectNoAxeViolations, playgroundTest } from '../support'

/** Uses `/form-without-schema.html`, a test-only playground fixture. */
playgroundTest.describe('GhostForm without a schema', () => {
  async function finishSave(page: Page): Promise<void> {
    await page.evaluate(() => {
      ;(window as unknown as { finishSave: () => void }).finishSave()
    })
  }

  playgroundTest(
    'the browser blocks, the server rejects, and a save runs once @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/form-without-schema.html`)
      const email = page.getByRole('textbox', { name: 'Email' })
      const submit = page.getByRole('button', { name: /^Invit/ })
      const status = page.getByRole('status')

      // The browser's own rules: empty, then not an address.
      await submit.click()
      await expect(email).toBeFocused()
      await email.fill('grace')
      await page.keyboard.press('Enter')
      await expect(email).toBeFocused()
      expect(
        await email.evaluate(
          (input) => (input as HTMLInputElement).validity.typeMismatch,
        ),
      ).toBe(true)
      await expect(status).toHaveText('Attempts: 0. Invited:')
      await expect(email).not.toHaveAttribute('aria-invalid', 'true')

      // The server's answer is an error on the field. A second press during the
      // save does nothing.
      await email.fill('taken@example.com')
      await page.keyboard.press('Enter')
      await expect(submit).toHaveText('Inviting')
      await page.keyboard.press('Enter')
      await finishSave(page)
      await expect(status).toHaveText('Attempts: 1. Invited:')
      await expect(email).toHaveAttribute('aria-invalid', 'true')
      await expect(email).toHaveAccessibleDescription(
        'This person is already a member.',
      )
      await expectNoAxeViolations(page)

      await email.fill('grace@example.com')
      await expect(email).not.toHaveAttribute('aria-invalid', 'true')
      await page.keyboard.press('Enter')
      await finishSave(page)
      await expect(status).toHaveText('Attempts: 2. Invited: grace@example.com')
    },
  )

  playgroundTest(
    'a reset clears the values and the server error',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/form-without-schema.html`)
      const email = page.getByRole('textbox', { name: 'Email' })
      await email.fill('taken@example.com')
      await page.keyboard.press('Enter')
      await finishSave(page)
      await expect(email).toHaveAttribute('aria-invalid', 'true')

      await page.getByRole('button', { name: 'Reset' }).click()
      await expect(email).toHaveValue('')
      await expect(email).not.toHaveAttribute('aria-invalid', 'true')
    },
  )
})
