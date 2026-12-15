import { expect } from '@playwright/test'

import { playgroundTest, waitForExamplePreview } from '../support'

/**
 * Keyboard evidence for the `GhostButton` root manifest. Enter and Space on an
 * enabled button are also pressed in `button.spec.ts`; this file covers the
 * loading state, which stays focused but ignores keyboard activation.
 */
playgroundTest.describe('GhostButton keyboard', () => {
  playgroundTest(
    'Enter and Space activate, are ignored while loading, and focus stays on the button @cross-browser',
    async ({ page, playgroundUrl }) => {
      // The example resolves its request on a timer; a fake clock keeps the
      // loading window open while keys are pressed.
      await page.clock.install()
      await waitForExamplePreview(page, playgroundUrl, 'button/refresh-status')
      const button = page.getByRole('button', { name: 'Refresh status' })
      const status = page.getByRole('status')

      await expect(status).toHaveText('Last checked 5 minutes ago.')
      // An installed clock still runs in real time until it is paused.
      await page.clock.pauseAt(Date.now() + 60_000)

      // Enter starts the first (failing) refresh. The button turns loading
      // and keeps focus.
      await button.focus()
      await page.keyboard.press('Enter')
      await expect(button).toHaveAttribute('aria-busy', 'true')
      await expect(button).toHaveAttribute('aria-disabled', 'true')
      // Playwright reads `aria-disabled` as disabled; loading must not set the
      // native attribute, which would drop focus.
      await expect(button).not.toHaveAttribute('disabled')
      await expect(status).toHaveText('Checking 3 deployments…')
      await expect(button).toBeFocused()

      // While loading, Enter and Space do not start a second request. A
      // second request would succeed and replace the first failure with the
      // healthy message.
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      await page.clock.runFor(2_000)
      await expect(status).toHaveText(
        'Could not reach the build server. Try again.',
      )
      await expect(button).not.toHaveAttribute('aria-busy', 'true')
      await expect(button).toBeFocused()

      // Space retries from the same focus position.
      await page.keyboard.press('Space')
      await expect(status).toHaveText('Checking 3 deployments…')
      await page.clock.runFor(2_000)
      await expect(status).toHaveText('All 3 deployments are healthy.')
      await expect(button).toBeFocused()
    },
  )

  playgroundTest(
    'Tab skips a disabled button but stops on loading buttons @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'button/loading')
      const save = page.getByRole('button', { name: 'Save changes' })
      const exportReport = page.getByRole('button', { name: 'Export report' })
      const unavailable = page.getByRole('button', {
        name: 'Unavailable action',
      })

      await expect(unavailable).toBeDisabled()
      await save.focus()
      await page.keyboard.press('Tab')
      await expect(exportReport).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(unavailable).not.toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(exportReport).toBeFocused()
    },
  )
})
