import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

const palettes = ['default', 'calm', 'vibrant', 'mono'] as const
const modes = ['light', 'dark'] as const
const states = ['rest', 'readonly', 'disabled', 'invalid'] as const

async function gotoStates(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${playgroundUrl}/field-states.html${query}`)
  await expect(page.locator('.tags-draft')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

function styles(
  locator: Locator,
  names: readonly string[],
): Promise<Record<string, string>> {
  return locator.evaluate(
    (element, properties) =>
      Object.fromEntries(
        properties.map((name) => [
          name,
          getComputedStyle(element).getPropertyValue(name),
        ]),
      ),
    names,
  )
}

const colors = ['background-color', 'border-top-color', 'color'] as const
const ring = [
  'outline-style',
  'outline-width',
  'outline-offset',
  'outline-color',
  'box-shadow',
] as const

/** Names of the parts of a tags input that draw an outline now. */
function rings(field: Locator): Promise<string[]> {
  return field.evaluate((root) =>
    [root, ...root.querySelectorAll<HTMLElement>('[data-part]')]
      .filter((part) => getComputedStyle(part).outlineStyle !== 'none')
      .map((part) => (part as HTMLElement).dataset['part'] ?? ''),
  )
}

async function box(locator: Locator) {
  const rect = await locator.boundingBox()
  if (!rect) throw new Error('Expected a rendered box')
  return rect
}

for (const palette of palettes) {
  for (const mode of modes) {
    test(`every field has the colors of an input in each state, ${palette} ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      await gotoStates(page, playgroundUrl, `?theme=${palette}&mode=${mode}`)
      const seen = new Set<string>()
      for (const state of states) {
        const section = page.getByTestId(state)
        const input = await styles(
          section.locator('[data-field=input]'),
          colors,
        )
        seen.add(JSON.stringify(input))
        for (const field of ['textarea', 'mention', 'date', 'time']) {
          expect(
            await styles(section.locator(`[data-field=${field}]`), colors),
            `${field} ${state}`,
          ).toEqual(input)
        }
        expect(
          await styles(page.locator(`.tags-${state}`), colors),
          `tags ${state}`,
        ).toEqual(input)
      }
      expect(seen.size).toBe(states.length)

      // A fieldset disables only the native controls, and hides the error.
      expect(await styles(page.locator('.tags-fieldset'), colors)).toEqual(
        await styles(page.locator('.tags-disabled'), colors),
      )
    })
  }
}

test('disabled fields look alike in forced colors', async ({
  page,
  playgroundUrl,
}) => {
  await gotoStates(page, playgroundUrl)
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  const input = await styles(
    page.getByTestId('disabled').locator('[data-field=input]'),
    colors,
  )
  for (const name of ['tags-disabled', 'tags-fieldset']) {
    expect(await styles(page.locator(`.${name}`), colors), name).toEqual(input)
  }
})

for (const forcedColors of ['none', 'active'] as const) {
  test(
    `a tags input shows one ring, that of an input, with forced colors ${forcedColors}`,
    { tag: forcedColors === 'none' ? '@cross-browser' : [] },
    async ({ page, playgroundUrl }) => {
      await gotoStates(page, playgroundUrl)
      await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' })
      for (const state of ['rest', 'readonly', 'invalid'] as const) {
        const input = page.getByTestId(state).locator('[data-field=input]')
        // A text field shows its ring however it got the focus.
        await input.focus()
        const expected = await styles(input, ring)
        expect(expected['outline-style']).toBe('solid')

        const field = page.locator(`.tags-${state}`)
        expect(await rings(field)).toEqual([])
        await field.getByRole('textbox').focus()
        expect(await rings(field), state).toEqual(['root'])
        expect(await styles(field, ring), state).toEqual(expected)
      }

      // From the text box to a remove button, the ring moves with the focus.
      const field = page.locator('.tags-rest')
      await field.getByRole('textbox').focus()
      await page.keyboard.press('Backspace')
      await expect(
        field.getByRole('button', { name: 'Remove urgent' }),
      ).toBeFocused()
      expect(await rings(field)).toEqual(['remove'])
      await expect(field).toHaveCSS(
        'box-shadow',
        (await styles(page.locator('.tags-disabled'), ['box-shadow']))[
          'box-shadow'
        ] ?? '',
      )
    },
  )
}

test('the ring goes around all rows of tags', async ({
  page,
  playgroundUrl,
}) => {
  await gotoStates(page, playgroundUrl)
  const field = page.locator('.tags-rows')
  await field.getByRole('textbox').focus()
  expect(await rings(field)).toEqual(['root'])

  const root = await box(field)
  const tags = await field.locator('[data-part=tag]').all()
  const rows = new Set<number>()
  for (const part of [...tags, field.getByRole('textbox')]) {
    const inner = await box(part)
    rows.add(Math.round(inner.y))
    expect(inner.x).toBeGreaterThanOrEqual(root.x)
    expect(inner.y).toBeGreaterThanOrEqual(root.y)
    expect(inner.x + inner.width).toBeLessThanOrEqual(root.x + root.width)
    expect(inner.y + inner.height).toBeLessThanOrEqual(root.y + root.height)
  }
  expect(rows.size).toBeGreaterThanOrEqual(3)
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(
    `a field that takes no tags does not ask for one, ${dir}`,
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      await gotoStates(page, playgroundUrl, `?dir=${dir}`)
      const hint = (name: string) =>
        page
          .locator(`.${name} > input[data-part=input]`)
          .evaluate((input) => getComputedStyle(input, '::placeholder').opacity)
      expect(await hint('tags-rest')).toBe('1')
      for (const name of [
        'tags-readonly',
        'tags-disabled',
        'tags-rows-readonly',
        'tags-none-readonly',
        'tags-fieldset',
      ]) {
        expect(await hint(name), name).toBe('0')
      }

      // The empty text box adds no row below the tags, or beside them.
      const rows = page.locator('.tags-rows-readonly')
      const root = await box(rows)
      const list = await box(rows.locator('[data-part=list]'))
      const above = list.y - root.y
      const below = root.y + root.height - (list.y + list.height)
      expect(Math.abs(above - below)).toBeLessThanOrEqual(1)
      expect(
        await rows.evaluate((element) => [
          element.scrollWidth - element.clientWidth,
          element.scrollHeight - element.clientHeight,
        ]),
      ).toEqual([0, 0])

      // Without tags the field is as tall as one that can be edited.
      const empty = await box(page.locator('.tags-none-readonly'))
      const input = await box(page.getByRole('textbox', { name: 'Input rest' }))
      expect(Math.abs(empty.height - input.height)).toBeLessThanOrEqual(1)

      // It still takes focus, and the field shows it.
      const entry = rows.getByRole('textbox')
      await entry.focus()
      await expect(entry).toBeFocused()
      expect(await rings(rows)).toEqual(['root'])
      await expectNoAxeViolations(page)
    },
  )
}

test('a read-only field still shows a draft after a full row of tags', async ({
  page,
  playgroundUrl,
}) => {
  await gotoStates(page, playgroundUrl)
  const field = page.locator('.tags-draft')
  const entry = field.getByRole('textbox')
  await entry.fill('unfinished')
  const before = await box(entry)
  await page.getByRole('button', { name: 'Lock the draft' }).click()
  await expect(entry).toHaveAttribute('readonly')
  await expect(entry).toHaveValue('unfinished')
  const after = await box(entry)
  expect(after.height).toBe(before.height)
  expect(
    await entry.evaluate((input) => input.scrollWidth - input.clientWidth),
  ).toBeLessThanOrEqual(0)
  expect(after.width).toBeGreaterThan(100)
})

for (const [name, query, forced] of [
  ['light', '', false],
  ['dark', '?mode=dark', false],
  ['forced-colors', '', true],
] as const) {
  test(`fields look alike in each state, ${name} @visual`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await gotoStates(page, playgroundUrl, query)
    if (forced) await page.emulateMedia({ forcedColors: 'active' })
    // The ring of one field and the hover of another, beside fields at rest.
    await page.getByRole('textbox', { name: 'Three rows' }).focus()
    await page.getByRole('textbox', { name: 'Textarea rest' }).hover()
    await expect(page).toHaveScreenshot(`field-states-${name}.png`, {
      fullPage: true,
    })
  })
}
