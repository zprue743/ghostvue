import { expect, test } from '@playwright/test'

import {
  expectNoAxeViolations,
  waitForAnimationsToSettle,
  waitForExamplePreview,
  gotoPlaygroundSection,
} from '../support'
import { startStaticServer } from './static-server'

test.describe('GhostForm', () => {
  test(
    'validates on keyboard Enter, moves focus to first invalid field, isolates popup Enter, repairs, and passes axe',
    { tag: '@cross-browser' },
    async ({ page }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await gotoPlaygroundSection(page, playground.url, 'Form')

        const section = page.getByTestId('form-reference')
        await expect(section).toBeVisible()

        // 1. Playground reference: invalid implicit submit via Enter on seatLimit input
        // focuses first invalid control in DOM order (GhostRadioGroup's first radio).
        const nameInput = page.getByTestId('form-name-input')
        const seatsInput = page.getByTestId('form-seats-input')
        const starterRadio = page.getByTestId('form-plan-starter')

        await seatsInput.focus()
        await seatsInput.fill('0')
        await page.keyboard.press('Enter')

        await expect(starterRadio).toBeFocused()
        const planGroup = page.getByTestId('form-plan-group')
        await expect(planGroup).toHaveAttribute('aria-invalid', 'true')
        await expect(planGroup).toHaveRole('group')
        await expect(planGroup).toHaveAccessibleName('Billing plan')
        await expect(nameInput).toHaveAttribute('aria-invalid', 'true')
        await expect(seatsInput).toHaveAttribute('aria-invalid', 'true')

        const nameDescribedBy = await nameInput.getAttribute('aria-describedby')
        expect(nameDescribedBy?.split(/\s+/).length).toBe(2)

        // Check starter radio and trigger form-level cross-field error (> 100 seats on starter).
        await starterRadio.check()
        await nameInput.fill('Ada Workspace')
        await seatsInput.fill('150')
        await page.getByTestId('form-submit-btn').click()

        const alert = page.getByTestId('form-reference-alert')
        await expect(alert).toBeVisible()
        await expect(alert).toContainText(
          'Starter workspaces support up to 100 seats',
        )

        await expectNoAxeViolations(page, {
          include: '[data-testid="form-reference"]',
        })

        // 2. Composite popup Enter isolation: GhostSelect inside GhostForm selects an option
        // on Enter without submitting the form.
        const regionTrigger = page.getByTestId('form-region-trigger')
        await regionTrigger.focus()
        await page.keyboard.press('Enter')
        const listbox = page.getByRole('listbox')
        await expect(listbox).toBeVisible()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
        await expect(listbox).toBeHidden()
        await expect(regionTrigger).toContainText('EU West')
        await expect(page.getByTestId('form-reference-output')).toHaveText('')

        // 3. Keyboard repair & valid submit via Tab/Enter.
        await page.getByTestId('form-plan-pro').check()
        await seatsInput.fill('25')
        await expect(seatsInput).not.toHaveAttribute('aria-invalid', 'true')

        const submitBtn = page.getByTestId('form-submit-btn')
        await submitBtn.focus()
        await page.keyboard.press('Enter')

        await expect(page.getByTestId('form-reference-output')).toContainText(
          '"seatLimit":25',
        )
        await expect(page.getByTestId('form-reference-output')).toContainText(
          '"region":"eu-west"',
        )
        await expect(alert).toBeHidden()
      } finally {
        await playground.close()
      }
    },
  )

  test('profile-schema example validates on Enter, focuses invalid field, and passes axe in light and dark modes', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const preview = await waitForExamplePreview(
        page,
        playground.url,
        'form/profile-schema',
        { mode: 'light' },
      )

      await expectNoAxeViolations(page, {
        exampleId: 'form/profile-schema',
        mode: 'light',
      })

      const emailInput = preview.getByLabel('Support email')
      const seatsInput = preview.getByLabel('Seat limit')
      const urlBefore = page.url()

      await emailInput.fill('not-an-email')
      await seatsInput.focus()
      await page.keyboard.press('Enter')

      // Implicit Enter submission never reloads the page and moves focus to first invalid field.
      expect(page.url()).toBe(urlBefore)
      await expect(emailInput).toBeFocused()
      await expect(emailInput).toHaveAttribute('aria-invalid', 'true')
      await expect(preview.getByRole('alert')).toContainText(
        'Enter an address like team@company.com.',
      )

      const describedBy = await emailInput.getAttribute('aria-describedby')
      expect(describedBy?.split(/\s+/).length).toBe(2)

      await expectNoAxeViolations(page, {
        exampleId: 'form/profile-schema',
        mode: 'light',
      })

      await page.evaluate(() => {
        document.documentElement.setAttribute('data-ghost-mode', 'dark')
      })
      // Inputs fade between modes; scan the colors they settle on.
      await waitForAnimationsToSettle(page, 'body')
      await expectNoAxeViolations(page, {
        exampleId: 'form/profile-schema',
        mode: 'dark',
      })

      // Repair email and submit via Tab + Enter on the Save button.
      await emailInput.fill('  TEAM@EXAMPLE.COM  ')
      await expect(emailInput).not.toHaveAttribute('aria-invalid', 'true')

      const saveButton = preview.getByRole('button', { name: 'Save profile' })
      await saveButton.focus()
      await page.keyboard.press('Enter')

      await expect(preview.getByRole('status')).toContainText(
        'Saved 25 seats for Ada Lovelace',
      )
    } finally {
      await playground.close()
    }
  })

  test('async-validation example keeps a late rejection off the value typed after submitting', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      // Holds the example's timed check and save until the test releases them.
      await page.clock.install()
      const preview = await waitForExamplePreview(
        page,
        playground.url,
        'form/async-validation',
      )
      const handle = preview.getByLabel('Workspace handle')
      const claim = preview.getByRole('button', { name: 'Claim handle' })
      const form = preview.locator('form')

      // Unchanged since submitting: the field shows the server error.
      await handle.fill('taken-org')
      await page.keyboard.press('Enter')
      await page.clock.runFor(60)
      await expect(form).toHaveAttribute('data-state', 'submitting')
      await page.clock.runFor(80)
      await expect(handle).toHaveAttribute('aria-invalid', 'true')
      await expect(handle).toBeFocused()
      await expect(preview.getByRole('alert')).toHaveText(
        'This workspace handle was just claimed.',
      )

      // Edited while the save is pending: the rejection is for the old value.
      await page.keyboard.press('Enter')
      await page.clock.runFor(60)
      await expect(form).toHaveAttribute('data-state', 'submitting')
      await handle.fill('fresh-org')
      await page.clock.runFor(80)
      await expect(form).not.toHaveAttribute('data-state')
      await expect(handle).toHaveValue('fresh-org')
      await expect(handle).toBeFocused()
      await expect(handle).not.toHaveAttribute('aria-invalid', 'true')
      await expect(preview.getByRole('alert')).toHaveCount(0)
      await page.clock.resume()
      await expectNoAxeViolations(page, { exampleId: 'form/async-validation' })

      await claim.click()
      await expect(preview.getByRole('status')).toHaveText(
        'Claimed https://ghostvue.dev/fresh-org',
      )
    } finally {
      await playground.close()
    }
  })
})
