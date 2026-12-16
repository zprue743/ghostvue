import { expect } from '@playwright/test'

import { playgroundTest, waitForExamplePreview } from '../support'

/**
 * Keyboard evidence for the `GhostHoverCard` root manifest. The card handles
 * only `Escape`: it opens from keyboard focus after its delay, never moves
 * focus on open, and `Escape` closes it while focus stays on the trigger.
 */
playgroundTest.describe('GhostHoverCard keyboard', () => {
  playgroundTest(
    'opens on keyboard focus and Escape closes it while focus stays on the trigger @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'hover-card/basic')
      const trigger = page.getByRole('button', {
        name: '@ghostvue profile preview',
      })
      const card = page.getByRole('dialog', {
        name: '@ghostvue profile preview',
      })

      await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')

      await trigger.focus()
      await expect(card).toBeVisible()
      await expect(card).not.toHaveAttribute('aria-modal', /.*/)
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(trigger).toHaveAttribute(
        'aria-controls',
        (await card.getAttribute('id')) ?? '',
      )
      // Opening never moves focus into the card.
      await expect(trigger).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(card).toHaveCount(0)
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()
    },
  )
})
