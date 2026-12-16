import { expect } from '@playwright/test'

import { playgroundTest, waitForExamplePreview } from '../support'

/**
 * Keyboard evidence for the `GhostVisuallyHidden` manifest. The component
 * handles no keys: native Tab order reaches its focusable content, and with
 * `focusable` the clip is removed while focus is inside and restored when
 * focus leaves.
 */
playgroundTest.describe('GhostVisuallyHidden keyboard', () => {
  playgroundTest(
    'Tab focus reveals focusable content and moving focus away hides it again @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'visually-hidden/skip-link',
      )
      const link = preview.getByRole('link', { name: 'Skip to content' })
      const root = preview.locator('[data-part="root"]')
      const main = preview.locator('#visually-hidden-skip-link-main')

      await expect(root).toHaveAttribute('data-state', 'hidden')
      await expect(root).not.toHaveAttribute('tabindex', /.*/)
      const hidden = await root.boundingBox()
      expect(hidden?.width).toBeLessThanOrEqual(1)

      // The link stays in document order: the stop before the content.
      await main.focus()
      await page.keyboard.press('Shift+Tab')
      await expect(link).toBeFocused()
      await expect(root).not.toHaveAttribute('data-state')
      const revealed = await root.boundingBox()
      expect(revealed?.width).toBeGreaterThan(1)
      expect(revealed?.height).toBeGreaterThan(1)

      // Tab moves focus out of the subtree and the clip returns.
      await page.keyboard.press('Tab')
      await expect(link).not.toBeFocused()
      await expect(root).toHaveAttribute('data-state', 'hidden')

      // Back in, then Enter follows the link; the target takes focus and the
      // link hides again.
      await main.focus()
      await page.keyboard.press('Shift+Tab')
      await expect(link).toBeFocused()
      await expect(root).not.toHaveAttribute('data-state')
      await page.keyboard.press('Enter')
      await expect(main).toBeFocused()
      await expect(root).toHaveAttribute('data-state', 'hidden')
    },
  )
})
