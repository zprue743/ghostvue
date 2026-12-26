import { expect, test, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

const tag = '@component:GhostCalendar'

let playground: Awaited<ReturnType<typeof startStaticServer>>

test.beforeAll(async () => {
  playground = await startStaticServer('apps/playground/dist')
})

test.afterAll(async () => {
  await playground.close()
})

async function openExample(page: Page, id: string) {
  await page.goto(`${playground.url}/examples.html?id=calendar/${id}`)
  await expect(page.getByRole('grid').first()).toBeVisible()
  return {
    status: page.locator('main [role="status"]'),
    cell: (iso: string) => page.locator(`[data-ghost-calendar-date="${iso}"]`),
    axe: async () => {
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    },
  }
}

/** The day of month that Tab reaches in each grid. */
function tabStops(page: Page) {
  return page
    .locator('[data-ghost-calendar-date][tabindex="0"]')
    .evaluateAll((cells) =>
      cells.map((cell) => cell.getAttribute('data-ghost-calendar-date')),
    )
}

test.describe('GhostCalendar several dates', { tag }, () => {
  test('dates in several months stay chosen, and keys add and remove them', async ({
    page,
  }) => {
    const { status, cell, axe } = await openExample(page, 'multiple')
    const grid = page.getByRole('grid')
    await expect(grid).toHaveAttribute('aria-multiselectable', 'true')
    expect(await tabStops(page)).toEqual(['2026-11-19'])
    await axe()

    await cell('2026-11-19').focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Space')
    await expect(cell('2026-11-20')).toHaveAttribute('aria-selected', 'true')
    await expect(status).toContainText('4 of 5 days')

    await page.getByRole('button', { name: 'Next month' }).click()
    await expect(cell('2026-12-03')).toHaveAttribute('aria-selected', 'true')
    await cell('2026-12-15').click()
    await expect(status).toHaveText(
      '5 of 5 days: Nov 19, Nov 20, Nov 24, Dec 3, Dec 15',
    )

    // The application refuses a sixth and says why.
    await cell('2026-12-16').click()
    await expect(cell('2026-12-16')).toHaveAttribute('aria-selected', 'false')
    await expect(status).toContainText('Remove a day to add another.')

    await cell('2026-12-03').focus()
    await page.keyboard.press('Enter')
    await expect(cell('2026-12-03')).toHaveAttribute('aria-selected', 'false')
    await expect(cell('2026-12-03')).toBeFocused()
    await expect(status).toHaveText(
      '4 of 5 days: Nov 19, Nov 20, Nov 24, Dec 15',
    )
  })

  test('a date that is not available is never added', async ({ page }) => {
    const { status, cell } = await openExample(page, 'multiple')
    await expect(cell('2026-11-16')).toBeDisabled()
    await cell('2026-11-16').click({ force: true })
    // The first day of the next month, in the last week of this one.
    await cell('2026-12-01').click({ force: true })
    await expect(status).toContainText('3 of 5 days')
  })
})

test.describe('GhostCalendar two months', { tag }, () => {
  test.use({ viewport: { width: 1000, height: 800 } })

  test('pointer: one range starts in one month and ends in the other', async ({
    page,
  }) => {
    const { status, cell, axe } = await openExample(page, 'two-months')
    await expect(page.getByRole('grid', { name: 'March 2027' })).toBeVisible()
    await expect(page.getByRole('grid', { name: 'April 2027' })).toBeVisible()
    await axe()

    await page
      .getByRole('grid', { name: 'March 2027' })
      .locator('[data-ghost-calendar-date="2027-03-30"]')
      .click()
    await page
      .getByRole('grid', { name: 'April 2027' })
      .locator('[data-ghost-calendar-date="2027-04-02"]')
      .click()
    await expect(status).toHaveText(
      'Cabin booked from March 30, 2027 to April 2, 2027',
    )
    // Padding days are hidden, so April 1 is on screen once.
    await expect(cell('2027-04-01').filter({ visible: true })).toHaveCount(1)
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(
      `keys cross the month edge both ways in ${dir}`,
      { tag: '@cross-browser' },
      async ({ page }) => {
        const { status } = await openExample(page, 'two-months')
        await page.evaluate((value) => {
          document.documentElement.dir = value
        }, dir)
        const [forward, back] =
          dir === 'ltr'
            ? ['ArrowRight', 'ArrowLeft']
            : ['ArrowLeft', 'ArrowRight']
        const focused = page.locator('[data-ghost-calendar-date]:focus')

        await page
          .getByRole('grid', { name: 'March 2027' })
          .locator('[data-ghost-calendar-date="2027-03-31"]')
          .focus()
        await page.keyboard.press('Enter')
        await page.keyboard.press(forward)
        await expect(focused).toHaveAttribute(
          'data-ghost-calendar-date',
          '2027-04-01',
        )
        await expect(focused).toBeVisible()
        await page.keyboard.press('Enter')
        await expect(status).toHaveText(
          'Cabin booked from March 31, 2027 to April 1, 2027',
        )
        await page.keyboard.press(back)
        await expect(focused).toHaveAttribute(
          'data-ghost-calendar-date',
          '2027-03-31',
        )
        await expect(focused).toBeVisible()

        // From the second calendar back into the month before it.
        const second = page.getByRole('grid').nth(1)
        await second
          .locator('[data-ghost-calendar-date]:not([data-outside-month])')
          .first()
          .focus()
        const from = await focused.getAttribute('data-ghost-calendar-date')
        await page.keyboard.press(back)
        await expect(focused).not.toHaveAttribute(
          'data-ghost-calendar-date',
          from ?? '',
        )
        await expect(focused).toBeVisible()
        await expect(focused).not.toHaveAttribute('data-outside-month')
      },
    )
  }

  test('one month with both buttons where two do not fit', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await openExample(page, 'two-months')
    await expect(page.getByRole('grid')).toHaveCount(1)
    await page.getByRole('button', { name: 'Next month' }).click()
    await expect(page.getByRole('grid', { name: 'April 2027' })).toBeVisible()
    await page.getByRole('button', { name: 'Previous month' }).click()
    await page.getByRole('button', { name: 'Previous month' }).click()
    await expect(
      page.getByRole('grid', { name: 'February 2027' }),
    ).toBeVisible()
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true)
  })
})
