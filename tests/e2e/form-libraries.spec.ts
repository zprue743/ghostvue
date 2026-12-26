import { expect } from '@playwright/test'

import { expectNoAxeViolations, playgroundTest } from '../support'

/**
 * The two form library examples do the same task with different owners of the
 * values and rules, so one scenario covers both. An update of either library
 * can change when it checks a field or clears an error.
 */
const libraries = [
  {
    id: 'vee-validate',
    emailError: 'Enter an address like name@example.com.',
    limitError: 'Enter an amount up to $500.',
    limitAtStart: '$50.00',
    hasRole: true,
  },
  {
    id: 'formkit',
    emailError: 'Email is required.',
    limitError: 'Monthly spending limit must be no more than 500.',
    limitAtStart: '50',
    hasRole: false,
  },
]

for (const library of libraries) {
  playgroundTest(
    `form/${library.id}: rejected, corrected, reset and saved with the keyboard`,
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/examples.html?id=form/${library.id}`)
      const email = page.getByRole('textbox', { name: 'Email' })
      const limit = page.getByRole('spinbutton', {
        name: 'Monthly spending limit',
      })
      const role = page.getByRole('combobox', { name: 'Role' })
      const status = page.getByRole('status')
      const serverError = /This person is already a member\.$/

      // Nothing is wrong before the first submit, also after leaving a field.
      await email.focus()
      await page.keyboard.press('Tab')
      await expect(email).not.toHaveAttribute('aria-invalid', 'true')

      // A failed submit shows the message, links it and moves the focus.
      await limit.press('Enter')
      await expect(email).toBeFocused()
      await expect(email).toHaveAttribute('aria-invalid', 'true')
      await expect(email).toHaveAccessibleDescription(
        `Try taken@example.com for an answer from the server. ${library.emailError}`,
      )
      if (library.hasRole) {
        await expect(role).toHaveAccessibleDescription('Choose a role.')
      }
      await expectNoAxeViolations(page)

      await email.fill('taken@example.com')
      await expect(email).not.toHaveAttribute('aria-invalid', 'true')
      if (library.hasRole) {
        await role.press('Enter')
        await page.getByRole('option', { name: 'Viewer' }).press('Enter')
        await expect(role).not.toHaveAttribute('aria-invalid', 'true')
      }

      // An answer about an address that was changed meanwhile is ignored.
      const invite = page.getByRole('button', { name: /Invite/ })
      await page.clock.install()
      await page.clock.pauseAt(Date.now() + 60_000)
      await email.press('Enter')
      await expect(invite).toHaveAttribute('aria-busy', 'true')
      // VeeValidate reads the values a few milliseconds after the submit.
      await page.clock.runFor(20)
      await email.fill('grace@example.com')
      await page.clock.runFor(1000)
      await expect(invite).not.toHaveAttribute('aria-busy', 'true')
      await expect(email).not.toHaveAttribute('aria-invalid', 'true')
      await page.clock.resume()
      await email.fill('taken@example.com')

      // The save keeps the focus, and its answer lands on the field.
      await email.press('Enter')
      await expect(invite).toHaveAttribute('aria-busy', 'true')
      await expect(email).toBeFocused()
      await expect(email).toHaveAccessibleDescription(serverError)
      await expect(status).toHaveText('')

      // It stays while another field changes, and goes with the rejected value.
      await limit.fill('900')
      await limit.press('Tab')
      await expect(limit).toHaveAccessibleDescription(library.limitError)
      await expect(email).toHaveAccessibleDescription(serverError)
      await email.fill('grace@example.com')
      await expect(email).not.toHaveAttribute('aria-invalid', 'true')

      await page.getByRole('button', { name: 'Reset' }).press('Enter')
      await expect(email).toHaveValue('')
      await expect(limit).toHaveValue(library.limitAtStart)
      await expect(page.locator('form [aria-invalid="true"]')).toHaveCount(0)

      await email.fill('grace@example.com')
      if (library.hasRole) {
        await role.press('Enter')
        await page.getByRole('option', { name: 'Editor' }).press('Enter')
      }
      await expect(email).not.toHaveAttribute('aria-invalid', 'true')
      await email.press('Enter')
      await expect(status).toHaveText(/^Invited grace@example\.com/)
      await expect(page.locator('form [aria-invalid="true"]')).toHaveCount(0)
    },
  )
}
