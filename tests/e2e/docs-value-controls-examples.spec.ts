import { expect, test, type Locator, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The NumberInput, Slider and Progress guides teach their ordinary states with
 * themed examples (#450): reaching a numeric bound, moving a range from the
 * keyboard, and switching a bar between indeterminate and determinate. Each
 * walk asserts the accessible value the control exposes, not only the visible
 * readout, in the built guide at phone and desktop widths in both color modes
 * and in the standalone playground host.
 */

const BOOKING_ID = 'number-input/workshop-booking'
const PRICE_ID = 'slider/price-filter'
const EXPORT_ID = 'progress/report-export'

interface Guide {
  slug: string
  id: string
  order: [string, 'themed' | 'headless'][]
  headless: string[]
  anchors: string[]
  walk: (page: Page, root: Locator) => Promise<void>
}

/** Seats stop at 6 and session length at 180 minutes, with the reason in words. */
async function walkBooking(page: Page, root: Locator) {
  const seats = root.getByRole('spinbutton', { name: 'Seats' })
  const addSeat = root.getByRole('button', { name: 'Add a seat' })
  const status = root.getByRole('status')
  await expect(seats).toHaveAttribute('aria-valuemin', '1')
  await expect(seats).toHaveAttribute('aria-valuemax', '6')
  await expect(seats).toHaveAttribute('aria-valuenow', '2')
  await expect(addSeat).toBeEnabled()
  await expect(status).toHaveText('')

  await seats.focus()
  await expect(seats).toBeFocused()
  await page.keyboard.press('End')
  await expect(seats).toHaveAttribute('aria-valuenow', '6')
  await expect(addSeat).toBeDisabled()
  await expect(status).toHaveText(
    'Limit reached: a booking holds up to 6 seats.',
  )
  // The bound holds: another step up changes nothing.
  await page.keyboard.press('ArrowUp')
  await expect(seats).toHaveAttribute('aria-valuenow', '6')
  await expect(seats).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(seats).toHaveAttribute('aria-valuenow', '5')
  await expect(addSeat).toBeEnabled()
  await expect(status).toHaveText('')

  const length = root.getByRole('spinbutton', { name: 'Session length' })
  await expect(length).toHaveAttribute('aria-valuetext', '90 minutes')
  await expect(length).toHaveValue('90 minutes')
  await length.focus()
  await page.keyboard.press('ArrowUp')
  await expect(length).toHaveAttribute('aria-valuetext', '120 minutes')
  await page.keyboard.press('End')
  await expect(length).toHaveAttribute('aria-valuenow', '180')
  await expect(length).toHaveAttribute('aria-valuetext', '180 minutes')
  await expect(length).toHaveValue('180 minutes')
  await expect(
    root.getByRole('button', { name: 'Lengthen session' }),
  ).toBeDisabled()
  await expect(status).toHaveText('Limit reached: sessions run up to 3 hours.')
  await expect(root.getByText('$450')).toBeVisible()
}

/** Each thumb moves from the keyboard and stays inside the other's bound. */
async function walkPriceFilter(page: Page, root: Locator) {
  const low = root.getByRole('slider', { name: 'Nightly price (USD) minimum' })
  const high = root.getByRole('slider', { name: 'Nightly price (USD) maximum' })
  const count = root.getByRole('status')
  await expect(low).toHaveAttribute('aria-valuenow', '80')
  await expect(low).toHaveAttribute('aria-valuemin', '40')
  await expect(low).toHaveAttribute('aria-valuemax', '240')
  await expect(high).toHaveAttribute('aria-valuenow', '240')
  await expect(high).toHaveAttribute('aria-valuemin', '80')
  await expect(high).toHaveAttribute('aria-valuemax', '400')
  await expect(count).toHaveText('5 of 8 stays match')

  await low.focus()
  await expect(low).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(low).toHaveAttribute('aria-valuenow', '100')
  await expect(high).toHaveAttribute('aria-valuemin', '100')
  await expect(count).toHaveText('4 of 8 stays match')

  await page.keyboard.press('Tab')
  await expect(high).toBeFocused()
  await page.keyboard.press('End')
  await expect(high).toHaveAttribute('aria-valuenow', '400')
  await expect(low).toHaveAttribute('aria-valuemax', '400')
  await expect(root.getByText('$100 – $400 per night')).toBeVisible()
  await expect(count).toHaveText('6 of 8 stays match')

  // The low thumb cannot pass the high one.
  await page.keyboard.press('Shift+Tab')
  await expect(low).toBeFocused()
  await page.keyboard.press('End')
  await expect(low).toHaveAttribute('aria-valuenow', '400')
  await expect(count).toHaveText('0 of 8 stays match')

  const anyPrice = root.getByRole('button', { name: 'Any price' })
  await anyPrice.click()
  await expect(low).toHaveAttribute('aria-valuenow', '40')
  await expect(high).toHaveAttribute('aria-valuenow', '400')
  await expect(count).toHaveText('8 of 8 stays match')
}

/** Indeterminate while counting, determinate with row text, then back. */
async function walkExport(page: Page, root: Locator) {
  const bar = root.getByRole('progressbar', {
    name: 'Exporting billing-2026-11.csv',
  })
  const status = root.getByRole('status')
  const action = root.getByRole('button')
  await expect(action).toHaveCount(1)

  await expect(bar).toHaveAttribute('data-state', 'indeterminate')
  await expect(bar).not.toHaveAttribute('aria-valuenow')
  await expect(bar).not.toHaveAttribute('aria-valuetext')
  await expect(status).toHaveText('Counting rows…')
  await expect(action).toHaveText('Finish counting')

  await action.focus()
  await page.keyboard.press('Enter')
  await expect(bar).not.toHaveAttribute('data-state')
  await expect(bar).toHaveAttribute('aria-valuenow', '0')
  await expect(bar).toHaveAttribute('aria-valuemax', '960')
  await expect(bar).toHaveAttribute('aria-valuetext', '0 of 960 rows')
  await expect(action).toHaveText('Export next batch')

  await page.keyboard.press('Enter')
  await expect(bar).toHaveAttribute('aria-valuenow', '240')
  await expect(bar).toHaveAttribute('aria-valuetext', '240 of 960 rows')
  await expect(status).toHaveText('240 of 960 rows')
  await expect(bar.locator('[data-part="indicator"]')).toHaveAttribute(
    'style',
    /inline-size: 25%/,
  )

  for (let batch = 0; batch < 3; batch += 1) await page.keyboard.press('Enter')
  await expect(bar).toHaveAttribute('aria-valuenow', '960')
  await expect(bar).toHaveAttribute('aria-valuetext', '960 of 960 rows')
  await expect(status).toHaveText('Export ready: 960 of 960 rows')
  await expect(action).toHaveText('Start new export')

  await page.keyboard.press('Enter')
  await expect(bar).toHaveAttribute('data-state', 'indeterminate')
  await expect(bar).not.toHaveAttribute('aria-valuenow')
  await expect(bar).not.toHaveAttribute('aria-valuetext')
  await expect(status).toHaveText('Counting rows…')
  // One button walks every phase, so focus never falls to the page.
  await expect(action).toBeFocused()
}

const guides: Guide[] = [
  {
    slug: 'number-input',
    id: BOOKING_ID,
    order: [
      ['number-input/order-limits', 'themed'],
      [BOOKING_ID, 'themed'],
      ['number-input/stock-order', 'themed'],
      ['number-input/themed', 'themed'],
      ['number-input/basic', 'headless'],
      ['number-input/bounds', 'headless'],
      ['number-input/field', 'headless'],
      ['number-input/ref', 'headless'],
    ],
    headless: [
      'number-input/basic',
      'number-input/bounds',
      'number-input/field',
      'number-input/ref',
    ],
    anchors: [
      'basic-use',
      'api',
      'locale-and-format-parsing-contract',
      'bounds-and-clamping',
      'ghostfield',
      'themed-use',
      'component-refs',
      'accessibility',
      'styling-hooks',
      'advanced-headless-composition',
    ],
    walk: walkBooking,
  },
  {
    slug: 'slider',
    id: PRICE_ID,
    order: [
      ['slider/audio-mixer', 'themed'],
      [PRICE_ID, 'themed'],
      ['slider/vertical', 'themed'],
      ['slider/marks', 'themed'],
      ['slider/value-bubble', 'themed'],
      ['slider/basic', 'headless'],
      ['slider/range', 'headless'],
      ['slider/photo-compare', 'headless'],
    ],
    headless: ['slider/basic', 'slider/range', 'slider/photo-compare'],
    anchors: [
      'basic-use',
      'range-mode',
      'themed-vertical',
      'api',
      'template-ref',
      'accessibility',
      'value-text',
      'commit',
      'marks',
      'advanced-headless-composition',
      'use-ghost-slider',
    ],
    walk: walkPriceFilter,
  },
  {
    slug: 'progress',
    id: EXPORT_ID,
    order: [
      ['progress/upload-queue', 'themed'],
      [EXPORT_ID, 'themed'],
      ['progress/themed', 'themed'],
      ['progress/status-tones', 'themed'],
      ['progress/active', 'themed'],
      ['progress/ring', 'themed'],
      ['progress/basic', 'headless'],
      ['progress/composable', 'headless'],
      ['progress/indeterminate', 'headless'],
      ['progress/value-text', 'headless'],
    ],
    headless: [
      'progress/basic',
      'progress/composable',
      'progress/indeterminate',
      'progress/value-text',
    ],
    anchors: [
      'artifact-upload-queue',
      'basic-use',
      'api',
      'indeterminate-fallback',
      'custom-value-text',
      'themed-use',
      'active-motion',
      'progress-vs-spinner-vs-skeleton',
      'styling',
      'accessibility-and-environment-behavior',
      'advanced-headless-composition',
    ],
    walk: walkExport,
  },
]

function previewOf(page: Page, id: string): Locator {
  return page.locator(
    `[data-example-id="${id}"] [data-testid="ghost-example-preview"]`,
  )
}

test.describe('docs NumberInput, Slider and Progress guides', () => {
  for (const guide of guides) {
    test(`${guide.slug} leads with themed examples, moves headless samples to Advanced, and keeps anchors`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.goto(`${docs.url}/components/${guide.slug}.html`)
        const ids = await page
          .locator('.vp-doc [data-example-id]')
          .evaluateAll((elements) =>
            elements.map((element) => [
              element.getAttribute('data-example-id'),
              element.getAttribute('data-example-layer'),
            ]),
          )
        expect(ids).toEqual(guide.order)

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
        }, guide.headless)
        expect(afterAdvanced).toEqual(guide.headless.map(() => true))

        for (const anchor of guide.anchors) {
          await expect(
            page.locator(`.vp-doc [id="${anchor}"]`),
            anchor,
          ).toHaveCount(1)
        }
      } finally {
        await docs.close()
      }
    })

    for (const mode of ['light', 'dark'] as const) {
      for (const { width, height } of [
        { width: 320, height: 800 },
        { width: 1280, height: 900 },
      ]) {
        test(`${guide.id} works from the keyboard in ${mode} mode at ${String(width)}px`, async ({
          page,
        }) => {
          const docs = await startStaticServer('apps/docs/.vitepress/dist')
          try {
            await page.setViewportSize({ width, height })
            await page.addInitScript((appearance) => {
              localStorage.setItem('vitepress-theme-appearance', appearance)
            }, mode)
            await page.goto(`${docs.url}/components/${guide.slug}.html`)
            await expect(page.locator('html')).toHaveAttribute(
              'data-ghost-mode',
              mode,
            )
            const preview = previewOf(page, guide.id)
            await preview.scrollIntoViewIfNeeded()
            // Static pages hydrate after load; key presses before that are lost.
            await page.waitForFunction(() =>
              Boolean(
                (
                  document.querySelector('#app') as {
                    __vue_app__?: unknown
                  } | null
                )?.__vue_app__,
              ),
            )

            const results = await new AxeBuilder({ page })
              .include(
                `[data-example-id="${guide.id}"] [data-testid="ghost-example-preview"]`,
              )
              .analyze()
            expect(results.violations).toEqual([])

            await guide.walk(page, preview)

            const pageOverflow = await page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            )
            expect(pageOverflow).toBeLessThanOrEqual(1)
          } finally {
            await docs.close()
          }
        })
      }
    }

    test(`the standalone playground host runs ${guide.id}`, async ({
      page,
    }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await page.setViewportSize({ width: 320, height: 800 })
        await page.goto(
          `${playground.url}/examples.html?id=${encodeURIComponent(guide.id)}`,
        )
        await guide.walk(page, page.getByTestId('ghost-example-preview'))
      } finally {
        await playground.close()
      }
    })
  }

  test('the source disclosures teach the themed controls they render', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      const expectations = [
        {
          slug: 'number-input',
          id: BOOKING_ID,
          text: [
            ':max="MAX_SEATS"',
            "unit: 'minute'",
            'increment-label="Add a seat"',
          ],
        },
        {
          slug: 'slider',
          id: PRICE_ID,
          text: ['range', 'aria-labelledby="price-filter-label"'],
        },
        {
          slug: 'progress',
          id: EXPORT_ID,
          text: ['v-bind="progress"', '{ value: null }', 'valueText:'],
        },
      ]
      for (const { slug, id, text } of expectations) {
        await page.goto(`${docs.url}/components/${slug}.html`)
        await openExampleSource(page, id)
        const source = exampleSourceBlock(page, id)
        await expect(source).toBeVisible()
        await expect(source).toContainText("from '@ghostvue/themes'")
        await expect(source).not.toContainText('@ghostvue/vue')
        for (const snippet of text) await expect(source).toContainText(snippet)
      }
    } finally {
      await docs.close()
    }
  })
})
