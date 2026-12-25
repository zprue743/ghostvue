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
      const retryInDialog = dialog.getByRole('button', { name: 'Retry' })
      await expect(retryInDialog).toBeFocused()

      // The modal trap keeps Tab inside the dialog, so focus enters the
      // live stack programmatically here (as a pointer press would).
      const retry = region.getByRole('button', { name: 'Retry' })
      await retry.focus()
      await expect(retry).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(toast).toHaveCount(0)
      await expect(dialog).toBeVisible()
      await expect(retryInDialog).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(opener).toBeFocused()
    },
  )

  playgroundTest(
    'a failed publish is retried from inside the modal dialog with Tab and Enter alone @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toast/persist-error')
      const opener = page.getByRole('button', { name: 'Edit release notes' })
      const dialog = page.getByRole('dialog', { name: 'Release notes' })
      const notes = dialog.getByRole('textbox', { name: 'Notes' })
      const publish = dialog.getByRole('button', { name: 'Publish' })
      const retry = dialog.getByRole('button', { name: 'Retry' })
      const close = dialog.getByRole('button', { name: 'Close' })
      const region = page.getByRole('region', { name: 'Notifications' })
      const polite = page.locator('[data-part="announcer-polite"]')
      const assertive = page.locator('[data-part="announcer-assertive"]')

      // Only the opener is focused from the test; keys do the rest.
      await opener.focus()
      await page.keyboard.press('Enter')
      await expect(notes).toBeFocused()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('Faster exports.')
      await page.keyboard.press('Tab')
      await expect(publish).toBeFocused()
      await page.keyboard.press('Enter')

      // The toast announces the failure, and nothing in the dialog repeats it.
      await expect(assertive).toHaveText(
        'Publish failed The server did not respond. Nothing was published.',
      )
      await expect(polite).toHaveText('')
      await expect(
        dialog.locator('[role="alert"], [role="status"], [aria-live]'),
      ).toHaveCount(0)
      await expect(dialog).toContainText('Your notes are still here.')

      // Tab and Shift+Tab stay in the dialog and both reach Retry.
      await expect(retry).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(notes).toBeFocused()
      await expect(notes).toHaveValue('Faster exports.')
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(retry).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(region.locator('[data-ghost-toast]')).toHaveCount(1)
      await expect(region).toContainText('Published')
      await expect(polite).toHaveText('Published Release notes are live.')
      await expect(notes).toHaveValue('Faster exports.')
      await expect(publish).toBeFocused()

      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(dialog).toHaveCount(0)
      await expect(opener).toBeFocused()
    },
  )
})
