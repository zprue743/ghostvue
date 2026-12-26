import { expect } from '@playwright/test'

import { expectNoAxeViolations, playgroundTest } from '../support'

/**
 * Uses `/form-steps.html`, a test-only playground fixture whose Next button
 * calls `validateFields(['plan', 'name'], { focusInvalid: true })` on a form
 * with an async schema (about 300 ms a pass).
 */
playgroundTest.describe('GhostForm validateFields', () => {
  playgroundTest(
    'focuses the first invalid control of the step, not an older error elsewhere @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/form-steps.html`)
      const email = page.getByTestId('email')
      const plan = page.getByTestId('plan')
      const starter = page.getByTestId('starter')
      const name = page.getByTestId('name')
      const next = page.getByTestId('next')
      const answer = page.getByTestId('answer')

      // A server error earlier in the page that the step does not cover.
      await page.getByTestId('reject').focus()
      await page.keyboard.press('Enter')
      await expect(email).toHaveAttribute('aria-invalid', 'true')

      await next.focus()
      await page.keyboard.press('Enter')
      await expect(answer).toHaveText('invalid')
      // The plan is a radio group: its first radio takes the focus.
      await expect(starter).toBeFocused()
      await expect(plan).toHaveAttribute('aria-invalid', 'true')
      await expect(plan).toHaveAccessibleName('Plan')
      await expect(name).toHaveAttribute('aria-invalid', 'true')
      await expect(name).toHaveAccessibleDescription('Enter a name.')
      await expect(email).toHaveAttribute('aria-invalid', 'true')
      await expect(email).toHaveAccessibleDescription('Email is taken.')
      await expectNoAxeViolations(page)

      // Choose a plan from the keyboard, then check the step again.
      await page.keyboard.press('Space')
      await expect(starter).toBeChecked()
      await expect(plan).not.toHaveAttribute('aria-invalid', 'true')
      await next.focus()
      await page.keyboard.press('Enter')
      await expect(answer).toHaveText('invalid')
      await expect(name).toBeFocused()

      await page.keyboard.type('Ada')
      await expect(name).not.toHaveAttribute('aria-invalid', 'true')
      await next.focus()
      await page.keyboard.press('Enter')
      await expect(answer).toHaveText('valid')
      await expect(page.getByTestId('moves')).toHaveText('Moves: 1')
      await expect(next).toBeFocused()
      await expectNoAxeViolations(page)
    },
  )

  playgroundTest(
    'an edit during the check gives the answer for the edited value',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/form-steps.html`)
      const name = page.getByTestId('name')
      await page.getByTestId('pro').check()
      await name.fill('Ada')

      await page.getByTestId('next').click()
      // Cleared while the valid pass for "Ada" still runs.
      await name.fill('')
      await expect(page.getByTestId('answer')).toHaveText('invalid')
      await expect(name).toBeFocused()
      await expect(name).toHaveAttribute('aria-invalid', 'true')
      await expect(page.getByTestId('moves')).toHaveText('Moves: 0')
    },
  )

  playgroundTest(
    'a second press while a check runs moves one step',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/form-steps.html`)
      await page.getByTestId('pro').check()
      await page.getByTestId('name').fill('Ada')

      const next = page.getByTestId('next')
      await next.focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Enter')
      await expect(page.getByTestId('answer')).toHaveText('valid')
      await expect(page.getByTestId('passes')).toHaveText('Passes: 2')
      await expect(page.getByTestId('moves')).toHaveText('Moves: 1')
    },
  )

  playgroundTest(
    'a reset during the check supersedes it and leaves no error behind',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/form-steps.html`)
      const next = page.getByTestId('next')
      await next.click()
      await page.getByTestId('reset').click()

      await expect(page.getByTestId('answer')).toHaveText('superseded')
      await expect(page.getByTestId('reset')).toBeFocused()
      await expect(page.getByTestId('name')).not.toHaveAttribute(
        'aria-invalid',
        'true',
      )
      await expect(page.getByTestId('plan')).not.toHaveAttribute(
        'aria-invalid',
        'true',
      )
    },
  )
})
