import { execFileSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import {
  collectProblems,
  startNuxtServer,
  waitForHydration,
} from '../support/nuxt-server'
import {
  createPackedApp,
  readAutoImportExamples,
  type PackedApp,
} from '../support/themes-resolver-app'

/**
 * `css: 'auto'` and `theme` of `@ghostvue/nuxt` (docs/plans/nuxt-integration.md)
 * in an application with the packed packages. The application is built twice:
 * with only the recipes in use, and with `default.css`. Every element has to
 * look the same, whichever page is opened first.
 */

/** Pages whose styles depend on each other's recipes when they load unordered. */
const pages = {
  dates: ['checkbox/basic', 'collapsible/basic', 'date-picker/basic'],
  choices: ['radio-card/plan-and-add-ons', 'tool-call/file-edits'],
}
type PageName = keyof typeof pages

const variants = ['auto', 'complete'] as const
type Variant = (typeof variants)[number]

const config = (variant: Variant) => `
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  modules: ['@ghostvue/nuxt'],
  ghostvue: {
    components: 'themed',
    css: ${variant === 'auto' ? `'auto'` : `['default', 'calm']`},
    theme: { palette: 'calm', density: 'compact' },
  },
  app: { head: { htmlAttrs: { lang: 'en', class: 'own' } } },
  buildDir: '.nuxt/${variant}',
  nitro: { output: { dir: '.output/${variant}' } },
  debug: { hydration: true },
  devtools: { enabled: false },
  telemetry: false,
})
`

const componentName = (id: string) =>
  `Example${id.replaceAll(/(?:^|\W)(\w)/gu, (_, letter: string) => letter.toUpperCase())}`

const SIZES =
  /^(?:block-size|height|inline-size|width|perspective-origin|transform-origin|(?:inset|top|right|bottom|left)(?:-.*)?)$/u

/** The computed style of every element, without sizes, which fonts change. */
async function readStyles(page: Page) {
  // An entrance that still runs gives a different value every frame.
  await page.waitForTimeout(100)
  return page.evaluate((sizes) => {
    for (const animation of document.getAnimations())
      if (animation.effect?.getComputedTiming().endTime !== Infinity)
        animation.finish()
    const ignored = new RegExp(sizes, 'u')
    return [...document.querySelectorAll('html, body, body *:not(script)')].map(
      (element) => ({
        html: (element.cloneNode() as Element).outerHTML,
        styles: [undefined, '::before', '::after'].map((pseudo) => {
          const style = getComputedStyle(element, pseudo)
          return Object.fromEntries(
            [...style]
              .filter((name) => !name.startsWith('--') && !ignored.test(name))
              .map((name) => [name, style.getPropertyValue(name)]),
          )
        }),
      }),
    )
  }, SIZES.source)
}

async function differences(actual: Page, expected: Page): Promise<string[]> {
  const [one, other] = await Promise.all([
    readStyles(actual),
    readStyles(expected),
  ])
  if (one.length !== other.length)
    return [`${String(one.length)} elements instead of ${String(other.length)}`]
  return one.flatMap(({ html, styles }, index) =>
    styles.flatMap((style, part) =>
      Object.entries(style)
        .filter(([name, value]) => other[index]?.styles[part]?.[name] !== value)
        .map(
          ([name, value]) =>
            `${html} ${name}: ${value} instead of ${String(other[index]?.styles[part]?.[name])}`,
        ),
    ),
  )
}

const LAYERS = ['shared', 'palette', 'base', 'part', 'compound']

/** Top-level rules and at-rules of a minified stylesheet. */
function topLevelRules(css: string): string[] {
  const rules: string[] = []
  let depth = 0
  let from = 0
  for (const { 0: character, index } of css.matchAll(/[{};]/gu)) {
    if (character === '{') depth += 1
    if (character === '}') depth -= 1
    if (depth > 0 || character === '{') continue
    rules.push(css.slice(from, index + 1))
    from = index + 1
  }
  return rules
}

/** Whether each stylesheet is there once, and `base.css` before the recipes. */
function stylesheetProblems(files: ReadonlyMap<string, string>): string[] {
  const seen = new Map<string, string>()
  const problems: string[] = []
  for (const [file, css] of files) {
    const rules = topLevelRules(css)
    for (const rule of rules) {
      if (!rule.startsWith('@layer ghostvue-theme') || rule.endsWith(';'))
        continue
      const first = seen.get(rule)
      if (first) problems.push(`${file} repeats a stylesheet of ${first}`)
      seen.set(rule, file)
    }
    const layers = rules.flatMap((rule) =>
      [
        ...(/^@layer ([^{;]*)/u
          .exec(rule)?.[1]
          ?.matchAll(/ghostvue-theme\.(\w+)/gu) ?? []),
      ].map(([, layer = '']) => LAYERS.indexOf(layer)),
    )
    if (layers.some((layer, index) => layer < (layers[index - 1] ?? 0)))
      problems.push(`${file} has its layers in another order`)
  }
  return problems
}

test.describe('css: auto', () => {
  // One worker builds the application once.
  test.describe.configure({ mode: 'default' })

  let app: PackedApp
  const servers = new Map<
    Variant,
    Awaited<ReturnType<typeof startNuxtServer>>
  >()
  const urlOf = (variant: Variant) => servers.get(variant)?.url ?? ''

  test.beforeAll(async () => {
    test.setTimeout(300_000)
    app = await createPackedApp({ nuxt: true })
    const ids = Object.values(pages).flat()
    const examples = await readAutoImportExamples((id) => ids.includes(id))
    expect([...examples.keys()].sort()).toEqual([...ids].sort())
    for (const [id, source] of examples)
      await app.write(`app/components/${componentName(id)}.vue`, source)
    for (const [name, shown] of Object.entries(pages))
      await app.write(
        `app/pages/${name}.vue`,
        `<template><main>${shown.map((id) => `<${componentName(id)} />`).join('')}</main></template>\n`,
      )
    await app.write(
      'app/pages/index.vue',
      '<template><p>No themed component here.</p></template>\n',
    )
    await app.write(
      'app/app.vue',
      `<template><nav>${Object.keys(pages)
        .map((name) => `<NuxtLink to="/${name}">${name}</NuxtLink>`)
        .join(' ')}</nav><NuxtPage /></template>\n`,
    )
    await app.write(
      'package.json',
      '{ "name": "app", "private": true, "type": "module" }\n',
    )
    for (const variant of variants) {
      await app.write('nuxt.config.ts', config(variant))
      execFileSync('node', ['node_modules/nuxt/bin/nuxt.mjs', 'build'], {
        cwd: app.directory,
        stdio: 'pipe',
        env: { ...process.env, NUXT_TELEMETRY_DISABLED: '1' },
      })
      servers.set(
        variant,
        await startNuxtServer(
          join(app.directory, `.output/${variant}/server/index.mjs`),
        ),
      )
    }
  })

  test.afterAll(async () => {
    await Promise.all([...servers.values()].map((server) => server.close()))
    await app.remove()
  })

  for (const order of [
    ['dates', 'choices'],
    ['choices', 'dates'],
  ] as [PageName, PageName][]) {
    test(`looks like default.css on ${order.join(', then ')}`, async ({
      browser,
    }) => {
      const [auto, complete] = await Promise.all(
        variants.map(async (variant) => {
          const page = await browser.newPage()
          const found = collectProblems(page)
          await page.goto(`${urlOf(variant)}${order[0]}`)
          await waitForHydration(page)
          return { page, found }
        }),
      )
      if (!auto || !complete) throw new Error('No page.')
      const both = [auto.page, complete.page]
      for (const [index, name] of order.entries()) {
        if (index > 0)
          for (const page of both) {
            await page.getByRole('link', { name }).click()
            await page.waitForURL(`**/${name}`)
          }
        expect(await differences(auto.page, complete.page)).toEqual([])
        if (name !== 'dates') continue
        for (const page of both) {
          await page.locator('main [aria-haspopup="dialog"]').click()
          await expect(page.getByRole('grid')).toBeVisible()
        }
        expect(await differences(auto.page, complete.page)).toEqual([])
        for (const page of both) await page.keyboard.press('Escape')
      }
      expect([...auto.found, ...complete.found]).toEqual([])
      await Promise.all(both.map((page) => page.close()))
    })
  }

  test('styles a page without a themed component', async ({ browser }) => {
    const both = await Promise.all(
      variants.map(async (variant) => {
        const page = await browser.newPage()
        await page.goto(urlOf(variant))
        return page
      }),
    )
    const [auto, complete] = both
    if (!auto || !complete) throw new Error('No page.')
    expect(await differences(auto, complete)).toEqual([])
    await Promise.all(both.map((page) => page.close()))
  })

  test('notices a recipe that did not load', async ({ browser }) => {
    const both = await Promise.all(
      variants.map(async (variant) => {
        const page = await browser.newPage()
        await page.goto(`${urlOf(variant)}dates`)
        await waitForHydration(page)
        return page
      }),
    )
    const [auto, complete] = both
    if (!auto || !complete) throw new Error('No page.')
    await auto.evaluate(() => {
      for (const sheet of document.styleSheets)
        for (let at = sheet.cssRules.length - 1; at >= 0; at -= 1)
          if (sheet.cssRules[at]?.cssText.includes('.ghost-date-picker'))
            sheet.deleteRule(at)
    })
    expect((await differences(auto, complete)).join('\n')).toContain(
      'ghost-date-picker',
    )
    await Promise.all(both.map((page) => page.close()))
  })

  test('has the theme in the first response and after hydration', async ({
    page,
  }) => {
    const attributes = {
      lang: 'en',
      class: 'own ghost-theme',
      'data-ghost-theme': 'calm',
      'data-ghost-density': 'compact',
    }
    const html = await (await fetch(`${urlOf('auto')}dates`)).text()
    const [tag = ''] = /<html[^>]*>/u.exec(html) ?? []
    for (const [name, value] of Object.entries(attributes))
      expect(tag).toContain(`${name}="${value}"`)
    expect(tag).not.toContain('data-ghost-mode')

    const problems = collectProblems(page)
    await page.goto(`${urlOf('auto')}dates`)
    await waitForHydration(page)
    expect(
      await page
        .locator('html')
        .evaluate((element) =>
          Object.fromEntries(
            [...element.attributes].map(({ name, value }) => [name, value]),
          ),
        ),
    ).toEqual(attributes)
    expect(problems).toEqual([])
  })

  test('loads each stylesheet once and in order', async () => {
    const directory = join(app.directory, '.output/auto/public/_nuxt')
    const files = new Map<string, string>()
    for (const file of await readdir(directory))
      if (file.endsWith('.css'))
        files.set(file, await readFile(join(directory, file), 'utf8'))
    expect(stylesheetProblems(files)).toEqual([])
    // A page brings only its own recipes.
    const css = [...files.values()].join('')
    expect(css).toContain('.ghost-calendar')
    expect(css).not.toContain('.ghost-stepper')

    const reversed = new Map(
      [...files].map(([file, text]) => [
        file,
        topLevelRules(text).reverse().join(''),
      ]),
    )
    expect(stylesheetProblems(reversed)).toContainEqual(
      expect.stringContaining('another order'),
    )
    expect(
      stylesheetProblems(new Map([...files, ['copy.css', css]])),
    ).toContainEqual(expect.stringContaining('copy.css repeats'))
  })

  test('keeps the types of the package', async () => {
    const declarations = await readFile(
      join(app.directory, '.nuxt/auto/components.d.ts'),
      'utf8',
    )
    expect(declarations).toMatch(
      /GhostDatePicker: typeof import\("@ghostvue\/themes\/components"\)\['GhostDatePicker'\]/u,
    )
  })
})
