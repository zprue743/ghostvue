import { expect } from '@playwright/test'

import { playgroundTest, waitForExamplePreview } from '../support'

/**
 * Keyboard evidence for `GhostToast`, the only toast part with a key of its
 * own: `Escape` with focus inside a toast dismisses that toast alone, stops
 * the shared overlay `Escape` from reaching a dialog behind the stack, and
 * returns focus to where it was before it entered the region.
 */
playgroundTest.describe('GhostToast keyboard', () => {
  playgroundTest(
    'reaches the toast with Tab and Escape dismisses it and restores focus @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toast/basic')
      const save = page.getByRole('button', { name: 'Save draft' })
      const region = page.getByRole('region', { name: 'Notifications' })
      const toast = region.locator('[data-ghost-toast]')

      // Creating a toast never moves focus.
      await save.focus()
      await page.keyboard.press('Enter')
      await expect(toast).toHaveCount(1)
      await expect(toast).toContainText('Draft saved')
      await expect(save).toBeFocused()

      await page.keyboard.press('Tab')
      const dismiss = region.getByRole('button', { name: 'Dismiss' })
      await expect(dismiss).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(toast).toHaveCount(0)
      await expect(save).toBeFocused()
    },
  )

  playgroundTest(
    'Escape in a toast above a modal dialog closes only the toast, and the next Escape closes the dialog @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toast/persist-error')
      const opener = page.getByRole('button', { name: 'Edit release notes' })
      const dialog = page.getByRole('dialog', { name: 'Release notes' })
      const publish = dialog.getByRole('button', { name: 'Publish' })
      const region = page.getByRole('region', { name: 'Notifications' })
      const toast = region.locator('[data-ghost-toast]')

      await opener.focus()
      await page.keyboard.press('Enter')
      await expect(dialog).toBeVisible()
      await publish.focus()
      await page.keyboard.press('Enter')
      await expect(toast).toContainText('Publish failed')
      await expect(publish).toBeFocused()

      // The modal trap keeps Tab inside the dialog, so focus enters the
      // live stack programmatically here (as a pointer press would).
      const retry = region.getByRole('button', { name: 'Retry' })
      await retry.focus()
      await expect(retry).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(toast).toHaveCount(0)
      await expect(dialog).toBeVisible()
      await expect(publish).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(opener).toBeFocused()
    },
  )
})
