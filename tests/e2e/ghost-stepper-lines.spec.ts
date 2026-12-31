import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support'

/*
 * The lines and the finished steps of a themed stepper: the table in
 * docs/components/stepper-spec.md#connected-steps-amendment.
 */

const densities = ['compact', 'comfortable', 'spacious'] as const
const sizes = ['sm', 'md', 'lg'] as const

/** At most 4px between a line and a circle, with room for rounding. */
const MAX_GAP = 4.05

interface Line {
  /** From the circle, or the visible label after it, to the line. */
  before: number
  /** From the line to the next circle. */
  after: number
  length: number
  /** How far the line is off the middle of its two circles. */
  offset: number
}

async function openLines(
  page: Page,
  playgroundUrl: string,
  dir: 'ltr' | 'rtl' = 'ltr',
): Promise<void> {
  await page.goto(new URL(`/stepper-lines.html?dir=${dir}`, playgroundUrl).href)
  await expect(page.getByTestId('states')).toBeVisible()
}

function measure(page: Page, name: string): Promise<Line[]> {
  return page
    .getByRole('navigation', { name, exact: true })
    .evaluate((stepper) => {
      const part = (root: Element | undefined, value: string) => {
        const found = root?.querySelector(`[data-part="${value}"]`)
        if (!found) throw new Error(`No ${value}`)
        return found.getBoundingClientRect()
      }
      const items = [...stepper.querySelectorAll('[data-part="item"]')]
      const vertical = stepper.getAttribute('data-orientation') === 'vertical'
      const rtl = getComputedStyle(stepper).direction === 'rtl'
      return items.slice(0, -1).map((item, index) => {
        const circle = part(item, 'indicator')
        const next = part(items[index + 1], 'indicator')
        const line = part(item, 'separator')
        if (vertical) {
          return {
            before: line.top - circle.bottom,
            after: next.top - line.bottom,
            length: line.height,
            offset: line.left + line.width / 2 - circle.left - circle.width / 2,
          }
        }
        const label = part(item, 'label')
        // A label that is clipped is one pixel wide.
        const from = label.width > 1 ? label : circle
        return {
          before: rtl ? from.left - line.right : line.left - from.right,
          after: rtl ? line.left - next.right : next.left - line.right,
          length: line.width,
          offset: line.top + line.height / 2 - circle.top - circle.height / 2,
        }
      })
    })
}

async function expectConnected(page: Page): Promise<void> {
  for (const density of densities) {
    for (const size of sizes) {
      for (const layout of ['plain', 'described', 'narrow']) {
        const name = `${density} ${size} ${layout}`
        const lines = await measure(page, name)
        expect(lines, name).toHaveLength(3)
        for (const [index, line] of lines.entries()) {
          // In a row, the label of the current step is between circle and line.
          const afterLabel = layout === 'narrow' && index === 2
          expect(line.before, `${name} before`).toBeGreaterThan(0)
          expect(line.before, `${name} before`).toBeLessThanOrEqual(
            afterLabel ? 10 : MAX_GAP,
          )
          expect(line.after, `${name} after`).toBeGreaterThan(0)
          expect(line.after, `${name} after`).toBeLessThanOrEqual(MAX_GAP)
          expect(line.length, `${name} length`).toBeGreaterThanOrEqual(8)
          expect(Math.abs(line.offset), `${name} offset`).toBeLessThan(0.6)
        }
      }
    }
  }
}

test.describe('Themed stepper lines @component:GhostStepper', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(
      `${dir}: every line runs from circle to circle, at each size and density`,
      { tag: '@cross-browser' },
      async ({ page, playgroundUrl }) => {
        await openLines(page, playgroundUrl, dir)
        await expectConnected(page)
        // The label of the current step has more than one line.
        for (const line of await measure(page, 'wrapped narrow')) {
          expect(Math.abs(line.offset)).toBeLessThan(0.6)
        }
      },
    )
  }

  test('a finished step has a drawn check and keeps its spoken text', async ({
    page,
    playgroundUrl,
  }) => {
    await openLines(page, playgroundUrl)
    const states = page.getByRole('navigation', { name: 'States' })
    await expect(states.locator('.ghost-stepper-check')).toHaveCount(2)
    await expect(
      states.getByRole('button', { name: /Finished ?, Completed$/ }),
    ).toHaveCount(1)
  })
})

test.describe('Themed stepper lines on a touch screen @component:GhostStepper', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('every line runs from circle to circle', async ({
    page,
    playgroundUrl,
  }) => {
    await openLines(page, playgroundUrl)
    await expectConnected(page)
  })
})

test.describe('Themed stepper pictures', { tag: '@visual' }, () => {
  for (const look of ['light', 'dark', 'forced'] as const) {
    test(`${look}: every state of a step`, async ({ page, playgroundUrl }) => {
      await page.emulateMedia({
        reducedMotion: 'reduce',
        forcedColors: look === 'forced' ? 'active' : 'none',
      })
      await openLines(page, playgroundUrl)
      await page.evaluate(
        (mode) => {
          document.documentElement.dataset['ghostMode'] = mode
        },
        look === 'dark' ? 'dark' : 'light',
      )
      await expect(page.getByTestId('states')).toHaveScreenshot(
        `stepper-states-${look}.png`,
      )
    })
  }
})
