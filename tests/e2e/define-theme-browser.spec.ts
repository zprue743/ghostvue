import { expect, test, type Page } from '@playwright/test'

import { bundleBrowserDefine } from '../../packages/themes/scripts/lib/define-bundles.js'
import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'
import {
  defineThemeInputs,
  defineThemeOutcome,
} from '../fixtures/define-theme-inputs.js'

/*
 * `@ghostvue/themes/define/browser` in a real browser (ADR 0008): it must
 * return exactly what the Node generator returns, and the sheet must apply.
 * Engines may round Math functions differently, so the comparison also runs
 * in Firefox and WebKit.
 */

const origin = 'http://define-theme.test'

/** An empty page that can `import()` the published browser bundle. */
async function openPage(page: Page) {
  const { outputFiles } = await bundleBrowserDefine({ write: false })
  await page.route(`${origin}/**`, (route) =>
    route.request().url().endsWith('/define-browser.js')
      ? route.fulfill({
          contentType: 'text/javascript',
          body: outputFiles[0]?.text ?? '',
        })
      : route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><title>defineTheme</title><main data-ghost-theme="acme"></main>',
        }),
  )
  await page.goto(origin)
}

test('returns what the Node generator returns @cross-browser', async ({
  page,
}) => {
  await openPage(page)
  const actual = await page.evaluate(
    async ({ inputs, url }) => {
      const { defineTheme } = (await import(url)) as {
        defineTheme: (input: unknown) => object
      }
      return inputs.map((input) => {
        try {
          return JSON.stringify(defineTheme(input))
        } catch (error) {
          return error instanceof Error
            ? `${error.name}: ${error.message}`
            : `threw ${String(error)}`
        }
      })
    },
    { inputs: defineThemeInputs, url: `${origin}/define-browser.js` },
  )

  const different = defineThemeInputs.filter(
    (input, index) => actual[index] !== defineThemeOutcome(defineTheme, input),
  )
  expect(different).toEqual([])
  expect(actual).toHaveLength(defineThemeInputs.length)
})

test('previews a picked color without a build step', async ({ page }) => {
  await openPage(page)
  const preview = (primary: string) =>
    page.evaluate(
      async ({ primary, url }) => {
        const { defineTheme } = (await import(url)) as {
          defineTheme: (input: object) => { css: string }
        }
        let style = document.querySelector('style')
        if (!style) {
          style = document.createElement('style')
          document.head.append(style)
        }
        style.textContent = defineTheme({ name: 'acme', primary }).css
        const host = document.querySelector('main')
        return host
          ? getComputedStyle(host).getPropertyValue('--ghost-action-primary-bg')
          : null
      },
      { primary, url: `${origin}/define-browser.js` },
    )
  const expected = (primary: string) =>
    defineTheme({ name: 'acme', primary }).tokens.find(
      (token) => token.name === 'action.primary.bg',
    )?.value.light

  await page.emulateMedia({ colorScheme: 'light' })
  expect(await preview('#0f766e')).toBe(expected('#0f766e'))
  expect(await preview('#1d4ed8')).toBe(expected('#1d4ed8'))
  expect(expected('#0f766e')).not.toBe(expected('#1d4ed8'))
})
