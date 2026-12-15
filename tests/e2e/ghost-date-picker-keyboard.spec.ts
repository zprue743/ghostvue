import { expect } from '@playwright/test'

import { playgroundTest, waitForExamplePreview } from '../support'

playgroundTest.describe('GhostDatePicker keyboard', () => {
  playgroundTest(
    'Space on the trigger opens the dialog, and Tab and Shift+Tab wrap inside it @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'date-picker/basic')
      const trigger = page.locator(
        '[data-part="trigger"][data-ghost-date-picker]',
      )
      const dialog = page.getByRole('dialog')
      const today = page.locator('[data-ghost-calendar-date="2026-11-17"]')
      const close = dialog.getByRole('button', { name: 'Close date picker' })
      const next = dialog.getByRole('button', { name: 'Next month' })

      await trigger.focus()
      await page.keyboard.press('Space')
      await expect(dialog).toBeVisible()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(today).toBeFocused()

      // The grid is one stop; Tab wraps from it to the first control and
      // Shift+Tab wraps back.
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(today).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(next).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    },
  )
})
