import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostCollapsible` root manifest: every declared
 * key is pressed and asserted through real focus and ARIA state.
 */
playgroundTest.describe('GhostCollapsible keyboard', () => {
  playgroundTest(
    'Enter and Space toggle the panel and keep focus on the trigger @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'collapsible/basic')
      const trigger = page.getByRole('button', {
        name: 'Show fulfillment trace',
      })
      const panel = page.locator('[data-part="content"]')

      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toHaveAttribute(
        'aria-controls',
        (await panel.getAttribute('id')) ?? '',
      )
      await expect(panel).toBeHidden()

      // Disclosure never moves focus into the panel (APG disclosure).
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(trigger).toHaveAttribute('data-state', 'open')
      await expect(panel).toBeVisible()
      await expect(panel).toHaveAttribute(
        'aria-labelledby',
        (await trigger.getAttribute('id')) ?? '',
      )
      await expect(trigger).toBeFocused()
      await expectNoAxeViolations(page)

      await page.keyboard.press('Space')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(panel).toBeHidden()
      await expect(trigger).toBeFocused()

      await page.keyboard.press('Space')
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Enter')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()
    },
  )

  playgroundTest(
    'themed trigger toggles from Enter and Space @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await waitForExamplePreview(page, playgroundUrl, 'collapsible/themed')
      const trigger = page.getByRole('button', {
        name: 'Reveal inventory adjustments',
      })
      const panel = page.locator('.ghost-collapsible-content')

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(panel).toBeVisible()
      await expect(trigger).toBeFocused()

      await page.keyboard.press('Space')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(panel).toBeHidden()
      await expect(trigger).toBeFocused()
    },
  )
})
