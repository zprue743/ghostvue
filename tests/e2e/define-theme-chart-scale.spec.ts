import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * `defineTheme({ chartScaleHue })` (ADR 0008, "Amendment (approved):
 * `chartScaleHue` input"): both outputs give the same heatmap shades, and forced
 * colors still replace them.
 */

const levels = [0, 1, 2, 3, 4]
const theme = defineTheme({ name: 'acme', primary: 200, chartScaleHue: 75 })

const fixture = `<!doctype html>
<html>
  <body data-ghost-theme="acme">
    ${levels
      .map(
        (level) =>
          `<p style="background-color: var(--ghost-chart-scale-${String(level)}); color: var(--ghost-chart-scale-${String(level)}-text); forced-color-adjust: none">${String(level)}</p>`,
      )
      .join('')}
  </body>
</html>`

function measure(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('p')].map((element) => {
      const { backgroundColor, color } = getComputedStyle(element)
      return [backgroundColor, color]
    }),
  )
}

/** The colors that the tokens of the theme give in a mode, as the page has them. */
function expected(mode: 'light' | 'dark') {
  const rgb = (name: string) => {
    const hex = String(
      theme.tokens.find((token) => token.name === name)?.value[mode],
    )
    const channels = [1, 3, 5].map((at) =>
      Number.parseInt(hex.slice(at, at + 2), 16),
    )
    return `rgb(${channels.join(', ')})`
  }
  return levels.map((level) => [
    rgb(`chart.scale.${String(level)}`),
    rgb(`chart.scale.${String(level)}.text`),
  ])
}

test('heatmap shades in another hue are the same in both sheets', async ({
  page,
}) => {
  const shared = await readFile(
    resolve(process.cwd(), 'packages/themes/src/generated/palettes/shared.css'),
    'utf8',
  )
  for (const sheets of [[theme.css], [shared, theme.paletteCss]]) {
    await page.setContent(fixture)
    for (const content of sheets) await page.addStyleTag({ content })
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, forcedColors: 'none' })
      expect(await measure(page)).toEqual(expected(colorScheme))
      await page.emulateMedia({ colorScheme, forcedColors: 'active' })
      const forced = await measure(page)
      expect(new Set(forced.map(String)).size).toBe(1)
      expect(forced[0]?.[0]).not.toBe(forced[0]?.[1])
    }
  }
})
