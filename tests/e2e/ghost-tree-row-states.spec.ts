import type { Locator } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * One sees which row is chosen, which is under the pointer and which has focus.
 * The fill of a chosen row is nearly the gray of the hover tint, so the bar at
 * its start is what tells them apart.
 */

/** What a person sees of a row, without its text. */
function lookOf(row: Locator) {
  return row.evaluate((element) => {
    const { backgroundColor, outlineStyle, outlineColor, outlineWidth } =
      getComputedStyle(element)
    const bar = getComputedStyle(element, '::before')
    return {
      fill: backgroundColor,
      outline:
        outlineStyle === 'none' ? null : `${outlineWidth} ${outlineColor}`,
      bar: bar.content === 'none' ? null : bar.backgroundColor,
    }
  })
}

for (const { mode, forcedColors } of [
  { mode: 'light', forcedColors: 'none' },
  { mode: 'dark', forcedColors: 'none' },
  { mode: 'light', forcedColors: 'active' },
  { mode: 'dark', forcedColors: 'active' },
] as const) {
  test(`chosen, hovered and focused rows look different in ${mode}, forced colors ${forcedColors}`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({
      colorScheme: mode,
      forcedColors,
      reducedMotion: 'reduce',
    })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'tree/themed',
      { mode },
    )
    const row = (value: string) =>
      preview.locator(
        `[data-ghost-tree-value="${value}"] > .ghost-tree-trigger`,
      )
    const chosen = row('components/tree')
    const other = row('components/button')

    const looks = {
      other: await lookOf(other),
      chosen: await lookOf(chosen),
      hover: await other.hover().then(() => lookOf(other)),
      chosenHover: await chosen.hover().then(() => lookOf(chosen)),
      chosenFocus: await (async () => {
        await page.mouse.move(0, 0)
        await preview.getByRole('button', { name: 'Right-to-left' }).focus()
        await page.keyboard.press('Tab')
        return lookOf(chosen)
      })(),
      focus: await page.keyboard.press('ArrowUp').then(() => lookOf(other)),
    }
    const seen = Object.values(looks).map((look) => JSON.stringify(look))
    expect(new Set(seen).size, JSON.stringify(looks, null, 2)).toBe(seen.length)
    expect(looks.other.bar).toBeNull()
    expect(looks.hover.bar).toBeNull()
    for (const look of [looks.chosen, looks.chosenHover, looks.chosenFocus]) {
      expect(look.bar).not.toBeNull()
      expect(look.bar).not.toBe(look.fill)
      // The ring or hairline of a chosen row is not in the color of its fill.
      expect(look.outline ?? '').not.toContain(look.fill)
    }
  })
}

test('a chevron inside a chosen row has no fill and no bar of its own', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'tree/themed',
  )
  await preview.getByText('Components', { exact: true }).click()
  await page.mouse.move(0, 0)
  const chevron = preview.getByTestId('components-chevron')
  await expect(chevron).toHaveAttribute('data-selected', '')
  const nested = await lookOf(chevron)
  expect(nested.bar).toBeNull()
  expect(nested.fill).toBe('rgba(0, 0, 0, 0)')
  const row = await lookOf(chevron.locator('..'))
  expect(row.bar).not.toBeNull()
  // Its own hover still shows on top of the hovered row.
  await chevron.hover()
  expect((await lookOf(chevron)).fill).not.toBe('rgba(0, 0, 0, 0)')

  // Nor with an element of the app around it.
  await chevron.evaluate((element) => {
    const wrapper = document.createElement('span')
    element.replaceWith(wrapper)
    wrapper.append(element)
  })
  expect((await lookOf(chevron)).bar).toBeNull()
})

for (const example of [
  'checkboxes',
  'deferred-children',
  'filter',
  'lazy-children',
  'long-list',
  'move',
  'roadmap-milestones',
  'themed',
] as const) {
  test(`tree/${example}: chevrons point to the inline end, and down when open`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      `tree/${example}`,
    )
    const tree = preview.getByRole('tree').first()
    await expect(tree).toBeVisible()
    for (const [dir, closed] of [
      ['ltr', '-90deg'],
      ['rtl', '90deg'],
    ] as const) {
      const wrong = await tree.evaluate(
        (root, [direction, closedTurn]) => {
          root.setAttribute('data-dir', direction)
          const [first] = root.querySelectorAll('[data-open]')
          if (!first) throw new Error('Expected a chevron')
          // Not every example starts with both states.
          return ['true', 'false'].filter((open) => {
            first.setAttribute('data-open', open)
            const turn = getComputedStyle(first).rotate
            return turn !== (open === 'true' ? '0deg' : closedTurn)
          })
        },
        [dir, closed],
      )
      expect(wrong, dir).toEqual([])
    }
  })
}

test('checkbox rows keep their box and get no bar', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'tree/checkboxes',
  )
  const rows = preview.locator('.ghost-tree-trigger[data-checked]')
  expect(await rows.count()).toBeGreaterThan(3)
  const boxes = await rows.evaluateAll((elements) =>
    elements.map((row) => {
      const { position, inlineSize, blockSize } = getComputedStyle(
        row,
        '::before',
      )
      return position === 'static' && inlineSize === blockSize
    }),
  )
  expect(boxes).not.toContain(false)
  const marks = await preview
    .locator('.ghost-tree-trigger:not([data-checked])')
    .evaluateAll((elements) =>
      elements.map((mark) => getComputedStyle(mark, '::before').content),
    )
  expect(new Set(marks)).toEqual(new Set(['none']))
})
