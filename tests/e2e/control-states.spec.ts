import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Controls that are clicked, in all their states, and the progress track.
 * `control-hover.spec.ts` has the colors on hover.
 */
async function open(
  page: Page,
  playgroundUrl: string,
  forcedColors: 'active' | 'none',
  query = '',
): Promise<void> {
  await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' })
  await page.goto(`${playgroundUrl}/control-states.html${query}`)
  await expect(
    page.getByTestId('rest').locator('[data-control=prose-link]'),
  ).toBeVisible()
}

function look(locator: Locator) {
  return locator.evaluate((element) => {
    const { backgroundColor, borderTopColor, boxShadow, color, opacity } =
      getComputedStyle(element)
    return { backgroundColor, borderTopColor, boxShadow, color, opacity }
  })
}

test('a pressed toggle looks like a chosen segment in forced colors', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl, 'active')
  const control = (state: string, name: string) =>
    page.getByTestId(state).locator(`[data-control=${name}]`)

  const pressed = await look(control('rest', 'toggle-bold'))
  const disabled = await look(control('disabled', 'toggle-bold'))
  expect(pressed).toEqual(await look(control('rest', 'segment-list')))
  expect(disabled).toEqual(await look(control('disabled', 'segment-list')))
  expect(disabled.backgroundColor).not.toBe(pressed.backgroundColor)
  for (const state of ['rest', 'disabled']) {
    const { backgroundColor, color } = await look(
      control(state, 'toggle-italic'),
    )
    expect(backgroundColor, state).toMatch(/, 0\)$/)
    expect(color, state).not.toBe(pressed.color)
  }

  // The mouse takes nothing away from the fill, and the icon has its text color.
  await control('rest', 'toggle-bold').hover()
  expect(await look(control('rest', 'toggle-bold'))).toEqual(pressed)
  await expect(control('rest', 'toggle-bold').locator('svg circle')).toHaveCSS(
    'fill',
    pressed.color,
  )
})

test('the whole track of a progress shows in forced colors', async ({
  page,
  playgroundUrl,
}) => {
  const measure = () =>
    page
      .getByTestId('progress')
      .getByRole('progressbar')
      .evaluateAll((bars) =>
        bars.map((bar) => {
          const { x, y, width, height } = bar.getBoundingClientRect()
          const { outlineStyle, outlineColor } = getComputedStyle(bar)
          return {
            name: bar.getAttribute('aria-label') ?? '',
            box: [x, y, width, height],
            outline: outlineStyle === 'none' ? 'none' : outlineColor,
          }
        }),
      )

  await open(page, playgroundUrl, 'none')
  const plain = await measure()
  expect(plain.length).toBeGreaterThan(10)
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  const forced = await measure()
  const text = await page
    .locator('.ghost-theme')
    .evaluate((theme) => getComputedStyle(theme).color)
  for (const [index, bar] of forced.entries()) {
    expect(plain[index]?.outline, bar.name).toBe('none')
    expect(bar.outline, bar.name).toBe(text)
    // The outline is outside the box, so nothing moves.
    expect(bar.box, bar.name).toEqual(plain[index]?.box)
  }
})

/** Gives each control of a section a state that only one can have at a time. */
async function force(
  page: Page,
  states: Readonly<Record<string, readonly string[]>>,
): Promise<void> {
  const session = await page.context().newCDPSession(page)
  await session.send('DOM.enable')
  await session.send('CSS.enable')
  const { root } = await session.send('DOM.getDocument')
  for (const [section, forcedPseudoClasses] of Object.entries(states)) {
    const { nodeIds } = await session.send('DOM.querySelectorAll', {
      nodeId: root.nodeId,
      selector: `[data-testid=${section}] :is([data-control]:not([data-control=slider]), [data-part=thumb])`,
    })
    expect(nodeIds.length).toBeGreaterThan(10)
    for (const nodeId of nodeIds) {
      await session.send('CSS.forcePseudoState', {
        nodeId,
        forcedPseudoClasses: [...forcedPseudoClasses],
      })
    }
  }
}

for (const [name, query, forcedColors] of [
  ['light', '', 'none'],
  ['dark', '?mode=dark', 'none'],
  ['forced-colors', '', 'active'],
] as const) {
  test(`the states of each control can be told apart, ${name} @visual`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await open(page, playgroundUrl, forcedColors, query)
    await force(page, { hover: ['hover'], focus: ['focus', 'focus-visible'] })
    await expect(page).toHaveScreenshot(`control-states-${name}.png`, {
      fullPage: true,
    })
  })
}
