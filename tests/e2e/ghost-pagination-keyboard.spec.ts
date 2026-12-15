import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostPagination` root manifest: every control is
 * its own Tab stop (no roving tabindex) and native buttons activate from
 * Enter and Space.
 */
playgroundTest.describe('GhostPagination keyboard', () => {
  playgroundTest(
    'Tab reaches every control and Enter and Space change the page without moving focus @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'pagination/basic')
      const nav = page.getByRole('navigation', { name: 'Result pages' })
      const status = page.getByText(/^Active page: /)
      const current = nav.locator('button[aria-current="page"]')
      const first = nav.getByRole('button', { name: 'First page' })
      const previous = nav.getByRole('button', { name: 'Previous page' })
      const next = nav.getByRole('button', { name: 'Next page' })

      await expect(current).toHaveText('2')
      await expect(status).toHaveText('Active page: 2')

      // Each rendered control is a separate Tab stop in DOM order, including
      // the current page.
      const controls = nav.getByRole('button')
      const count = await controls.count()
      await first.focus()
      for (let index = 1; index < count; index += 1) {
        await page.keyboard.press('Tab')
        await expect(controls.nth(index)).toBeFocused()
      }

      // Enter on Next moves to page 3 and focus stays on Next.
      await next.focus()
      await page.keyboard.press('Enter')
      await expect(current).toHaveText('3')
      await expect(current).toHaveAttribute('aria-label', 'Page 3')
      await expect(status).toHaveText('Active page: 3')
      await expect(next).toBeFocused()

      // Space on Previous goes back.
      await previous.focus()
      await page.keyboard.press('Space')
      await expect(current).toHaveText('2')
      await expect(previous).toBeFocused()

      // Space on a numbered page selects it.
      const pageThree = nav.getByRole('button', { name: 'Page 3' })
      await pageThree.focus()
      await page.keyboard.press('Space')
      await expect(pageThree).toHaveAttribute('aria-current', 'page')
      await expect(status).toHaveText('Active page: 3')
      await expect(pageThree).toBeFocused()

      // At page 1, First and Previous stay focusable but ignore activation.
      await first.focus()
      await page.keyboard.press('Enter')
      await expect(status).toHaveText('Active page: 1')
      await expect(first).toHaveAttribute('aria-disabled', 'true')
      await expect(previous).toHaveAttribute('aria-disabled', 'true')
      await expect(first).toBeFocused()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      await page.keyboard.press('Tab')
      await expect(previous).toBeFocused()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      await expect(status).toHaveText('Active page: 1')

      await expectNoAxeViolations(page)
    },
  )
})
