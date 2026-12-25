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

  playgroundTest(
    'the headless loading example draws a ring, keeps its label and width, and respects reduced motion and forced colors',
    async ({ page, playgroundUrl }) => {
      await page.clock.install()
      await waitForExamplePreview(
        page,
        playgroundUrl,
        'button/headless-loading',
      )
      await page.clock.pauseAt(Date.now() + 60_000)
      const save = page.getByRole('button', { name: 'Save changes' })
      const ring = () =>
        save.evaluate((element) => {
          const style = getComputedStyle(element, '::before')
          return {
            content: style.content,
            animation: style.animationName,
            gap: style.borderBlockStartColor,
            line: style.borderBlockEndColor,
          }
        })
      const idleWidth = (await save.boundingBox())?.width

      expect((await ring()).content).toBe('none')
      await save.focus()
      await page.keyboard.press('Enter')
      await expect(save).toHaveAttribute('aria-busy', 'true')
      await expect(save).toBeFocused()
      expect((await ring()).content).toBe('""')
      expect((await save.boundingBox())?.width).toBe(idleWidth)

      const spin = (await ring()).animation
      await page.emulateMedia({ reducedMotion: 'reduce' })
      expect((await ring()).animation).not.toBe(spin)

      // The gap has to stay open, or the ring reads as a plain circle.
      await page.emulateMedia({ forcedColors: 'active' })
      const forced = await ring()
      expect(forced.gap).toBe('rgba(0, 0, 0, 0)')
      expect(forced.line).not.toBe(forced.gap)

      await page.clock.runFor(2_000)
      await expect(save).not.toHaveAttribute('aria-busy', 'true')
      expect((await ring()).content).toBe('none')
    },
  )
})
