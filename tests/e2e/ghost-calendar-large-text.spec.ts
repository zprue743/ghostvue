import { expect, test, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'

// The text size that a reader chooses in the browser: 200%. Unlike a size on
// `<html>`, media queries in rem follow it, as they do for a real reader.
test.use({
  launchOptions: { args: ['--blink-settings=defaultFontSize=32'] },
})

let playground: Awaited<ReturnType<typeof startStaticServer>>

test.beforeAll(async () => {
  playground = await startStaticServer('apps/playground/dist')
})

test.afterAll(async () => {
  await playground.close()
})

/** The smallest space between the digits of two days beside each other. */
function smallestSpace(page: Page) {
  return page.locator('.ghost-calendar-week').evaluateAll((weeks) => {
    const spaces = weeks.flatMap((week) => {
      const boxes = [...week.children]
        .map((day) => {
          const text = document.createRange()
          text.selectNodeContents(day)
          return text.getBoundingClientRect()
        })
        .filter((box) => box.width > 0)
      return boxes
        .slice(1)
        .map((box, index) => box.left - (boxes[index]?.right ?? 0))
    })
    return Math.min(...spaces)
  })
}

const pageOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

test.describe(
  'GhostCalendar with text twice as large',
  { tag: ['@component:GhostCalendar', '@component:GhostDatePicker'] },
  () => {
    for (const width of [320, 375]) {
      for (const id of [
        'calendar/themed',
        'calendar/multiple',
        'calendar/two-months',
        'date-picker/themed',
      ]) {
        test(`days stay apart in ${id} at ${String(width)}px`, async ({
          page,
        }) => {
          await page.setViewportSize({ height: 800, width })
          await page.goto(`${playground.url}/examples.html?id=${id}`)
          if (id.startsWith('date-picker')) {
            await page.locator('.ghost-date-picker-trigger').first().click()
          }
          await expect(page.getByRole('grid').first()).toBeVisible()

          expect(await smallestSpace(page)).toBeGreaterThan(2)
          expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
        })
      }
    }

    test('a focused day scrolls into view inside the calendar', async ({
      page,
    }) => {
      await page.setViewportSize({ height: 800, width: 320 })
      await page.goto(`${playground.url}/examples.html?id=calendar/themed`)
      const grid = page.locator('.ghost-calendar-grid')
      const day = page.locator('[data-ghost-calendar-date][tabindex="0"]')
      await day.focus()

      for (const key of ['End', 'Home']) {
        await page.keyboard.press(key)
        await expect(page.locator(':focus')).toBeInViewport({ ratio: 1 })
        const hidden = await grid.evaluate((area) => {
          const day = document.activeElement?.getBoundingClientRect()
          const view = area.getBoundingClientRect()
          return day
            ? Math.max(view.left - day.left, day.right - view.right)
            : Infinity
        })
        expect(hidden).toBeLessThanOrEqual(0.5)
      }
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
    })
  },
)
