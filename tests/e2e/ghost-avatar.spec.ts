import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder, waitForExamplePreview } from '../support'
import { paintedColor } from '../support/painted-color'
import { playgroundTest } from '../support/playground'
import { wcagContrastRatio } from '../support/wcag-contrast'

test('GhostAvatar basic example passes axe', async ({ page }) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(`${playground.url}/examples.html?id=avatar/basic`)
    await expect(page.getByText('JD')).toBeVisible()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})

test('GhostAvatar fallback example keeps custom fallback visible', async ({
  page,
}) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(`${playground.url}/examples.html?id=avatar/fallback`)
    await expect(page.getByText('👻')).toBeVisible()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})

test('GhostAvatar themed example exposes size hooks', async ({ page }) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(`${playground.url}/examples.html?id=avatar/themed`)
    await expect(page.locator('.ghost-avatar[data-size="sm"]')).toBeVisible()
    await expect(page.locator('.ghost-avatar:not([data-size])')).toBeVisible()
    await expect(page.locator('.ghost-avatar[data-size="lg"]')).toBeVisible()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})

// Every raised surface of a dark theme is lighter than the page. A circle that
// is only mixed with the page color has the color of a card there.
const surfaces = [
  '--ghost-surface-bg',
  '--ghost-elevation-1-bg',
  '--ghost-elevation-2-bg',
  '--ghost-elevation-3-bg',
  '--ghost-elevation-4-bg',
  '--ghost-elevation-5-bg',
]

for (const theme of ['default', 'calm', 'mono', 'vibrant'] as const) {
  for (const mode of ['light', 'dark'] as const) {
    playgroundTest(
      `avatar circles stand out from page, card and popover in ${theme} ${mode}`,
      async ({ page, playgroundUrl }) => {
        const preview = await waitForExamplePreview(
          page,
          playgroundUrl,
          'avatar-group/event-guests',
          { theme, mode },
        )
        const circles = {
          avatar: preview.locator('.ghost-avatar').first(),
          count: preview.getByText(/^\+\d+$/),
        }
        for (const [name, circle] of Object.entries(circles)) {
          const { fill, text, behind } = await circle.evaluate(
            (element, tokens) => {
              const { backgroundColor, color } = getComputedStyle(element)
              const probe = document.createElement('i')
              element.append(probe)
              const behind = tokens.map((token) => {
                probe.style.backgroundColor = `var(${token})`
                return getComputedStyle(probe).backgroundColor
              })
              probe.remove()
              return { fill: backgroundColor, text: color, behind }
            },
            surfaces,
          )
          const circleHex = await paintedColor(circle, [{ color: fill }])
          for (const [index, color] of behind.entries()) {
            const hex = await paintedColor(circle, [{ color }])
            expect
              .soft(
                wcagContrastRatio(circleHex, hex),
                `${name} on ${surfaces[index] ?? ''}`,
              )
              .toBeGreaterThanOrEqual(1.2)
          }
          const textHex = await paintedColor(circle, [{ color: text }])
          expect
            .soft(wcagContrastRatio(textHex, circleHex), `${name} text`)
            .toBeGreaterThanOrEqual(4.5)
        }
      },
    )
  }
}
