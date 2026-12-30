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
          // As in defineThemeOutcome, which the page cannot import.
          if (!(error instanceof Error) || !('failures' in error)) {
            return `threw ${String(error)}`
          }
          return `${error.name}: ${error.message} ${JSON.stringify(
            error.failures,
            (_key, value: unknown) =>
              typeof value === 'number' ? Number(value.toFixed(6)) : value,
          )}`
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

test('a lower motion intensity does not speed up endless motion', async ({
  page,
}) => {
  await openPage(page)
  /** Computed durations, in seconds, of a loop and of a one-time transition. */
  const durations = async (css: string) => {
    await page.setContent(
      `<style>${css}
      i {
        animation: spin var(--ghost-action-spinner-duration) infinite;
        transition-duration: var(--ghost-motion-duration-fast);
      }
      </style><main data-ghost-theme="acme"><i></i></main>`,
    )
    return page.locator('i').evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        loop: Number.parseFloat(style.animationDuration),
        once: Number.parseFloat(style.transitionDuration),
      }
    })
  }

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion })
    const { loop, once } = await durations(
      defineTheme({ name: 'acme', primary: 200 }).css,
    )
    expect(loop).toBe(0.7)
    for (const motionIntensity of [1, 0.6, 0]) {
      const theme = defineTheme({ name: 'acme', primary: 200, motionIntensity })
      const actual = await durations(theme.css)
      const label = `${String(motionIntensity)}, ${reducedMotion}`
      // At 0 an endless animation has no duration, so it does not run.
      expect(actual.loop, label).toBeCloseTo(motionIntensity === 0 ? 0 : loop)
      expect(actual.once, label).toBeCloseTo(once * motionIntensity)
    }
  }
})
