import { expect } from '@playwright/test'

import { playgroundTest, waitForExamplePreview } from '../support'

/**
 * Keyboard evidence for the `GhostLink` root manifest: an enabled link is a
 * Tab stop that Enter follows, and a disabled link is neither.
 */
playgroundTest.describe('GhostLink keyboard', () => {
  playgroundTest(
    'Tab focuses an enabled link and Enter follows it @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'link/basic',
      )
      const link = preview.getByRole('link', { name: 'GhostButton docs' })

      // Tab from the start of the preview reaches the link.
      await preview.evaluate((node) => {
        node.setAttribute('tabindex', '-1')
        ;(node as HTMLElement).focus()
      })
      await page.keyboard.press('Tab')
      await expect(link).toBeFocused()
      await expect(link).toHaveAttribute('href', '/components/button')

      await page.keyboard.press('Enter')
      await page.waitForURL(/\/components\/button$/)
    },
  )

  playgroundTest(
    'a disabled link is skipped by Tab and ignores Enter @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'link/disabled',
      )
      const link = preview.getByText('Unavailable destination')
      const startUrl = page.url()

      await expect(link).toHaveAttribute('aria-disabled', 'true')
      await expect(link).not.toHaveAttribute('href')

      await preview.evaluate((node) => {
        node.setAttribute('tabindex', '-1')
        ;(node as HTMLElement).focus()
      })
      await page.keyboard.press('Tab')
      await expect(link).not.toBeFocused()

      // Even when focused from script, Enter does not navigate.
      await link.focus()
      await page.keyboard.press('Enter')
      await expect(link).toBeVisible()
      expect(page.url()).toBe(startUrl)
    },
  )
})
