import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostDialog` root manifest: every documented key
 * is pressed on a real example and asserted through real focus and ARIA state.
 */
playgroundTest.describe('GhostDialog keyboard', () => {
  playgroundTest(
    'opens from Enter and Space, keeps Tab and Shift+Tab inside, closes from Escape and Close, and restores focus @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'dialog/basic')
      const trigger = page.getByRole('button', { name: 'Open dialog' })
      const dialog = page.getByRole('dialog', { name: 'Account settings' })
      const close = dialog.getByRole('button', { name: 'Close' })

      await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')

      // Enter on the trigger opens the modal and moves focus inside it.
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveAttribute('aria-modal', 'true')
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(trigger).toHaveAttribute(
        'aria-controls',
        (await dialog.getAttribute('id')) ?? '',
      )
      await expect(close).toBeFocused()
      await expectNoAxeViolations(page)

      // Close is the only stop, so both directions wrap back onto it instead
      // of leaving the modal dialog.
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()

      // Escape dismisses and returns focus to the opener.
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()

      // Space on the trigger opens; Enter on Close closes and restores.
      await page.keyboard.press('Space')
      await expect(dialog).toBeVisible()
      await expect(close).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(dialog).toHaveCount(0)
      await expect(trigger).toBeFocused()

      // Space on Close closes and restores too.
      await page.keyboard.press('Enter')
      await expect(close).toBeFocused()
      await page.keyboard.press('Space')
      await expect(dialog).toHaveCount(0)
      await expect(trigger).toBeFocused()
    },
  )

  playgroundTest(
    'wraps Tab and Shift+Tab inside the modal and Escape closes nested dialogs one layer at a time @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'dialog/nested')
      const trigger = page.getByRole('button', { name: 'Share report' })
      const outer = page.getByRole('dialog', {
        name: 'Share Q3 revenue report',
      })
      const revoke = outer.getByRole('button', { name: 'Revoke link' })
      const done = outer.getByRole('button', { name: 'Done' })
      const inner = page.getByRole('alertdialog', {
        name: 'Revoke the share link?',
      })
      const keep = inner.getByRole('button', { name: 'Keep link' })
      const confirm = inner.getByRole('button', {
        name: 'Revoke',
        exact: true,
      })

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(outer).toBeVisible()
      await expect(revoke).toBeFocused()

      // Tab and Shift+Tab loop between the outer dialog's two stops.
      await page.keyboard.press('Tab')
      await expect(done).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(revoke).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(done).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(revoke).toBeFocused()

      // The inner alert dialog owns the trap while it is open.
      await page.keyboard.press('Enter')
      await expect(inner).toBeVisible()
      await expect(keep).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(confirm).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(keep).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(confirm).toBeFocused()

      // The shared layer stack closes only the topmost dialog per Escape.
      await page.keyboard.press('Escape')
      await expect(inner).toHaveCount(0)
      await expect(outer).toBeVisible()
      await expect(revoke).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(outer).toHaveCount(0)
      await expect(trigger).toBeFocused()
    },
  )
})
