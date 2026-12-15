import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostDrawer` root manifest: every documented key
 * is pressed on a real example and asserted through real focus and ARIA state.
 */
playgroundTest.describe('GhostDrawer keyboard', () => {
  playgroundTest(
    'opens from Enter and Space, keeps Tab and Shift+Tab inside, closes from Escape and Close, and restores focus @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'drawer/basic')
      const trigger = page.getByRole('button', { name: 'Open filters' })
      const drawer = page.getByRole('dialog', { name: 'Filters' })
      const close = drawer.getByRole('button', { name: 'Close' })

      await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(drawer).toBeVisible()
      await expect(drawer).toHaveAttribute('aria-modal', 'true')
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(close).toBeFocused()
      await expectNoAxeViolations(page)

      // Close is the only stop, so both directions wrap back onto it instead
      // of leaving the modal drawer.
      await page.keyboard.press('Tab')
      await expect(close).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(drawer).toHaveCount(0)
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()

      await page.keyboard.press('Space')
      await expect(drawer).toBeVisible()
      await expect(close).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(drawer).toHaveCount(0)
      await expect(trigger).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(close).toBeFocused()
      await page.keyboard.press('Space')
      await expect(drawer).toHaveCount(0)
      await expect(trigger).toBeFocused()
    },
  )

  playgroundTest(
    'wraps Tab and Shift+Tab and lets a nested dialog own Escape before the drawer @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'drawer/nested')
      const trigger = page.getByRole('button', { name: 'Edit filters' })
      const drawer = page.getByRole('dialog', { name: 'Table filters' })
      const reset = drawer.getByRole('button', { name: 'Reset filters' })
      const done = drawer.getByRole('button', { name: 'Done' })
      const confirm = page.getByRole('alertdialog', {
        name: 'Reset all filters?',
      })
      const cancel = confirm.getByRole('button', { name: 'Cancel' })
      const confirmReset = confirm.getByRole('button', {
        name: 'Reset',
        exact: true,
      })

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(drawer).toBeVisible()
      await expect(reset).toBeFocused()

      await page.keyboard.press('Tab')
      await expect(done).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(reset).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(done).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(reset).toBeFocused()

      await page.keyboard.press('Space')
      await expect(confirm).toBeVisible()
      await expect(cancel).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(confirmReset).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(cancel).toBeFocused()

      // One Escape per layer: the dialog first, then the drawer beneath it.
      await page.keyboard.press('Escape')
      await expect(confirm).toHaveCount(0)
      await expect(drawer).toBeVisible()
      await expect(reset).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(drawer).toHaveCount(0)
      await expect(trigger).toBeFocused()
    },
  )
})
