import { readFileSync } from 'node:fs'

import type { FrameLocator, Page } from '@playwright/test'

import {
  THEME_PREVIEW_PATH,
  themePreviewViews,
  type ThemePreviewTheme,
  type ThemePreviewView,
} from '../../apps/docs/.vitepress/theme/theme-studio/preview-theme'
import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'
import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/*
 * The app that Theme Studio shows in a frame: it takes its theme from the page
 * around it, and each of its views works on a phone and on a desktop.
 */

const studio: ThemePreviewTheme = {
  name: 'studio',
  mode: 'dark',
  css: defineTheme({
    name: 'studio',
    primary: 200,
    // One color for each kind of layer, so a layer with another theme shows.
    overrides: {
      'elevation.2.bg': { light: '#fefcf8', dark: '#101418' },
      'elevation.3.bg': { light: '#fefcf8', dark: '#121820' },
      'elevation.4.bg': { light: '#fefcf8', dark: '#141c28' },
    },
  }).css,
}

/** Opens a docs page and puts the preview in it, as Theme Studio does. */
async function framePreview(
  page: Page,
  docsUrl: string,
): Promise<FrameLocator> {
  await page.goto(`${docsUrl}/warnings`)
  await page.evaluate(
    ({ src, theme }) => {
      const frame = document.createElement('iframe')
      frame.title = 'Preview'
      frame.style.cssText = 'position: fixed; inset: 0; z-index: 999'
      frame.width = '100%'
      frame.height = '100%'
      window.addEventListener('message', ({ data, source }) => {
        if (
          source === frame.contentWindow &&
          (data as { type?: string }).type === 'ghostvue-theme-preview:ready'
        ) {
          frame.contentWindow?.postMessage(
            { ...theme, type: 'ghostvue-theme-preview:theme' },
            window.location.origin,
          )
        }
      })
      frame.src = src
      document.body.append(frame)
    },
    { src: THEME_PREVIEW_PATH, theme: studio },
  )
  return page.frameLocator('iframe[title="Preview"]')
}

function themeOf(page: Page) {
  return page.evaluate(() => {
    const { ghostTheme, ghostMode } = document.documentElement.dataset
    const style = getComputedStyle(document.documentElement)
    return {
      name: ghostTheme,
      mode: ghostMode,
      primary: style.getPropertyValue('--ghost-action-primary-bg'),
    }
  })
}

async function openView(
  page: Page,
  docsUrl: string,
  view: ThemePreviewView,
): Promise<void> {
  await page.goto(`${docsUrl}${THEME_PREVIEW_PATH}#${view}`)
  await expect(page.locator(readySign[view]).first()).toBeVisible()
}

/** Something that each view shows once its code has loaded. */
const readySign: Record<ThemePreviewView, string> = {
  overview: '.overview__stats',
  billing: 'main table',
  deployments: '.deploy-console',
  settings: 'main form',
  components: '.gallery',
}

test.describe('Theme Studio preview', () => {
  test('shows the theme it is given, also in its dialog, menu and tooltip', async ({
    page,
    docsUrl,
  }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      window.localStorage.setItem('ghost-docs-theme', 'mono')
    })
    const app = await framePreview(page, docsUrl)
    const docsTheme = await themeOf(page)
    expect(docsTheme).toMatchObject({ name: 'mono', mode: 'light' })

    // The theme saved for the docs is not the one in the frame.
    const host = app.locator('html')
    await expect(host).toHaveAttribute('data-ghost-theme', 'studio')
    await expect(host).toHaveAttribute('data-ghost-mode', 'dark')

    const info = app.getByRole('button', { name: 'About spending' })
    await info.focus()
    const tooltip = app.getByRole('tooltip')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toHaveCSS('background-color', 'rgb(16, 20, 24)')
    await page.keyboard.press('Escape')

    await app.getByRole('button', { name: 'Rollout actions' }).press('Enter')
    await expect(app.getByRole('menu')).toHaveCSS(
      'background-color',
      'rgb(18, 24, 32)',
    )
    await page.keyboard.press('Escape')

    await app.getByRole('button', { name: 'New deployment' }).press('Enter')
    await expect(app.getByRole('dialog')).toHaveCSS(
      'background-color',
      'rgb(20, 28, 40)',
    )

    expect(await themeOf(page)).toEqual(docsTheme)
  })

  test('opens with the default theme, whatever the docs have saved', async ({
    page,
    docsUrl,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('ghost-docs-theme', 'mono')
      window.localStorage.setItem('vitepress-theme-appearance', 'dark')
    })
    await openView(page, docsUrl, 'overview')
    expect(await themeOf(page)).toMatchObject({
      name: 'default',
      mode: undefined,
    })
  })

  for (const { id, title } of themePreviewViews) {
    for (const width of [390, 1280]) {
      for (const mode of ['light', 'dark'] as const) {
        test(`${title} fits and passes axe at ${String(width)}px in ${mode} mode`, async ({
          page,
          docsUrl,
        }) => {
          // About 5,000 elements for axe to look at, against 500 in the others.
          test.slow(id === 'components')
          await page.setViewportSize({ width, height: 900 })
          await page.emulateMedia({
            colorScheme: mode,
            reducedMotion: 'reduce',
          })
          await openView(page, docsUrl, id)
          await expect(page.getByRole('heading', { level: 1 })).toHaveText(
            title,
          )
          expect(
            await page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            ),
          ).toBe(0)
          await expectNoAxeViolations(page, { mode })
        })
      }

      test(`Tab goes through ${title} and out again at ${String(width)}px`, async ({
        page,
        docsUrl,
      }) => {
        test.slow(id === 'components')
        await page.setViewportSize({ width, height: 900 })
        await openView(page, docsUrl, id)
        const last = page.locator('body > [data-end]')
        await page.evaluate(() => {
          const end = document.createElement('button')
          end.dataset['end'] = ''
          end.textContent = 'End'
          document.body.append(end)
        })
        const stops: string[] = []
        const hidden: string[] = []
        while (
          !(await last.evaluate((end) => end === document.activeElement))
        ) {
          await page.keyboard.press('Tab')
          const stop = await page.evaluate(() => {
            const element = document.activeElement ?? document.body
            const { width: inline, height: block } =
              element.getBoundingClientRect()
            return {
              name: element.outerHTML.slice(0, 160),
              visible: inline > 0 && block > 0,
            }
          })
          stops.push(stop.name)
          if (!stop.visible) hidden.push(stop.name)
          expect(stops.length, 'Tab never leaves the view').toBeLessThan(500)
        }
        expect(stops.length).toBeGreaterThan(5)
        expect(hidden).toEqual([])
      })
    }
  }

  test('changes view from the keyboard on a phone', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openView(page, docsUrl, 'overview')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused()
    await page.keyboard.press('Enter')
    const link = page.getByRole('link', { name: 'Settings' })
    await expect(link).toBeVisible()
    await link.press('Enter')
    const heading = page.getByRole('heading', { level: 1, name: 'Settings' })
    await expect(heading).toBeVisible()
    await expect(link).toBeHidden()
    await expect(heading).toBeFocused()
    await expect(page.locator(readySign.settings).first()).toBeVisible()
  })

  test('stays out of the docs pages, search and the llms files', async ({
    page,
    docsUrl,
  }) => {
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    await page.goto(`${docsUrl}/getting-started`, { waitUntil: 'networkidle' })
    await page.keyboard.press('ControlOrMeta+k')
    await page.locator('.VPLocalSearchBox input').fill('Tideline preview')
    await expect(page.locator('.VPLocalSearchBox')).toBeVisible()
    expect(requests.length).toBeGreaterThan(5)
    expect(requests.filter((url) => url.includes(THEME_PREVIEW_PATH))).toEqual(
      [],
    )
    await expect(page.locator(`a[href*="${THEME_PREVIEW_PATH}"]`)).toHaveCount(
      0,
    )

    const dist = 'apps/docs/.vitepress/dist'
    for (const file of ['llms.txt', 'llms-full.txt']) {
      expect(readFileSync(`${dist}/${file}`, 'utf8')).not.toContain(
        THEME_PREVIEW_PATH,
      )
    }
    expect(
      readFileSync(`${dist}${THEME_PREVIEW_PATH}index.html`, 'utf8'),
    ).toContain('<meta name="robots" content="noindex" />')
  })
})
