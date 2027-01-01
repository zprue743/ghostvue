import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { waitForAnimationsToSettle } from '../support/animations'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Date and time inputs in one frame with their button
 * (docs/components/input-group-spec.md#picker-frame-amendment), and a range as
 * one band (docs/components/calendar-spec.md#range-band-amendment). The fixture
 * is apps/playground/date-fields.html. Heights are in control-sizes.spec.ts.
 */

async function openFixture(
  page: Page,
  playgroundUrl: string,
  query: Record<string, string> = {},
) {
  const url = new URL('/date-fields.html', playgroundUrl)
  url.search = new URLSearchParams(query).toString()
  await page.goto(url.href)
  await expect(page.getByTestId('fields')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

const box = (locator: Locator) =>
  locator.evaluate((node) => {
    const { top, right, bottom, left } = node.getBoundingClientRect()
    return { top, right, bottom, left }
  })

const hasRing = (locator: Locator) =>
  locator.evaluate((node) => getComputedStyle(node).outlineStyle !== 'none')

const examples = [
  'date-picker/themed',
  'date-picker/form',
  'date-picker/full-width',
  'date-picker/presets',
  'date-picker/validation',
  'date-picker/rtl',
  'date-time-picker/meeting',
  'time-picker/basic',
] as const

for (const width of [320, 375]) {
  test(`the button stays on the line of its input at ${String(width)}px`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const id of examples) {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      const buttons = preview.locator(
        '.ghost-date-picker-trigger, .ghost-time-picker-trigger',
      )
      expect(await buttons.count(), id).toBeGreaterThan(0)
      for (const button of await buttons.all()) {
        const frame = await box(button.locator('..'))
        const input = await box(button.locator('..').locator('input'))
        const trigger = await box(button)
        expect(trigger.top, id).toBeLessThanOrEqual(input.top)
        expect(trigger.bottom, id).toBeGreaterThanOrEqual(input.bottom)
        expect(frame.right - frame.left, id).toBeLessThanOrEqual(width)
        // Beside the input and inside the frame, on either side.
        expect(
          trigger.left >= input.right - 0.5 ||
            trigger.right <= input.left + 0.5,
          id,
        ).toBe(true)
        expect(trigger.left, id).toBeGreaterThanOrEqual(frame.left - 0.5)
        expect(trigger.right, id).toBeLessThanOrEqual(frame.right + 0.5)
      }
    }
  })
}

test('one ring shows, on the frame or on the button @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await openFixture(page, playgroundUrl)
  const input = page.getByRole('textbox', { name: 'Date plain' })
  const frame = input.locator('..')
  const button = frame.getByRole('button')

  await input.focus()
  expect(await hasRing(frame)).toBe(true)
  expect(await hasRing(input)).toBe(false)
  expect(await hasRing(button)).toBe(false)

  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()
  expect(await hasRing(button)).toBe(true)
  await expect.poll(() => hasRing(frame)).toBe(false)
  expect(await hasRing(input)).toBe(false)
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(`the button opens the popup at the edge of the frame in ${dir}`, async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, { dir })
    for (const [role, kind] of [
      ['textbox', 'date'],
      ['combobox', 'time'],
    ] as const) {
      const input = page.getByRole(role, {
        name: new RegExp(`${kind} plain`, 'i'),
      })
      const frame = input.locator('..')
      const button = frame.getByRole('button')
      await button.click()
      const popup = page.locator('[data-placement]')
      await expect(popup).toHaveCount(1)
      await expect(button).toHaveAttribute('aria-expanded', 'true')
      await waitForAnimationsToSettle(page, '[data-placement]')
      const from = await box(frame)
      const to = await box(popup)
      expect(to.top - from.bottom).toBeCloseTo(6, 0)
      const side = dir === 'rtl' ? 'right' : 'left'
      expect(Math.abs(to[side] - from[side])).toBeLessThan(1.5)
      await page.keyboard.press('Escape')
      await expect(popup).toBeHidden()
      await expect(kind === 'date' ? button : input).toBeFocused()
    }
  })
}

test('the name, hint and error of the field reach the input', async ({
  page,
  playgroundUrl,
}) => {
  await openFixture(page, playgroundUrl)
  const date = page.getByRole('textbox', { name: 'Date invalid' })
  await expect(date).toHaveAccessibleDescription(/Hint invalid.*Error invalid/)
  await expect(date).toHaveAttribute('aria-invalid', 'true')
  const time = page.getByRole('combobox', { name: 'Time invalid' })
  await expect(time).toHaveAccessibleDescription(
    /Hint time invalid.*Error time invalid/,
  )
  await expect(date.locator('..')).not.toHaveAttribute('aria-describedby')
  await expect(
    page.getByRole('textbox', { name: 'Date disabled' }),
  ).toBeDisabled()
  await expect(
    page.getByRole('button', { name: 'Choose disabled date' }),
  ).toBeDisabled()
  await expectNoAxeViolations(page)
})

test('a button with text uses the font of the theme', async ({
  page,
  playgroundUrl,
}) => {
  await openFixture(page, playgroundUrl)
  const font = (locator: Locator) =>
    locator.evaluate((node) => {
      const { fontFamily, fontSize } = getComputedStyle(node)
      return { fontFamily, fontSize }
    })
  expect(await font(page.getByTestId('text-trigger'))).toEqual(
    await font(page.getByRole('textbox', { name: 'Date alone' })),
  )
})

test('a button has room beside its text, and its icon grows with the text', async ({
  page,
  playgroundUrl,
}) => {
  await openFixture(page, playgroundUrl)
  const padding = (locator: Locator) =>
    locator.evaluate((node) => getComputedStyle(node).paddingInline)
  // The inputs have the side padding of every control of their size.
  for (const [id, input] of [
    ['text-trigger', page.getByRole('textbox', { name: 'Date alone' })],
    ['text-time-trigger', page.getByRole('combobox', { name: 'Time alone' })],
  ] as const)
    expect(await padding(page.getByTestId(id)), id).toBe(await padding(input))

  const parts = (name: string) =>
    page.getByRole('button', { name, exact: true }).evaluate((node) => {
      const button = node.getBoundingClientRect()
      const icon = node.querySelector('svg')?.getBoundingClientRect()
      return {
        button: [button.width, button.height],
        icon: [icon?.width, icon?.height],
      }
    })
  for (const name of ['Choose lone date', 'Choose lone time'])
    expect(await parts(name), name).toEqual({
      button: [36, 36],
      icon: [16, 16],
    })
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  for (const name of ['Choose lone date', 'Choose lone time'])
    expect(await parts(name), name).toEqual({
      button: [72, 72],
      icon: [32, 32],
    })
})

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('the button is at least 44px in each direction', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl)
    for (const name of ['Choose plain date', 'Choose plain time']) {
      const size = await box(page.getByRole('button', { name }))
      expect(size.right - size.left).toBeGreaterThanOrEqual(44)
      expect(size.bottom - size.top).toBeGreaterThanOrEqual(44)
    }
  })
})

/**
 * What a screenshot shows along each week, near the upper edge of its days: the
 * days in the range, the pixels between the first and the last of them that
 * have the color of the page, and whether the band goes on beside them. Boxes
 * would not do, because a day has a box of its own where nothing is painted.
 */
async function paintedRuns(calendar: Locator) {
  await calendar.scrollIntoViewIfNeeded()
  const picture = (await calendar.screenshot()).toString('base64')
  return calendar.evaluate(async (element, data) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No canvas')
    context.drawImage(image, 0, 0)
    const frame = element.getBoundingClientRect()
    const scale = image.width / Math.ceil(frame.width)
    const colorsAt = (from: number, to: number, y: number) => {
      // The calendar can end with the week: nothing is painted outside it.
      const x = Math.max(0, Math.round((from - frame.left) * scale))
      const end = Math.min(image.width, Math.round((to - frame.left) * scale))
      const width = end - x
      if (width <= 0) return []
      const line = Math.round((y - frame.top) * scale)
      const { data: rgba } = context.getImageData(x, line, width, 1)
      return Array.from({ length: width }, (_, index) =>
        rgba.slice(index * 4, index * 4 + 3).join(),
      )
    }
    // The corner of the calendar.
    const [empty] = colorsAt(frame.left + 6, frame.left + 7, frame.top + 6)
    return [...element.querySelectorAll('.ghost-calendar-week')].map((week) => {
      const boxes = [...week.children]
        .filter(
          (day) =>
            day.getAttribute('data-state') !== 'none' &&
            !day.hasAttribute('data-outside-month'),
        )
        .map((day) => day.getBoundingClientRect())
      if (boxes.length === 0) return null
      const { top } = week.getBoundingClientRect()
      const start = Math.min(...boxes.map(({ left }) => left))
      const end = Math.max(...boxes.map(({ right }) => right))
      return {
        days: boxes.length,
        gaps: colorsAt(start + 4, end - 4, top + 4).filter(
          (color) => color === empty,
        ).length,
        beyond: [
          ...colorsAt(start - 2.5, start - 1.5, top + 4),
          ...colorsAt(end + 1.5, end + 2.5, top + 4),
        ].some((color) => color !== empty),
      }
    })
  }, picture)
}

for (const scale of [1, 2]) {
  test.describe(`on a screen with ${String(scale)} pixels per px`, () => {
    test.use({ deviceScaleFactor: scale })

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`a range is one band per week in ${dir} @cross-browser`, async ({
        page,
        playgroundUrl,
      }) => {
        await openFixture(page, playgroundUrl, { dir })
        for (const density of ['compact', 'comfortable', 'spacious']) {
          await page.evaluate((value) => {
            document.body.dataset['ghostDensity'] = value
          }, density)
          for (const name of ['narrow', 'wide']) {
            const label = `${density} ${name}`
            const weeks = await paintedRuns(page.getByTestId(name))
            expect(
              weeks.map((week) => week?.days ?? 0),
              label,
            ).toEqual([3, 7, 7, 3, 0])
            for (const week of weeks) {
              if (!week) continue
              expect(week.gaps, label).toBe(0)
              // Without a gap between the days of a week, the next day starts here.
              if (density !== 'compact') expect(week.beyond, label).toBe(false)
            }
          }
          // November only, although the range starts and ends in other months.
          const weeks = await paintedRuns(page.getByTestId('months'))
          expect(weeks.map((week) => week?.days ?? 0)).toEqual([7, 7, 7, 7, 2])
          expect(weeks.map((week) => week?.gaps ?? 0)).toEqual([0, 0, 0, 0, 0])
          if (density !== 'compact') expect(weeks[4]?.beyond).toBe(false)
        }
      })
    }
  })
}

test('a range does not change the size of the calendar or its days', async ({
  page,
  playgroundUrl,
}) => {
  await openFixture(page, playgroundUrl)
  const size = async (name: string, state: string) => {
    const { width, height } = (await page
      .getByTestId(name)
      .locator(state)
      .first()
      .boundingBox()) ?? { width: 0, height: 0 }
    return { width, height }
  }
  const grid = '.ghost-calendar-grid'
  expect(await size('months', grid)).toEqual(await size('single', grid))
  expect(await size('months', '[data-state="range-middle"]')).toEqual(
    await size('single', '[data-state="none"]'),
  )
})

test('the close button keeps its name and draws its cross', async ({
  page,
  playgroundUrl,
}) => {
  await openFixture(page, playgroundUrl)
  await page.getByRole('button', { name: 'Choose plain date' }).click()
  const close = page.getByRole('button', { name: 'Close date picker' })
  await expect(close).toBeVisible()
  await expect(close.getByText('×')).toBeHidden()
  await close.click()
  await expect(page.locator('[data-placement]')).toBeHidden()
})

for (const [name, query, forced] of [
  ['light', {}, false],
  ['dark', { mode: 'dark' }, false],
  ['rtl', { dir: 'rtl' }, false],
  ['forced-colors', {}, true],
] as const) {
  test(`date fields and ranges look right, ${name} @visual`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 640, height: 900 })
    if (forced) await page.emulateMedia({ forcedColors: 'active' })
    await openFixture(page, playgroundUrl, query)
    // Focused, inside the band.
    await page
      .getByTestId('narrow')
      .locator('[data-ghost-calendar-date="2026-11-12"]')
      .focus()
    await page.keyboard.press('ArrowRight')
    await expect(page).toHaveScreenshot(`date-fields-${name}.png`, {
      fullPage: true,
    })
  })
}
