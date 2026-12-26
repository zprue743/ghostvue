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

  playgroundTest(
    'arrow keys, Home and End skip an item that the application hides @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'accordion/basic')
      const shipping = page.getByRole('button', { name: 'Shipping regions' })
      const returns = page.getByRole('button', { name: 'Returns window' })
      const warranty = page.getByRole('button', { name: 'Warranty terms' })
      const hide = (text: string, hidden: boolean) =>
        page
          .locator('[data-part="item"]', { hasText: text })
          .evaluate((item: HTMLElement, value) => {
            item.style.display = value ? 'none' : ''
          }, hidden)

      await hide('Returns window', true)
      await shipping.focus()
      await page.keyboard.press('ArrowDown')
      await expect(warranty).toBeFocused()

      await hide('Returns window', false)
      await hide('Shipping regions', true)
      await page.keyboard.press('ArrowDown')
      await expect(returns).toBeFocused()
      await page.keyboard.press('End')
      await expect(warranty).toBeFocused()
      await page.keyboard.press('Home')
      await expect(returns).toBeFocused()
    },
  )
})
