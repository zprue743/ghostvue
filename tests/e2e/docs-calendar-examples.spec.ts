import { expect, test, type Locator, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The Calendar guide teaches everyday range and locale use with themed
 * examples (#443): a studio booking range with booked days and an office
 * calendar that switches locale. The headless samples move under the
 * Advanced section and keep their shared consumer CSS. These checks walk
 * the range and locale paths with real focus and ARIA state, at phone and
 * desktop widths in light and dark, in the built guide and the standalone
 * playground host.
 */

const RANGE_ID = 'calendar/availability'
const LOCALE_ID = 'calendar/office-locale'
const CELL_ID = 'calendar/deadlines'
const HEADLESS_IDS = [
  'calendar/basic',
  'calendar/range',
  'calendar/controlled',
  'calendar/locale',
] as const

async function openGuide(page: Page, url: string, mode: 'light' | 'dark') {
  await page.addInitScript((appearance) => {
    localStorage.setItem('vitepress-theme-appearance', appearance)
  }, mode)
  await page.goto(`${url}/components/calendar.html`)
  await expect(page.locator('html')).toHaveAttribute('data-ghost-mode', mode)
}

/** The live preview of one example; the source disclosure repeats text. */
function preview(page: Page, id: string): Locator {
  return page
    .locator(`[data-example-id="${id}"]`)
    .getByTestId('ghost-example-preview')
}

function cell(root: Locator, iso: string): Locator {
  return root.locator(`[data-ghost-calendar-date="${iso}"]`)
}

async function expectVisibleFocus(target: Locator) {
  await expect(target).toBeFocused()
  const outline = await target.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      focusVisible: element.matches(':focus-visible'),
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
    }
  })
  expect(outline.focusVisible).toBe(true)
  expect(outline.style).not.toBe('none')
  expect(outline.width).toBeGreaterThan(0)
}

/**
 * Book Jun 18–20 with the pointer for the start and the keyboard for the
 * end, then show that a range across booked days cannot be requested and
 * that Clear dates empties the controlled value.
 */
async function walkStudioBooking(page: Page, root: Locator) {
  const status = root.getByRole('status')
  const request = root.getByRole('button', { name: 'Request booking' })
  const clear = root.getByRole('button', { name: 'Clear dates' })

  // Initial booking: Mon Jun 17 – Thu Jun 20.
  await expect(status).toHaveText('Mon, Jun 17 – Thu, Jun 20 · 4 days')
  await expect(cell(root, '2024-06-17')).toHaveAttribute(
    'data-state',
    'range-start',
  )
  await expect(cell(root, '2024-06-20')).toHaveAttribute(
    'data-state',
    'range-end',
  )
  await expect(request).toBeEnabled()

  // Booked and past days are named dates that cannot be picked.
  const booked = cell(root, '2024-06-12')
  await expect(booked).toHaveAccessibleName(/Wednesday, June 12, 2024/)
  await expect(booked).toHaveAttribute('aria-disabled', 'true')
  await expect(booked).toHaveAttribute('data-state', 'none')
  // Days before `min-value` leave the focus order entirely.
  await expect(cell(root, '2024-06-02')).toBeDisabled()

  // A first activation opens a range and waits for the last day.
  await cell(root, '2024-06-18').click()
  await expect(status).toHaveText('Starts Tue, Jun 18. Choose the last day.')
  await expect(request).toBeDisabled()

  // Arrow keys move real focus; Enter completes the range.
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  const end = cell(root, '2024-06-20')
  await expectVisibleFocus(end)
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Tue, Jun 18 – Thu, Jun 20 · 3 days')
  await expect(cell(root, '2024-06-18')).toHaveAttribute(
    'data-state',
    'range-start',
  )
  await expect(cell(root, '2024-06-19')).toHaveAttribute(
    'data-state',
    'range-middle',
  )
  await expect(end).toHaveAttribute('data-state', 'range-end')
  await expect(end).toHaveAttribute('aria-selected', 'true')
  await expect(request).toBeEnabled()

  // Booked days stay focusable, but activating one changes nothing.
  await booked.focus()
  await expect(booked).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Tue, Jun 18 – Thu, Jun 20 · 3 days')

  // A range across booked days completes but cannot be requested.
  await cell(root, '2024-06-11').click()
  await cell(root, '2024-06-14').click()
  await expect(status).toHaveText(
    'This range includes booked days. Choose dates without a strikethrough.',
  )
  await expect(status).toHaveAttribute('data-conflict', 'true')
  await expect(request).toBeDisabled()

  // The same day twice is a finished one-day booking.
  await cell(root, '2024-06-14').click()
  await expect(status).toHaveText('Starts Fri, Jun 14. Choose the last day.')
  await cell(root, '2024-06-14').click()
  await expect(status).toHaveText('Fri, Jun 14 · 1 day')
  await expect(request).toBeEnabled()
  await request.click()
  await expect(root.getByText('Requested: Fri, Jun 14 · 1 day')).toBeVisible()

  // After a one-day booking, the next day starts a new booking rather than
  // extending the previous one.
  await cell(root, '2024-06-17').click()
  await expect(status).toHaveText('Starts Mon, Jun 17. Choose the last day.')
  await expect(cell(root, '2024-06-14')).toHaveAttribute('data-state', 'none')
  await expect(request).toBeDisabled()
  await cell(root, '2024-06-18').click()
  await expect(status).toHaveText('Mon, Jun 17 – Tue, Jun 18 · 2 days')

  await clear.click()
  await expect(status).toHaveText('Choose the first day of your booking.')
  await expect(
    root.locator('[role="gridcell"][aria-selected="true"]'),
  ).toHaveCount(0)
  await expect(request).toBeDisabled()
  // The button is off now, so focus went on to the calendar.
  await expect(root.locator('[role="gridcell"]:focus')).toHaveCount(1)
}

async function walkOfficeLocale(root: Locator) {
  const heading = root.locator('[data-part="heading"]')
  const firstWeekday = root.getByRole('columnheader').first()
  const reviewDay = cell(root, '2024-06-14')
  const status = root.getByRole('status')

  // London leads: en-GB labels, Monday first, day-month date order.
  await expect(heading).toHaveText('June 2024')
  await expect(firstWeekday).toHaveText(/^Mon/)
  await expect(root.locator('[lang="en-GB"]').first()).toBeVisible()
  await expect(
    root.getByRole('button', { name: 'Previous month' }),
  ).toBeVisible()
  // Newer ICU data drops the comma after the weekday in en-GB.
  await expect(reviewDay).toHaveAccessibleName(/Friday,? 14 June 2024/)
  await expect(reviewDay).toHaveAttribute('aria-selected', 'true')
  await expect(status).toContainText(/Friday,? 14 June 2024/)
  await expect(status).toContainText('2024-06-14')

  await expect(root.getByRole('button', { name: 'London' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await root.getByRole('button', { name: 'Austin' }).click()
  await expect(heading).toHaveText('June 2024')
  await expect(firstWeekday).toHaveText('Sun')
  await expect(root.getByRole('button', { name: 'Next month' })).toBeVisible()
  await expect(reviewDay).toHaveAccessibleName(/Friday, June 14, 2024/)
  await expect(reviewDay).toHaveAttribute('aria-selected', 'true')
  await expect(status).toContainText('Friday, June 14, 2024')
  await expect(status).toContainText('2024-06-14')
}

/**
 * The `#cell` template keeps the day number and adds a marker, while each
 * cell keeps the full date as its accessible name. Picking a day with the
 * keyboard writes its deadlines into the status line.
 */
async function walkDeadlines(page: Page, root: Locator) {
  const status = root.getByRole('status')
  const marked = cell(root, '2024-06-14')
  const plain = cell(root, '2024-06-13')

  // The visible content is the day number, never the full date label.
  await expect(marked).toHaveText('14')
  await expect(plain).toHaveText('13')
  await expect(marked).toHaveAccessibleName('Friday, June 14, 2024')
  await expect(plain).toHaveAccessibleName('Thursday, June 13, 2024')
  await expect(marked.locator('[aria-hidden="true"]')).toHaveCount(1)
  await expect(plain.locator('[aria-hidden="true"]')).toHaveCount(0)
  await expect(marked).toHaveAttribute('aria-selected', 'true')
  await expect(status).toHaveText('Fri, Jun 14: Copy freeze, Beta build.')

  // Roving focus starts on the selected day; arrow keys move real focus.
  await marked.focus()
  await page.keyboard.press('ArrowLeft')
  await expectVisibleFocus(plain)
  await page.keyboard.press('Enter')
  await expect(plain).toHaveAttribute('aria-selected', 'true')
  await expect(status).toHaveText('Thu, Jun 13: no deadlines.')

  await page.keyboard.press('ArrowDown')
  const nextWeek = cell(root, '2024-06-20')
  await expectVisibleFocus(nextWeek)
  await page.keyboard.press('ArrowRight')
  const releaseNotes = cell(root, '2024-06-21')
  await expectVisibleFocus(releaseNotes)
  await page.keyboard.press('Space')
  await expect(status).toHaveText('Fri, Jun 21: Release notes.')
}

test.describe('docs Calendar guide', () => {
  test('leads with themed range and locale examples, moves headless samples to Advanced, and keeps anchors', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/calendar.html`)

      const ids = await page
        .locator('.vp-doc [data-example-id]')
        .evaluateAll((elements) =>
          elements.map((element) => [
            element.getAttribute('data-example-id'),
            element.getAttribute('data-example-layer'),
          ]),
        )
      expect(ids).toEqual([
        ['calendar/themed', 'themed'],
        ['calendar/month-year', 'themed'],
        [RANGE_ID, 'themed'],
        ['calendar/two-months', 'themed'],
        ['calendar/multiple', 'themed'],
        [LOCALE_ID, 'themed'],
        [CELL_ID, 'themed'],
        ...HEADLESS_IDS.map((id) => [id, 'headless']),
      ])

      const afterAdvanced = await page.evaluate((headless) => {
        const advanced = document.getElementById(
          'advanced-headless-composition',
        )
        return headless.map((id) => {
          const example = document.querySelector(`[data-example-id="${id}"]`)
          return Boolean(
            advanced &&
            example &&
            advanced.compareDocumentPosition(example) &
              Node.DOCUMENT_POSITION_FOLLOWING,
          )
        })
      }, HEADLESS_IDS)
      expect(afterAdvanced).toEqual(HEADLESS_IDS.map(() => true))

      // Deep links from before the reorder still land on a section.
      for (const anchor of [
        'themed-use',
        'basic-use',
        'range-selection',
        'activation-events-and-controlled-empty',
        'controlled-month',
        'locale',
        'custom-day-cells',
        'advanced-headless-composition',
        'api',
        'accessibility',
      ]) {
        await expect(page.locator(`.vp-doc [id="${anchor}"]`)).toHaveCount(1)
      }
    } finally {
      await docs.close()
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    for (const { width, height } of [
      { width: 320, height: 900 },
      { width: 1280, height: 900 },
    ]) {
      test(`books a range, switches office locale, and marks custom day cells in ${mode} mode at ${String(width)}px`, async ({
        page,
      }) => {
        const docs = await startStaticServer('apps/docs/.vitepress/dist')
        try {
          await page.setViewportSize({ width, height })
          await openGuide(page, docs.url, mode)

          const range = preview(page, RANGE_ID)
          await range.scrollIntoViewIfNeeded()
          await walkStudioBooking(page, range)

          const locale = preview(page, LOCALE_ID)
          await locale.scrollIntoViewIfNeeded()
          await walkOfficeLocale(locale)

          const cells = preview(page, CELL_ID)
          await cells.scrollIntoViewIfNeeded()
          await walkDeadlines(page, cells)

          // The month grid fits the phone width without page overflow.
          const pageOverflow = await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          )
          expect(pageOverflow).toBeLessThanOrEqual(1)
          for (const root of [range, locale, cells]) {
            const [grid, frame] = await Promise.all([
              root.getByRole('grid').boundingBox(),
              root.boundingBox(),
            ])
            expect(grid).not.toBeNull()
            expect(frame).not.toBeNull()
            if (grid && frame) {
              expect(grid.x + grid.width).toBeLessThanOrEqual(
                frame.x + frame.width + 1,
              )
            }
          }

          for (const id of [RANGE_ID, LOCALE_ID, CELL_ID]) {
            const results = await new AxeBuilder({ page })
              .include(
                `[data-example-id="${id}"] [data-testid="ghost-example-preview"]`,
              )
              .analyze()
            expect(results.violations).toEqual([])
          }
        } finally {
          await docs.close()
        }
      })
    }
  }

  test('the standalone playground host runs the same booking and locale flows', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.setViewportSize({ width: 320, height: 900 })
      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(RANGE_ID)}`,
      )
      await walkStudioBooking(page, page.getByTestId('ghost-example-preview'))

      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(LOCALE_ID)}`,
      )
      await walkOfficeLocale(page.getByTestId('ghost-example-preview'))

      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(CELL_ID)}`,
      )
      await walkDeadlines(page, page.getByTestId('ghost-example-preview'))
    } finally {
      await playground.close()
    }
  })

  test('the source disclosures teach the themed range and locale examples', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/calendar.html`)

      await openExampleSource(page, RANGE_ID)
      const range = exampleSourceBlock(page, RANGE_ID)
      await expect(range).toBeVisible()
      await expect(range).toContainText("from '@ghostvue/themes'")
      await expect(range).toContainText('selection-mode="range"')
      await expect(range).toContainText(':is-date-disabled="isBooked"')
      await expect(range).toContainText('@select="onSelect"')
      await expect(range).not.toContainText('@ghostvue/vue')

      await openExampleSource(page, LOCALE_ID)
      const locale = exampleSourceBlock(page, LOCALE_ID)
      await expect(locale).toBeVisible()
      await expect(locale).toContainText("from '@ghostvue/themes'")
      await expect(locale).toContainText(':locale="office.locale"')
      await expect(locale).toContainText(
        ':week-starts-on="office.weekStartsOn"',
      )
      await expect(locale).not.toContainText('@ghostvue/vue')

      await openExampleSource(page, CELL_ID)
      const cells = exampleSourceBlock(page, CELL_ID)
      await expect(cells).toBeVisible()
      await expect(cells).toContainText("from '@ghostvue/themes'")
      await expect(cells).toContainText('#cell="{ date }"')
      await expect(cells).toContainText('date.day')
      await expect(cells).not.toContainText('formattedDate')
      await expect(cells).not.toContainText('@ghostvue/vue')
    } finally {
      await docs.close()
    }
  })
})
