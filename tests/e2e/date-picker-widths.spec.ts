import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Width of the themed date picker at each size (date-picker spec, "Size and
 * width"): a date is never cut off, and `block` fills its container and leaves
 * the trigger its width.
 */
const densities = ['compact', 'comfortable', 'spacious'] as const
const sizes = ['sm', 'md', 'lg'] as const

async function gotoFixture(
  page: Page,
  playgroundUrl: string,
  dir: 'ltr' | 'rtl',
  density: string,
) {
  await page.goto(new URL('/date-picker-widths.html', playgroundUrl).href)
  await expect(page.getByTestId('lg')).toBeVisible()
  await page.evaluate(
    ({ dir, density }) => {
      document.documentElement.dir = dir
      document
        .querySelector('#app')
        ?.setAttribute('data-ghost-density', density)
      return document.fonts.ready
    },
    { dir, density },
  )
}

function defined<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Not rendered')
  return value
}

/** Boxes of the row and its controls, from the row's inline start. */
async function measure(row: Locator) {
  return row.evaluate((root) => {
    const outer = root.getBoundingClientRect()
    const rtl = getComputedStyle(root).direction === 'rtl'
    const box = (element: Element) => {
      const { left, right, top, bottom, width } =
        element.getBoundingClientRect()
      return {
        start: rtl ? outer.right - right : left - outer.left,
        end: rtl ? outer.right - left : right - outer.left,
        top,
        bottom,
        width,
      }
    }
    return {
      width: outer.width,
      inputs: [...root.querySelectorAll<HTMLInputElement>('input')]
        .filter((input) => input.type === 'text')
        .map((input) => ({
          ...box(input),
          cutOff: input.scrollWidth - input.clientWidth,
        })),
      triggers: [...root.querySelectorAll('button')].map((trigger) => ({
        ...box(trigger),
        minimum: parseFloat(getComputedStyle(trigger).minInlineSize),
      })),
    }
  })
}

for (const dir of ['ltr', 'rtl'] as const) {
  for (const density of densities) {
    test(`block date inputs fill their cell, ${dir} ${density}`, async ({
      page,
      playgroundUrl,
    }) => {
      await gotoFixture(page, playgroundUrl, dir, density)
      for (const size of sizes) {
        const cell = page.getByTestId(size)

        const alone = await measure(cell.getByTestId('alone'))
        expect(alone.inputs[0]?.width, size).toBeCloseTo(240, 0)

        for (const name of ['single', 'range-narrow', 'range-wide']) {
          const label = `${size} ${name}`
          const { width, inputs, triggers } = await measure(
            cell.getByTestId(name),
          )
          expect(width, label).toBe(name === 'range-wide' ? 480 : 240)
          expect(triggers, label).toHaveLength(1)
          const trigger = defined(triggers[0])
          const first = defined(inputs[0])
          expect(trigger.width, label).toBeCloseTo(trigger.minimum, 0)
          // The trigger ends the row, and the inputs reach from its start.
          expect(trigger.end, label).toBeCloseTo(width, 0)
          expect(first.start, label).toBeCloseTo(0, 0)
          for (const input of inputs) {
            expect(input.cutOff, label).toBeLessThanOrEqual(0)
            expect(input.end, label).toBeLessThanOrEqual(trigger.start + 0.5)
          }
          if (name === 'range-wide') {
            const second = defined(inputs[1])
            expect(second.top, label).toBeCloseTo(first.top, 0)
            expect(second.start, label).toBeGreaterThan(first.end)
          } else if (name === 'range-narrow') {
            const second = defined(inputs[1])
            expect(second.top, label).toBeGreaterThan(first.bottom)
            expect(second.width, label).toBeCloseTo(first.width, 0)
          }
        }

        // The error and the trigger stay in view, below and beside the input.
        const field = cell.getByTestId('field')
        const error = field.getByText('Choose a working day.')
        const errorBox = defined(await error.boundingBox())
        const { inputs, triggers } = await measure(field)
        expect(errorBox.height, size).toBeGreaterThan(0)
        expect(errorBox.y, size).toBeGreaterThanOrEqual(
          defined(inputs[0]).bottom,
        )
        expect(errorBox.y, size).toBeGreaterThanOrEqual(
          defined(triggers[0]).bottom,
        )
      }
    })
  }
}

test('a date and its placeholder are not cut off without block', async ({
  page,
  playgroundUrl,
}) => {
  for (const density of densities) {
    await gotoFixture(page, playgroundUrl, 'ltr', density)
    for (const size of sizes) {
      const input = page.getByTestId(size).getByLabel(`Plain ${size}`)
      const label = `${density} ${size}`
      expect(defined(await input.boundingBox()).width, label).toBeLessThan(200)
      // The placeholder's capitals are wider than the digits of a date.
      await input.fill('YYYY-MM-DD')
      const [measured] = (
        await measure(page.getByTestId(size).getByTestId('plain'))
      ).inputs
      expect(defined(measured).cutOff, label).toBeLessThanOrEqual(0)
    }
  }
})

test('the fixture passes axe', async ({ page, playgroundUrl }) => {
  await gotoFixture(page, playgroundUrl, 'ltr', 'comfortable')
  await expectNoAxeViolations(page)
})
