import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'
import { compile } from 'tailwindcss'

/*
 * docs/themes/default.md and docs/getting-started.md give readers one line that
 * orders Tailwind's cascade layers around the theme's. This compiles
 * Tailwind v4 the way an app does, takes the line from the page, and checks
 * both things it promises: utilities restyle a themed component, and
 * Tailwind's reset does not strip one that has no utilities. The controls at
 * the end keep the fixture honest: without the line, or with the theme layer
 * before `base`, one of the two must break.
 */

const root = process.cwd()
const themeEntry = resolve(root, 'packages/themes/src/default.css')
const guides = ['docs/themes/default.md', 'docs/getting-started.md']
const tailwindDirectory = dirname(
  createRequire(import.meta.url).resolve('tailwindcss/package.json'),
)

const utilities = ['bg-none', 'bg-emerald-600', 'px-8', 'rounded-full']

/** Inlines relative imports, as a bundler does with the published sheet. */
async function bundleCss(file: string): Promise<string> {
  let css = await readFile(file, 'utf8')
  for (const [statement, path] of css.matchAll(/^@import '(\..+?)';$/gmu)) {
    const imported = await bundleCss(resolve(dirname(file), path ?? ''))
    css = css.replace(statement, () => imported)
  }
  return css
}

async function buildTailwind(): Promise<string> {
  const compiler = await compile("@import 'tailwindcss';", {
    base: tailwindDirectory,
    loadStylesheet: async () => {
      const path = resolve(tailwindDirectory, 'index.css')
      return {
        path,
        base: tailwindDirectory,
        content: await readFile(path, 'utf8'),
      }
    },
  })
  return compiler.build(utilities)
}

/** The `@layer` line inside the `<style>` element both guides tell you to add. */
async function documentedLayerLine(): Promise<string> {
  const lines: string[] = []
  for (const guide of guides) {
    const markdown = await readFile(resolve(root, guide), 'utf8')
    const line =
      /<style>\s*(@layer [^;]*\bghostvue-theme\b[^;]*;)\s*<\/style>/u.exec(
        markdown,
      )?.[1]
    expect(line, `${guide} has a layer line to copy`).toBeDefined()
    lines.push(line ?? '')
  }
  expect(new Set(lines).size, 'both guides give the same line').toBe(1)
  return lines[0] ?? ''
}

/** The markup themed GhostButton and GhostInput render. */
const markup = `
  <span class="ghost-themed-scope"><button class="ghost-button" type="button" data-part="root" data-testid="plain-button">Save</button></span>
  <span class="ghost-themed-scope"><input class="ghost-input" type="text" data-part="root" data-testid="plain-input"></span>
  <span class="ghost-themed-scope"><button class="ghost-button ${utilities.join(' ')}" type="button" data-part="root" data-testid="restyled-button">Save</button></span>
  <span class="ghost-themed-scope"><button class="ghost-button bg-emerald-600" type="button" data-part="root" data-testid="gradient-button">Save</button></span>`

type Look = Record<'padding' | 'border' | 'radius' | 'color' | 'image', string>

async function looks(
  page: Page,
  layerLine: string,
  sheets: readonly string[],
): Promise<Record<string, Look>> {
  const styles = [layerLine, ...sheets].map((css) => `<style>${css}</style>`)
  await page.setContent(
    `<!doctype html><html class="ghost-theme" data-ghost-mode="light"><head>${styles.join('')}</head><body>${markup}</body></html>`,
  )
  return page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[data-testid]')].map((element) => {
        const style = getComputedStyle(element)
        return [
          element.getAttribute('data-testid') ?? '',
          {
            padding: style.paddingInlineStart,
            border: style.borderInlineStartWidth,
            radius: style.borderStartStartRadius,
            color: style.backgroundColor,
            image: style.backgroundImage,
          },
        ]
      }),
    ),
  )
}

test.describe('Tailwind CSS v4 layer order', () => {
  let tailwind = ''
  let theme = ''
  let layerLine = ''

  test.beforeAll(async () => {
    ;[tailwind, theme, layerLine] = await Promise.all([
      buildTailwind(),
      bundleCss(themeEntry),
      documentedLayerLine(),
    ])
  })

  for (const themeFirst of [false, true]) {
    test(`the documented line works with ${themeFirst ? 'the theme' : 'Tailwind'} loaded first`, async ({
      page,
    }) => {
      const untouched = await looks(page, '', [theme])
      const actual = await looks(
        page,
        layerLine,
        themeFirst ? [theme, tailwind] : [tailwind, theme],
      )

      expect(actual['plain-button']).toEqual(untouched['plain-button'])
      expect(actual['plain-input']).toEqual(untouched['plain-input'])

      expect(actual['restyled-button']?.padding).toBe('32px')
      expect(actual['restyled-button']?.image).toBe('none')
      expect(actual['restyled-button']?.color).toContain('oklch(0.596')
      expect(
        Number.parseFloat(actual['restyled-button']?.radius ?? ''),
      ).toBeGreaterThan(1000)

      // Why the guide asks for bg-none: the fill is an image over the color.
      expect(actual['gradient-button']?.color).toContain('oklch(0.596')
      expect(actual['gradient-button']?.image).toContain('gradient')
    })
  }

  test('other orders lose the utilities or the theme', async ({ page }) => {
    const untouched = await looks(page, '', [theme])

    const tailwindFirst = await looks(page, '', [tailwind, theme])
    expect(tailwindFirst['restyled-button']).toEqual(untouched['plain-button'])

    const themeFirst = await looks(page, '', [theme, tailwind])
    expect(themeFirst['plain-button']?.padding).toBe('0px')
    expect(themeFirst['plain-input']?.border).toBe('0px')

    const themeBeforeBase = await looks(
      page,
      '@layer ghostvue-theme, theme, base, components, utilities;',
      [tailwind, theme],
    )
    expect(themeBeforeBase['plain-button']?.padding).toBe('0px')
  })
})
