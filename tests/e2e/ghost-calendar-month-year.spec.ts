import { expect, type Locator, type Page } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * `GhostCalendarMonthSelect` and `GhostCalendarYearSelect`.
 * `/calendar-month-year.html` is a test-only playground fixture.
 */
function parts(scope: Page | Locator) {
  return {
    month: scope.getByRole('combobox', { name: 'Month' }),
    year: scope.getByRole('combobox', { name: 'Year' }),
    grid: (name: string) => scope.getByRole('grid', { name, exact: true }),
    day: (iso: string) => scope.locator(`[data-ghost-calendar-date="${iso}"]`),
    tabStops: scope.locator('[data-ghost-calendar-date][tabindex="0"]'),
  }
}

playgroundTest.describe('GhostCalendar month and year', () => {
  playgroundTest(
    'choosing keeps focus on the select and the day number in the grid @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/calendar-month-year.html`)
      const { month, year, grid, day, tabStops } = parts(
        page.getByRole('region', { name: 'Leap day' }),
      )

      await year.focus()
      await year.selectOption('2027')
      await expect(grid('February 2027')).toBeVisible()
      await expect(year).toBeFocused()
      await expect(tabStops).toHaveCount(1)
      await expect(day('2027-02-28')).toHaveAttribute('tabindex', '0')

      await year.selectOption('2028')
      await expect(day('2028-02-29')).toHaveAttribute('tabindex', '0')
      // Nothing was selected along the way.
      await expect(day('2028-02-29')).toHaveAttribute('data-state', 'selected')

      await month.focus()
      await month.selectOption({ label: 'April' })
      await expect(grid('April 2028')).toBeVisible()
      await expect(month).toBeFocused()

      // The selects follow the grid's own keys and the buttons.
      await day('2028-04-29').focus()
      await page.keyboard.press('Shift+PageDown')
      await expect(day('2029-04-29')).toBeFocused()
      await expect(year).toHaveValue('2029')
      await page.keyboard.press('PageDown')
      await expect(month).toHaveValue('5')
    },
  )

  playgroundTest(
    'a year lands on a month that has an open day',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/calendar-month-year.html`)
      const region = page.getByRole('region', { name: 'Bounds' })
      const { month, year, grid, day, tabStops } = parts(region)

      await expect(year.getByRole('option')).toHaveText([
        '2024',
        '2025',
        '2026',
      ])
      await year.selectOption('2026')
      await expect(grid('March 2026')).toBeVisible()
      await expect(region.locator('[aria-live]')).toHaveText('March 2026')
      await expect(month).toHaveValue('3')
      await expect(tabStops).toHaveCount(1)
      await expect(day('2026-03-10')).toHaveAttribute('tabindex', '0')
      await expect(month.getByRole('option', { name: 'April' })).toBeDisabled()

      await year.selectOption('2024')
      await expect(grid('October 2024')).toBeVisible()
      await expect(day('2024-10-24')).toHaveAttribute('tabindex', '0')
      await expectNoAxeViolations(page)
    },
  )

  playgroundTest(
    'the selects work inside the date picker dialog @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/calendar-month-year.html`)
      const region = page.getByRole('region', { name: 'Date picker' })
      await region.getByRole('button').click()
      const dialog = page.getByRole('dialog')
      const { month, year, grid, day } = parts(dialog)
      await expect(day('2028-02-29')).toBeFocused()

      await year.focus()
      await year.selectOption('1994')
      await expect(year).toBeFocused()
      await month.focus()
      await month.selectOption({ label: 'July' })
      await expect(month).toBeFocused()
      await expect(grid('July 1994')).toBeVisible()
      await expect(dialog).toBeVisible()

      await day('1994-07-12').click()
      await expect(dialog).toBeHidden()
      await expect(
        region.getByRole('textbox', { name: 'Date of birth' }),
      ).toHaveValue('1994-07-12')
    },
  )

  playgroundTest(
    'the themed header fits a 320 px phone',
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await waitForExamplePreview(page, playgroundUrl, 'calendar/month-year')
      const { month, year } = parts(page)
      await month.selectOption({ label: 'September' })
      await expect(year).toBeVisible()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
      await expectNoAxeViolations(page)
    },
  )
})
