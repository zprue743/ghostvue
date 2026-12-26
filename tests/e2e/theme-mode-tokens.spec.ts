import { expect, test, type Page } from '@playwright/test'

import { compileThemeTokens } from '../../packages/themes/scripts/lib/token-files.js'
import {
  builtInPaletteSheets,
  defineTheme,
  FLAGSHIP_THEME_INPUTS,
} from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * The palette sheets declare a token that differs by mode once, with both
 * values, and switch between them (renderModeVaryingProperties in
 * compile-tokens.js). This reads the computed tokens back in every place a
 * mode can come from and compares them with the token catalog, exactly: a
 * stray space or a leftover second value would be a changed token.
 */

const sheets = builtInPaletteSheets()

type Mode = 'light' | 'dark'

/** Per palette, the catalog value of every declared token that differs by mode. */
async function modeTokens() {
  const catalogs = {
    default: (
      await compileThemeTokens(
        new URL('../../packages/themes/tokens', import.meta.url).pathname,
      )
    ).tokens,
    ...Object.fromEntries(
      FLAGSHIP_THEME_INPUTS.map((input) => [
        input.name,
        defineTheme(input).tokens,
      ]),
    ),
  }
  return Object.fromEntries(
    Object.entries(catalogs).map(([name, tokens]) => [
      name,
      Object.fromEntries(
        tokens
          .filter(
            (token) =>
              token.tier === 'semantic' &&
              token.cssDeclared !== false &&
              token.value.light !== token.value.dark,
          )
          .map((token) => [token.cssVar ?? '', token.value]),
      ),
    ]),
  )
}

/** Every probe names the palette and mode it must resolve to. */
function probe(palette: string, mode: Mode | 'system') {
  return `data-palette="${palette}" data-expect="${mode}"`
}

function fixture(palette: string, other: string) {
  const host = `data-ghost-theme="${palette}"`
  const nested = `data-ghost-theme="${other}"`
  return `<!doctype html><html><body>
    <div ${host} ${probe(palette, 'system')}>
      <span ${probe(palette, 'system')}></span>
      <div ${nested} ${probe(other, 'system')}></div>
      <section data-ghost-mode="light" ${probe(palette, 'light')}>
        <section data-ghost-mode="dark" ${probe(palette, 'dark')}>
          <span data-ghost-density="compact" ${probe(palette, 'dark')}></span>
          <div ${nested} data-ghost-density="spacious" ${probe(other, 'dark')}></div>
        </section>
      </section>
      <section data-ghost-mode="dark" ${probe(palette, 'dark')}>
        <div ${nested} ${probe(other, 'dark')}>
          <section data-ghost-mode="light" ${probe(other, 'light')}></section>
        </div>
      </section>
    </div>
    <div ${host} data-ghost-mode="light" data-ghost-density="compact" ${probe(palette, 'light')}></div>
    <div ${host} data-ghost-mode="dark" data-ghost-density="spacious" ${probe(palette, 'dark')}></div>
    <div data-ghost-mode="light"><div data-ghost-mode="dark">
      <div ${host} ${probe(palette, 'dark')}></div>
      <div ${host} data-ghost-mode="light" ${probe(palette, 'light')}></div>
    </div></div>
    <div id="portal-target" ${host} data-ghost-mode="dark"></div>
  </body></html>`
}

/** Tokens whose computed value is not the catalog value for the probe's mode. */
async function mismatches(
  page: Page,
  tokens: Awaited<ReturnType<typeof modeTokens>>,
  system: Mode,
) {
  return page.evaluate(
    ({ tokens, system }) => {
      const wrong: string[] = []
      let checked = 0
      for (const element of document.querySelectorAll<HTMLElement>(
        '[data-expect]',
      )) {
        const { palette = '', expect: expected } = element.dataset
        const mode =
          expected === 'light' || expected === 'dark' ? expected : system
        const style = getComputedStyle(element)
        for (const [name, value] of Object.entries(tokens[palette] ?? {})) {
          checked += 1
          const actual = style.getPropertyValue(name)
          if (actual !== value[mode]) {
            wrong.push(
              `${palette} ${String(expected)} ${name}: ${actual} (expected ${value[mode]})`,
            )
          }
        }
      }
      return { checked, wrong }
    },
    { tokens, system },
  )
}

test('mode tokens compute to the catalog value wherever the mode comes from @cross-browser', async ({
  page,
}) => {
  const tokens = await modeTokens()
  const names = Object.keys(sheets.full)
  const layouts = {
    full: Object.values(sheets.full),
    shared: [sheets.shared, ...Object.values(sheets.differences)],
  }
  for (const [layout, styles] of Object.entries(layouts)) {
    for (const [index, palette] of names.entries()) {
      const other = names[(index + 1) % names.length] ?? palette
      await page.setContent(fixture(palette, other))
      for (const content of styles) await page.addStyleTag({ content })
      // What a component does when it teleports into a themed target.
      await page.evaluate((name) => {
        const moved = document.createElement('div')
        moved.dataset['palette'] = name
        moved.dataset['expect'] = 'dark'
        document.querySelector('#portal-target')?.append(moved)
      }, palette)
      for (const system of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: system })
        const { checked, wrong } = await mismatches(page, tokens, system)
        expect(checked).toBeGreaterThan(1000)
        expect(wrong, `${layout} ${palette}, system ${system}`).toEqual([])
      }
    }
  }
})

test('a host override of a mode token holds until a nested mode', async ({
  page,
}) => {
  await page.setContent(`<!doctype html><html><body>
    <div class="ghost-theme" data-ghost-mode="light" style="--ghost-surface-bg: rebeccapurple">
      <span id="child"></span>
      <section id="nested" data-ghost-mode="dark"></section>
    </div>
  </body></html>`)
  await page.addStyleTag({ content: sheets.full['default'] ?? '' })
  const surface = (selector: string) =>
    page
      .locator(selector)
      .evaluate((element) =>
        getComputedStyle(element).getPropertyValue('--ghost-surface-bg'),
      )
  const { default: catalog } = await modeTokens()
  expect(await surface('#child')).toBe('rebeccapurple')
  expect(await surface('#nested')).toBe(catalog?.['--ghost-surface-bg']?.dark)
})

test('the check notices a sheet that lost a mode switch', async ({ page }) => {
  const dark = /:where\(\[data-ghost-mode='dark'\]\) \{[^}]*\}/
  const broken = (sheets.full['default'] ?? '').replace(dark, '')
  expect(broken).not.toBe(sheets.full['default'])
  await page.setContent(fixture('default', 'default'))
  await page.addStyleTag({ content: broken })
  const { wrong } = await mismatches(page, await modeTokens(), 'light')
  expect(wrong.length).toBeGreaterThan(0)
})
