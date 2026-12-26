import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostCalendar` root manifest. Grid movement and
 * selection keys are pressed in `ghost-calendar.spec.ts`; this file covers the
 * grid's single Tab stop, which the roving tabindex owns, and the Page keys at
 * the bounds. `/calendar-focus.html` is a test-only playground fixture.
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

  playgroundTest(
    'Tab enters the grid after the navigation buttons change the month @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'calendar/basic')
      const day = (iso: string) =>
        page.locator(`[data-ghost-calendar-date="${iso}"]`)
      const next = page.getByRole('button', { name: 'Next month' })

      await next.focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Enter')
      await expect(
        page.getByRole('grid', { name: 'August 2024' }),
      ).toBeVisible()
      await expect(next).toBeFocused()

      await page.keyboard.press('Tab')
      await expect(day('2024-08-15')).toBeFocused()
      await expect(
        page.getByRole('grid', { name: 'August 2024' }),
      ).toBeVisible()

      await page.keyboard.press('ArrowRight')
      await expect(day('2024-08-16')).toBeFocused()
    },
  )

  playgroundTest(
    'Tab enters the grid when a parent changes the month or today is elsewhere @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/calendar-focus.html`)

      // `today` (August 20) is not in the initial month, January 2024.
      const todayGrid = page.getByRole('grid', { name: 'Today calendar' })
      await page.getByRole('button', { name: 'Before today calendar' }).focus()
      await page.keyboard.press('Tab')
      await expect(
        todayGrid.locator('[data-ghost-calendar-date="2024-01-20"]'),
      ).toBeFocused()

      const showJune = page.getByRole('button', { name: 'Show June' })
      await showJune.focus()
      await page.keyboard.press('Enter')
      const june = page.getByRole('grid', { name: 'June 2024' })
      await expect(june).toBeVisible()
      await expect(showJune).toBeFocused()
      // January 31 is selected; June has 30 days.
      await page.keyboard.press('Tab')
      await expect(
        june.locator('[data-ghost-calendar-date="2024-06-30"]'),
      ).toBeFocused()
    },
  )

  playgroundTest(
    'Page keys stop at minValue and maxValue and keep focus @cross-browser',
    async ({ page, playgroundUrl }) => {
      // Bounds: January 1 to December 31, 2024. Selected: January 31.
      await waitForExamplePreview(page, playgroundUrl, 'calendar/controlled')
      const day = (iso: string) =>
        page.locator(`[data-ghost-calendar-date="${iso}"]`)

      await day('2024-01-31').focus()
      await page.keyboard.press('PageUp')
      await expect(day('2024-01-01')).toBeFocused()
      await page.keyboard.press('PageUp')
      await expect(day('2024-01-01')).toBeFocused()
      await page.keyboard.press('Shift+PageUp')
      await expect(day('2024-01-01')).toBeFocused()

      await page.keyboard.press('Shift+PageDown')
      await expect(day('2024-12-31')).toBeFocused()
      await page.keyboard.press('PageDown')
      await expect(day('2024-12-31')).toBeFocused()
      await page.keyboard.press('Shift+PageDown')
      await expect(day('2024-12-31')).toBeFocused()
      await expect(
        page.getByRole('grid', { name: 'December 2024' }),
      ).toBeVisible()
    },
  )

  playgroundTest(
    'Home and End reach the first and last column of a Monday-first week @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/calendar-focus.html`)
      const region = page.getByRole('region', { name: 'Monday-first locale' })
      const day = (iso: string) =>
        region.locator(`[data-ghost-calendar-date="${iso}"]`)
      const week = region.getByRole('row').filter({
        has: page.locator('[data-ghost-calendar-date="2025-03-12"]'),
      })

      await expect(region.getByRole('columnheader').first()).toHaveText('Mon')
      await day('2025-03-12').focus()
      await page.keyboard.press('Home')
      await expect(day('2025-03-10')).toBeFocused()
      await expect(week.getByRole('gridcell').first()).toBeFocused()
      await page.keyboard.press('End')
      await expect(day('2025-03-16')).toBeFocused()
      await expect(week.getByRole('gridcell').last()).toBeFocused()
    },
  )

  playgroundTest(
    'keys pressed right after a month change still move the date @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/calendar-focus.html`)
      const region = page.getByRole('region', { name: 'Monday-first locale' })
      const day = (iso: string) =>
        region.locator(`[data-ghost-calendar-date="${iso}"]`)

      // WebKit scrolls a focused element into view a moment after `focus()`
      // returns. Bring the date into view first, so that focusing it does not
      // move the page after its position is read here.
      await day('2025-03-12').scrollIntoViewIfNeeded()
      await day('2025-03-12').focus()
      const scrollTop = await page.evaluate(() => window.scrollY)
      // No waiting between the presses: a key that reaches the page instead of
      // the grid scrolls it and is lost.
      for (let press = 0; press < 5; press += 1) {
        await page.keyboard.press('PageDown')
      }
      await expect(day('2025-08-12')).toBeFocused()
      expect(await page.evaluate(() => window.scrollY)).toBe(scrollTop)
    },
  )

  playgroundTest(
    'a grid without a heading is named by the month it shows',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/calendar-focus.html`)
      const region = page.getByRole('region', { name: 'No heading' })

      await region.locator('[data-ghost-calendar-date="2024-08-20"]').focus()
      await expect(
        region.getByRole('grid', { name: 'August 2024', exact: true }),
      ).toBeVisible()
      await page.keyboard.press('PageDown')
      await expect(
        region.getByRole('grid', { name: 'September 2024', exact: true }),
      ).toBeVisible()
      await expectNoAxeViolations(page, {
        include: 'section[aria-label="No heading"]',
      })
    },
  )

  for (const { name, stop } of [
    { name: 'Past and future dates', stop: '2024-10-09' },
    { name: 'Only past dates', stop: '2024-08-20' },
  ]) {
    playgroundTest(
      `several dates open on a month that Tab can enter: ${name}`,
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}/calendar-focus.html`)
        const region = page.getByRole('region', { name })
        const stops = region.locator('[data-ghost-calendar-date][tabindex="0"]')
        await expect(stops).toHaveCount(1)
        await expect(stops).toHaveAttribute('data-ghost-calendar-date', stop)
        await expect(stops).toBeEnabled()
      },
    )
  }

  for (const limit of [
    {
      name: 'First supported date',
      date: '0001-01-01',
      month: 'January 1 AD',
      outward: ['ArrowLeft', 'ArrowUp', 'Home', 'PageUp', 'Shift+PageUp'],
      inward: 'ArrowRight',
      inwardDate: '0001-01-02',
      outwardButton: 'Previous month',
    },
    {
      name: 'Last supported date',
      date: '9999-12-31',
      month: 'December 9999',
      outward: ['ArrowRight', 'ArrowDown', 'End', 'PageDown', 'Shift+PageDown'],
      inward: 'ArrowLeft',
      inwardDate: '9999-12-30',
      outwardButton: 'Next month',
    },
  ]) {
    playgroundTest(
      `keys and buttons stop at ${limit.date} and move back @cross-browser`,
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}/calendar-focus.html`)
        const region = page.getByRole('region', {
          name: limit.name,
          exact: true,
        })
        const grid = region.getByRole('grid', { name: limit.month })
        const day = (iso: string) =>
          region.locator(`[data-ghost-calendar-date="${iso}"]`)

        await day(limit.date).focus()
        for (const key of limit.outward) {
          await page.keyboard.press(key)
          await expect(day(limit.date)).toBeFocused()
        }
        await expect(grid).toBeVisible()

        const button = region.getByRole('button', { name: limit.outwardButton })
        await button.focus()
        await page.keyboard.press('Enter')
        await expect(button).toBeFocused()
        await expect(grid).toBeVisible()

        await day(limit.date).focus()
        await page.keyboard.press(limit.inward)
        await expect(day(limit.inwardDate)).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(day(limit.inwardDate)).toHaveAttribute(
          'aria-selected',
          'true',
        )
        await expectNoAxeViolations(page)
      },
    )
  }

  playgroundTest(
    'Tab skips a month with every date out of bounds @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'calendar/controlled')
      const day = (iso: string) =>
        page.locator(`[data-ghost-calendar-date="${iso}"]`)
      const next = page.getByRole('button', { name: 'Next month' })

      await day('2024-01-31').focus()
      await page.keyboard.press('Shift+PageDown')
      await expect(day('2024-12-31')).toBeFocused()

      // December 31 is in bounds and still rendered as January's padding, but
      // it must not become the tab stop of a month it is not in.
      await next.focus()
      await page.keyboard.press('Enter')
      const january = page.getByRole('grid', { name: 'January 2025' })
      await expect(january).toBeVisible()
      await expect(day('2024-12-31')).toBeVisible()
      await expect(january.locator('[tabindex="0"]')).toHaveCount(0)

      await page.keyboard.press('Tab')
      await expect(next).not.toBeFocused()
      await expect(
        page.locator('[data-ghost-calendar-date]:focus'),
      ).toHaveCount(0)
      await expect(january).toBeVisible()
    },
  )
})
