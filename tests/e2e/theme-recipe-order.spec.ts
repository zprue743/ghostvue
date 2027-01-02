import { readFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'

import type { Page } from '@playwright/test'

import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'
import {
  createRecipeLayers,
  layerBase,
  layerDefault,
} from '../../packages/themes/scripts/lib/recipe-layers.js'
import { readThemeStylesheets } from '../../scripts/lib/theme-stylesheets.js'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * An opt-in recipe is never part of `default.css`, and every rule of both has
 * zero specificity. An application must get the same styles whichever one it
 * loads first (docs/themes/default.md). The playground loads the sources in one
 * order, so each page here swaps them for the published text, in both orders.
 */

/** A day that is in view as a whole, so that the rows mount all of it. */
const peopleDay = new URLSearchParams({
  from: '2027-06-07',
  to: '2027-06-08',
  zoom: '720',
  now: '2027-06-07T10:20',
  select: '1',
  open: '["Team"]',
  resources:
    '[["Team"],["Mara","Team"],["Jon","Team"],["Rooms"],["A","Rooms"]]',
  events: JSON.stringify([
    ['Standup', '2027-06-07T09:00', '2027-06-07T10:00', 'Mara'],
    ['Review', '2027-06-07T09:30', '2027-06-07T11:30', 'Mara'],
    ['Class', '2027-06-07T08:00', '2027-06-07T09:30', 'A'],
  ]),
  shaded: '[["2027-06-07T12:00","2027-06-07T13:00"]]',
}).toString()

/** A page that shows what each opt-in recipe styles. */
const pages: Record<string, string> = {
  'bar-chart': '/chart-recipe.html?chart=bar',
  board: '/examples.html?id=board/columns',
  'bullet-chart': '/chart-recipe.html?chart=bullet',
  'combo-chart': '/chart-recipe.html?chart=combo',
  'data-grid': '/data-grid-recipe.html',
  gantt: '/gantt-recipe.html',
  'gantt-all': '/gantt-recipe.html',
  heatmap: '/chart-recipe.html?chart=heatmap',
  layout: '/layout-recipe.html',
  'line-chart': '/chart-recipe.html?chart=line',
  'pie-chart': '/chart-recipe.html?chart=pie',
  'progress-ring': '/examples.html?id=progress/ring',
  'query-builder': '/query-builder-recipe.html',
  'scatter-chart': '/chart-recipe.html?chart=scatter',
  scheduler: '/scheduler-recipe.html',
  'scheduler-agenda': '/examples.html?id=scheduler/month-overview',
  'scheduler-base': '/scheduler-recipe.html',
  'scheduler-rows': `/scheduler-rows.html?${peopleDay}`,
  'scheduler-timeline': '/scheduler-recipe.html',
  sparkline: '/chart-recipe.html?chart=sparkline',
}

/** These change something that a recipe in `default.css` sets. */
const overriding = ['board', 'data-grid']

const root = process.cwd()
const themesSrc = resolve(root, 'packages/themes/src')

/** A source sheet with its relative imports in place. */
async function readSheet(path: string): Promise<string> {
  let css = await readFile(path, 'utf8')
  for (const [statement, file = ''] of css.matchAll(/@import '(\.[^']+)';/g)) {
    const imported = await readSheet(resolve(dirname(path), file))
    css = css.replace(statement, () => imported)
  }
  return css
}

async function readRegistry() {
  return JSON.parse(
    await readFile(
      resolve(root, 'packages/vue/registry/primitives.registry.json'),
      'utf8',
    ),
  ) as { themesCssImports: string[]; themesOptInCssRecipes: string[] }
}

const slugOf = (file: string) => basename(file, '.css').replace('ghost-', '')

/** `default.css` and the recipe files, as the package publishes them. */
async function readPublished() {
  const { themesCssImports, themesOptInCssRecipes } = await readRegistry()
  const { recipes } = await readThemeStylesheets(root)
  const layerRecipe = createRecipeLayers(recipes)
  const plain = await readSheet(resolve(themesSrc, 'default.css'))
  const recipe = async (file: string) =>
    layerRecipe(slugOf(file), await readSheet(resolve(themesSrc, file)))
  return {
    /** As it was before it had a layer. */
    plain,
    defaultCss: layerDefault(plain),
    baseCss: layerBase(await readSheet(resolve(themesSrc, 'base.css'))),
    included: await Promise.all(themesCssImports.map(recipe)),
    optIn: Object.fromEntries(
      await Promise.all(
        themesOptInCssRecipes.map(
          async (file) => [slugOf(file), await recipe(file)] as const,
        ),
      ),
    ),
  }
}

/** Drops the theme that the page came with, and all motion. */
async function removeTheme(page: Page) {
  await page.evaluate(() => {
    for (const sheet of document.styleSheets) {
      for (let index = sheet.cssRules.length - 1; index >= 0; index -= 1) {
        const rule = sheet.cssRules[index]
        const names =
          rule instanceof CSSLayerBlockRule
            ? [rule.name]
            : rule instanceof CSSLayerStatementRule
              ? rule.nameList
              : []
        if (names.some((name) => name.startsWith('ghostvue-theme'))) {
          sheet.deleteRule(index)
        }
      }
    }
    const still = document.createElement('style')
    still.textContent =
      '*, ::before, ::after { animation: none !important; transition: none !important }'
    document.head.append(still)
  })
}

/** Computed styles of every element and its two boxes, with these sheets. */
async function readStyles(page: Page, sheets: readonly string[]) {
  return page.evaluate(async (texts) => {
    for (const old of document.querySelectorAll('style[data-order]')) {
      old.remove()
    }
    for (const text of texts) {
      const style = document.createElement('style')
      style.dataset['order'] = ''
      style.textContent = text
      document.head.append(style)
    }
    // Components that measure themselves answer in the next frames.
    for (let frame = 0; frame < 3; frame += 1) {
      await new Promise(requestAnimationFrame)
    }
    return [...document.querySelectorAll('body, body *')].flatMap((element) =>
      ['', '::before', '::after'].map((box) => {
        const style = getComputedStyle(element, box)
        if (box && style.content === 'none') return ''
        return [...style]
          .map((name) => `${name}: ${style.getPropertyValue(name)}`)
          .join('; ')
      }),
    )
  }, sheets)
}

/** The declarations that differ, a few of them. */
function difference(before: readonly string[], after: readonly string[]) {
  const found = before.flatMap((style, index) => {
    const other = new Set(after[index]?.split('; '))
    return style === after[index]
      ? []
      : style.split('; ').filter((declaration) => !other.has(declaration))
  })
  return [...new Set(found)].slice(0, 20)
}

test('every opt-in recipe has a page', async () => {
  const { themesOptInCssRecipes } = await readRegistry()
  expect(Object.keys(pages).sort()).toEqual(
    themesOptInCssRecipes.map(slugOf).sort(),
  )
})

for (const [slug, path] of Object.entries(pages)) {
  test(`${slug}.css looks the same before and after default.css`, async ({
    page,
    playgroundUrl,
  }) => {
    const { plain, defaultCss, included, optIn } = await readPublished()
    const recipe = optIn[slug] ?? ''
    await page.goto(new URL(path, playgroundUrl).href)
    await expect(
      page.locator('[data-part], [data-shape], [data-layout]').first(),
    ).toBeVisible()
    if (slug === 'scheduler' || slug === 'scheduler-base') {
      // The editor has a date field in the frame of the input group.
      await page.locator('[data-event-id="workshop"]').focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('dialog')).toBeVisible()
    }
    await removeTheme(page)

    const after = await readStyles(page, [defaultCss, recipe])
    const without = await readStyles(page, [defaultCss])
    expect(difference(after, without), 'the recipe does something').not.toEqual(
      [],
    )
    expect(
      difference(after, await readStyles(page, [recipe, defaultCss])),
    ).toEqual([])

    // The same page without the layer: what the order used to change.
    const old = await readStyles(page, [plain, recipe])
    expect(difference(old, after)).toEqual([])
    if (overriding.includes(slug)) {
      expect(
        difference(old, await readStyles(page, [recipe, plain])),
      ).not.toEqual([])
    }

    // An app can also load the single files, for example through a library.
    for (const sheets of [
      [...included, recipe, defaultCss],
      [recipe, defaultCss, ...[...included].reverse()],
    ]) {
      expect(difference(after, await readStyles(page, sheets))).toEqual([])
    }
  })
}

/** A week of day columns with two rooms and everything that a column can show. */
const schedulerWeek = new URLSearchParams({
  resources: 'A,B',
  now: '2027-06-08T10:00',
  events: JSON.stringify([
    ['Workshop', '2027-06-07T09:00', '2027-06-07T11:00', 'A'],
    ['Review', '2027-06-07T10:00', '2027-06-07T12:00', 'A'],
    ['Night shift', '2027-06-08T22:00', '2027-06-09T02:00', 'B'],
  ]),
  shaded: JSON.stringify([['2027-06-07T18:00', '2027-06-08T08:00']]),
  allDay: JSON.stringify([['Fair', '2027-06-08', '2027-06-09']]),
}).toString()

for (const [name, path] of [
  ['the recipe page', '/scheduler-recipe.html'],
  ['day columns', `/scheduler-days.html?${schedulerWeek}`],
  ['an example', '/examples.html?id=scheduler/month-overview'],
] as const) {
  test(`the pieces of scheduler.css look like all of it on ${name}`, async ({
    page,
    playgroundUrl,
  }) => {
    const { defaultCss, optIn } = await readPublished()
    const all = [defaultCss, optIn['scheduler'] ?? '']
    const pieces = ['base', 'timeline', 'agenda'].map(
      (piece) => optIn[`scheduler-${piece}`] ?? '',
    )
    await page.goto(new URL(path, playgroundUrl).href)
    await expect(page.locator('[data-event-id]').first()).toBeVisible()
    await removeTheme(page)
    const whole = await readStyles(page, all)
    for (const sheets of [
      [defaultCss, ...pieces],
      [...[...pieces].reverse(), defaultCss],
      // Together with the whole, as on two pages of one application.
      [...pieces, ...all],
    ]) {
      expect(difference(whole, await readStyles(page, sheets))).toEqual([])
    }
  })
}

test('the rows look the same with the recipes of the other views, before or after them', async ({
  page,
  playgroundUrl,
}) => {
  const { defaultCss, optIn } = await readPublished()
  const sheet = (slug: string) => optIn[`scheduler${slug}`] ?? ''
  const rows = sheet('-rows')
  await page.goto(new URL(pages['scheduler-rows'] ?? '', playgroundUrl).href)
  await expect(page.locator('[data-event-id]').first()).toBeVisible()
  await removeTheme(page)
  for (const media of ['screen', 'print'] as const) {
    await page.emulateMedia({ media })
    const alone = await readStyles(page, [defaultCss, sheet('-base'), rows])
    for (const others of [
      [sheet('')],
      [sheet('-base'), sheet('-timeline'), sheet('-agenda')],
    ]) {
      for (const sheets of [
        [defaultCss, ...others, rows],
        [rows, ...others, defaultCss],
      ]) {
        const styles = await readStyles(page, sheets)
        expect.soft(difference(alone, styles), media).toEqual([])
      }
    }
  }
})

for (const [name, chart, count] of [
  ['on one page', 'all', 8],
  ['when a chart is in the empty text of another one', 'slotted', 3],
] as const) {
  test(`the chart recipes look the same in any order ${name}`, async ({
    page,
    playgroundUrl,
  }) => {
    const { defaultCss, optIn } = await readPublished()
    const charts = Object.keys(pages)
      .filter((slug) => /chart|heatmap|sparkline/.test(slug))
      .map((slug) => optIn[slug] ?? '')
    expect(charts).toHaveLength(8)
    await page.goto(
      new URL(`/chart-recipe.html?chart=${chart}`, playgroundUrl).href,
    )
    await expect(page.locator('.my-chart')).toHaveCount(count)
    await removeTheme(page)
    const together = await readStyles(page, [defaultCss, ...charts])
    expect(
      difference(
        together,
        await readStyles(page, [...[...charts].reverse(), defaultCss]),
      ),
    ).toEqual([])
  })
}

test("an app's own rule wins over default.css, whatever its place", async ({
  page,
  playgroundUrl,
}) => {
  const { defaultCss } = await readPublished()
  await page.goto(new URL(pages['scheduler'] ?? '', playgroundUrl).href)
  const button = page.locator('button.ghost-button').first()
  await expect(button).toBeAttached()
  await removeTheme(page)
  const own = ':where(button) { letter-spacing: 7px }'
  await readStyles(page, [own, defaultCss])
  await expect(button).toHaveCSS('letter-spacing', '7px')
  await readStyles(page, [defaultCss])
  await expect(button).not.toHaveCSS('letter-spacing', '7px')
})

/*
 * A palette declares its colors again on a host with its own color mode or
 * theme. The rule for text over the Spotlight glow has to win there too.
 */
test('subtle text over Spotlight has the muted color in any load order', async ({
  page,
  playgroundUrl,
}) => {
  const { defaultCss, baseCss } = await readPublished()
  const generated = (file: string) =>
    readSheet(resolve(themesSrc, 'generated', file))
  const acme = defineTheme({ name: 'acme', primary: '#0f766e' })
  const calm = await generated('calm.css')
  const shared = await generated('palettes/shared.css')
  const setups: Record<string, [theme: string, sheets: string[]]> = {
    'default.css': ['default', [defaultCss]],
    'calm.css after default.css': ['calm', [defaultCss, calm]],
    'calm.css before default.css': ['calm', [calm, defaultCss]],
    'calm.css after base.css': ['calm', [baseCss, calm]],
    'calm.css before base.css': ['calm', [calm, baseCss]],
    'defineTheme after default.css': ['acme', [defaultCss, acme.css]],
    'defineTheme before default.css': ['acme', [acme.css, defaultCss]],
    'paletteCss after base.css': ['acme', [baseCss, shared, acme.paletteCss]],
    'paletteCss before base.css': ['acme', [shared, acme.paletteCss, baseCss]],
  }

  await page.goto(new URL(pages['bar-chart'] ?? '', playgroundUrl).href)
  await removeTheme(page)
  for (const [name, [theme, sheets]] of Object.entries(setups)) {
    await page.evaluate((value) => {
      document.body.innerHTML = `
        <style>.app-surface { --ghost-text-subtle: #123456 }</style>
        <div class="ghost-theme" data-ghost-theme="${value}" data-ghost-mode="light">
          <p id="outside"></p>
          <p id="surface" data-interactive="spotlight"></p>
          <p id="own-mode" data-interactive="spotlight" data-ghost-mode="dark"></p>
          <p id="own-theme" class="ghost-theme" data-ghost-theme="${value}"
            data-interactive="spotlight" data-ghost-mode="dark"></p>
          <p id="app-color" class="app-surface" data-interactive="spotlight"
            data-ghost-mode="dark"></p>
        </div>`
    }, theme)
    await readStyles(page, sheets)
    const colors = await page.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll('p')].map((node) => {
          const style = getComputedStyle(node)
          return [
            node.id,
            ['subtle', 'muted'].map((key) =>
              style.getPropertyValue(`--ghost-text-${key}`).trim(),
            ),
          ]
        }),
      ),
    )
    const [lightSubtle = '', lightMuted = ''] = colors['outside'] ?? []
    const [, darkMuted = ''] = colors['own-mode'] ?? []
    expect(colors, name).toEqual({
      outside: [lightSubtle, lightMuted],
      surface: [lightMuted, lightMuted],
      'own-mode': [darkMuted, darkMuted],
      'own-theme': [darkMuted, darkMuted],
      'app-color': ['#123456', darkMuted],
    })
    // Three different colors, so that the comparison above says something.
    for (const color of [lightSubtle, lightMuted, darkMuted]) {
      expect(color, name).toMatch(/^#[a-f0-9]{6}$/i)
    }
    expect(new Set([lightSubtle, lightMuted, darkMuted]).size, name).toBe(3)
  }
})
