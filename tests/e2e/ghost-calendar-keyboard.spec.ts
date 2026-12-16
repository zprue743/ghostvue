import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostCalendar` root manifest. Grid movement and
 * selection keys are pressed in `ghost-calendar.spec.ts`; this file covers the
 * grid's single Tab stop, which the roving tabindex owns.
 */
playgroundTest.describe('GhostCalendar keyboard', () => {
  playgroundTest(
    'the grid is one Tab stop that remembers the roving date @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'calendar/basic')
      const day = (iso: string) =>
        page.locator(`[data-ghost-calendar-date="${iso}"]`)
      const next = page.getByRole('button', { name: 'Next month' })
      const grid = page.getByRole('grid', { name: 'June 2024' })

      await expect(grid).toBeVisible()

      // Tab enters the grid on the selected date, not on its first cell.
      await next.focus()
      await page.keyboard.press('Tab')
      await expect(day('2024-06-15')).toBeFocused()
      await expect(day('2024-06-15')).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await expect(day('2024-06-17')).toBeFocused()

      // Shift+Tab leaves the grid in one step, and Tab returns to the date
      // the arrow keys last moved to.
      await page.keyboard.press('Shift+Tab')
      await expect(next).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(day('2024-06-17')).toBeFocused()

      // Tab from the grid leaves it in one step instead of walking its cells.
      await page.keyboard.press('Tab')
      await expect(
        page.locator('[data-ghost-calendar-date]:focus'),
      ).toHaveCount(0)
      await page.keyboard.press('Shift+Tab')
      await expect(day('2024-06-17')).toBeFocused()

      await expectNoAxeViolations(page)
    },
  )
})
