import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostAccordion` root manifest. Arrow, Home, and
 * End navigation is covered in `ghost-accordion.spec.ts`; this file presses
 * the activation keys the triggers handle.
 */
playgroundTest.describe('GhostAccordion keyboard', () => {
  playgroundTest(
    'Enter and Space toggle a single collapsible accordion without moving focus @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await waitForExamplePreview(page, playgroundUrl, 'accordion/basic')
      const shipping = page.getByRole('button', { name: 'Shipping regions' })
      const returns = page.getByRole('button', { name: 'Returns window' })

      await expect(shipping).toHaveAttribute('aria-expanded', 'true')
      await expect(returns).toHaveAttribute('aria-expanded', 'false')
      await expect(
        page.getByRole('heading', { level: 2, name: 'Returns window' }),
      ).toBeVisible()

      // Opening one item in single mode closes the other.
      await returns.focus()
      await page.keyboard.press('Enter')
      await expect(returns).toHaveAttribute('aria-expanded', 'true')
      await expect(shipping).toHaveAttribute('aria-expanded', 'false')
      await expect(returns).toBeFocused()
      await expect(
        page.getByText('Return labels stay valid for thirty days'),
      ).toBeVisible()
      await expectNoAxeViolations(page)

      // `collapsible` lets Space close the open item so none are expanded.
      await page.keyboard.press('Space')
      await expect(returns).toHaveAttribute('aria-expanded', 'false')
      await expect(shipping).toHaveAttribute('aria-expanded', 'false')
      await expect(returns).toBeFocused()

      await page.keyboard.press('ArrowUp')
      await expect(shipping).toBeFocused()
      await page.keyboard.press('Space')
      await expect(shipping).toHaveAttribute('aria-expanded', 'true')
      await expect(shipping).toBeFocused()
    },
  )

  playgroundTest(
    'Enter and Space toggle items independently in multiple mode @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await waitForExamplePreview(page, playgroundUrl, 'accordion/themed')
      const first = page.getByRole('button', { name: 'Inventory holds' })
      const second = page.getByRole('button', { name: 'Compliance notes' })

      await expect(first).toHaveAttribute('aria-expanded', 'true')
      await expect(second).toHaveAttribute('aria-expanded', 'false')

      await second.focus()
      await page.keyboard.press('Enter')
      await expect(second).toHaveAttribute('aria-expanded', 'true')
      await expect(first).toHaveAttribute('aria-expanded', 'true')
      await expect(second).toBeFocused()

      await page.keyboard.press('Space')
      await expect(second).toHaveAttribute('aria-expanded', 'false')
      await expect(first).toHaveAttribute('aria-expanded', 'true')
      await expect(second).toBeFocused()
    },
  )
})
