import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import {
  builtInPaletteSheets,
  defineTheme,
} from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * Exact button fills (ADR 0008, "Button fills"). The recipes draw the tone of a
 * button in many places. Behind a label it is the exact color. Everywhere else a
 * color that is hard to read on the page gives way to the generated one.
 */

const FILL = 'rgb(249, 115, 22)' // #f97316, 2.80:1 on white
const GENERATED = 'rgb(184, 80, 0)' // #b85000, what `primary` makes of it
const LIGHT_LABEL = 'rgb(15, 23, 42)'

const themesSrc = resolve(process.cwd(), 'packages/themes/src')
const read = (file: string) => readFile(resolve(themesSrc, file), 'utf8')

const plain = { name: 'harbor', primary: '#f97316' }
const harbor = defineTheme({
  ...plain,
  overrides: { 'action.primary.bg': { light: '#f97316', dark: '#f97316' } },
})
const builtIn = builtInPaletteSheets()

async function recipes() {
  const base = (await read('base.css')).replace(
    "@import './recipes.css';",
    await read('recipes.css'),
  )
  const files = ['button', 'link', 'tag', 'slider', 'radio-group', 'checkbox']
  return [
    base,
    ...(await Promise.all(files.map((name) => read(`ghost-${name}.css`)))),
  ]
}

const parts = `
  <button data-probe="solid" class="ghost-button">Save</button>
  <button data-probe="outline" class="ghost-button" data-variant="outline">Edit</button>
  <span data-probe="tag" class="ghost-tag" data-themed data-variant="solid" data-tone="accent">New</span>
  <a data-probe="link" class="ghost-link" href="#x">Docs</a>
  <div class="ghost-slider" data-orientation="horizontal"><div data-part="track"><div data-probe="slider" data-part="range"></div></div></div>
  <input data-probe="radio" class="ghost-radio-group-item" type="radio" />
  <input data-probe="checkbox" class="ghost-checkbox" type="checkbox" />
  <input data-probe="checked" class="ghost-checkbox" type="checkbox" checked data-state="checked" />`

async function open(page: Page, sheets: readonly string[], body: string) {
  const still = '*, ::before, ::after { transition: none !important; }'
  await page.setContent(
    `<!doctype html><html><head>${[...sheets, still]
      .map((css) => `<style>${css}</style>`)
      .join('')}</head><body>${body}</body></html>`,
  )
}

/** The colors that the parts below `scope` are painted with. */
function colorsIn(page: Page, scope: string) {
  return page.locator(scope).evaluate((root) => {
    const style = (name: string, box?: string) => {
      const part = root.querySelector(`:scope > [data-probe='${name}']`)
      const nested = root.querySelector(
        `:scope > * > * > [data-probe='${name}']`,
      )
      const element = part ?? nested
      if (!element) throw new Error(`No ${name}`)
      return getComputedStyle(element, box)
    }
    return {
      solidFill: style('solid').backgroundColor,
      solidEdge: style('solid').borderTopColor,
      solidLabel: style('solid').color,
      tagFill: style('tag').backgroundColor,
      tagEdge: style('tag').borderTopColor,
      checkedFill: style('checked', '::before').backgroundColor,
      checkedEdge: style('checked', '::before').borderTopColor,
      outlineText: style('outline').color,
      outlineEdge: style('outline').borderTopColor,
      link: style('link').color,
      slider: style('slider').backgroundColor,
      radioEdge: style('radio', '::before').borderTopColor,
      checkboxEdge: style('checkbox', '::before').borderTopColor,
    }
  })
}

const expected = (accent: string) => ({
  solidFill: FILL,
  solidEdge: FILL,
  solidLabel: LIGHT_LABEL,
  tagFill: FILL,
  tagEdge: FILL,
  checkedFill: FILL,
  checkedEdge: FILL,
  outlineText: accent,
  outlineEdge: accent,
  link: accent,
  slider: accent,
  radioEdge: accent,
  checkboxEdge: accent,
})

const delivery = {
  css: async () => [await read('generated/mono.css'), harbor.css],
  paletteCss: () => [
    builtIn.shared,
    builtIn.differences['mono'] ?? '',
    harbor.paletteCss,
  ],
}

for (const [name, readThemes] of Object.entries(delivery)) {
  for (const order of ['themes first', 'recipes first']) {
    test(`an exact fill stays behind labels, with ${name} and ${order} @cross-browser`, async ({
      page,
    }) => {
      const themes = await readThemes()
      const sheets =
        order === 'themes first'
          ? [...themes, ...(await recipes())]
          : [...(await recipes()), ...themes.reverse()]
      await open(
        page,
        sheets,
        `<div id="harbor" class="ghost-theme" data-ghost-theme="harbor" data-ghost-mode="light">${parts}
          <section id="dark" data-ghost-mode="dark">${parts}</section>
          <section id="inner-mono" data-ghost-theme="mono" data-ghost-mode="light" class="ghost-theme">${parts}</section>
        </div>
        <div id="mono" class="ghost-theme" data-ghost-theme="mono" data-ghost-mode="light">${parts}
          <section id="inner-harbor" class="ghost-theme" data-ghost-theme="harbor">${parts}</section>
        </div>`,
      )

      expect(await colorsIn(page, '#harbor')).toEqual(expected(GENERATED))
      // Orange is readable on the dark page.
      expect(await colorsIn(page, '#dark')).toEqual(expected(FILL))
      expect(await colorsIn(page, '#inner-harbor')).toEqual(expected(GENERATED))
      // The theme inside does not take the color of the one around it.
      const mono = await colorsIn(page, '#mono')
      expect(mono.link).not.toBe(GENERATED)
      expect(await colorsIn(page, '#inner-mono')).toEqual(mono)
    })
  }
}

test('a fill that is readable on the page but not in a menu is not used for links', async ({
  page,
}) => {
  const { css } = defineTheme({
    name: 'azure',
    primary: '#3b82f6',
    overrides: { 'action.primary.bg': { light: '#3b82f6', dark: '#3b82f6' } },
  })
  await open(
    page,
    [css, ...(await recipes())],
    `<div id="azure" class="ghost-theme" data-ghost-theme="azure" data-ghost-mode="dark">${parts}</div>`,
  )
  const colors = await colorsIn(page, '#azure')
  expect(colors.solidFill).toBe('rgb(59, 130, 246)')
  expect(colors.link).toBe('rgb(105, 162, 255)')
})

test('forced colors look the same with an exact fill', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  const body = `<div id="host" class="ghost-theme" data-ghost-theme="harbor">${parts}
    <section id="dark" data-ghost-mode="dark">${parts}</section></div>`
  const results = []
  for (const css of [defineTheme(plain).css, harbor.css, harbor.paletteCss]) {
    await open(page, [builtIn.shared, css, ...(await recipes())], body)
    results.push([await colorsIn(page, '#host'), await colorsIn(page, '#dark')])
  }
  expect(results[1]).toEqual(results[0])
  expect(results[2]).toEqual(results[0])
})

test('without an exact fill, an app color on a wrapper moves links and buttons @cross-browser', async ({
  page,
}) => {
  const app = `.brand {
    --ghost-action-primary-bg: rgb(1, 2, 3);
    --ghost-action-primary-border: rgb(4, 5, 6);
  }`
  await open(
    page,
    [defineTheme(plain).css, ...(await recipes()), app],
    `<div class="ghost-theme" data-ghost-theme="harbor"><div id="brand" class="brand">${parts}</div></div>`,
  )
  const colors = await colorsIn(page, '#brand')
  expect(colors).toMatchObject({
    solidFill: 'rgb(1, 2, 3)',
    solidEdge: 'rgb(4, 5, 6)',
    tagFill: 'rgb(1, 2, 3)',
    tagEdge: 'rgb(4, 5, 6)',
    checkedFill: 'rgb(1, 2, 3)',
    checkedEdge: 'rgb(4, 5, 6)',
    outlineText: 'rgb(1, 2, 3)',
    outlineEdge: 'rgb(4, 5, 6)',
    link: 'rgb(1, 2, 3)',
    slider: 'rgb(1, 2, 3)',
    radioEdge: 'rgb(4, 5, 6)',
    checkboxEdge: 'rgb(4, 5, 6)',
  })
})
