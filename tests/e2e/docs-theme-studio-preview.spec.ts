import { readdirSync, readFileSync } from 'node:fs'

import type { FrameLocator, Page } from '@playwright/test'

import {
  THEME_PREVIEW_PATH,
  themePreviewHash,
  themePreviewViews,
  type ThemePreviewTheme,
  type ThemePreviewView,
} from '../../apps/docs/.vitepress/theme/theme-studio/preview-theme'
import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'
import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'
import { countOverlaps } from '../support/overlaps'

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
  await page.goto(`${docsUrl}${THEME_PREVIEW_PATH}${themePreviewHash(view)}`)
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
    // The theme on the app's document at the moment it shows itself.
    await page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        if (document.body.hidden !== false) return
        document.body.dataset['firstTheme'] =
          document.documentElement.dataset['ghostTheme'] ?? ''
        observer.disconnect()
      }).observe(document, {
        attributes: true,
        attributeFilter: ['hidden'],
        subtree: true,
      })
    })
    const app = await framePreview(page, docsUrl)
    const docsTheme = await themeOf(page)
    expect(docsTheme).toMatchObject({ name: 'mono', mode: 'light' })

    // The theme saved for the docs is not the one in the frame.
    const host = app.locator('html')
    await expect(host).toHaveAttribute('data-ghost-theme', 'studio')
    await expect(host).toHaveAttribute('data-ghost-mode', 'dark')
    await expect(app.locator('body')).toHaveAttribute(
      'data-first-theme',
      'studio',
    )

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

  test('shows the default theme in a frame that gets no answer', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/warnings`)
    await page.evaluate((src) => {
      const frame = document.createElement('iframe')
      frame.src = src
      document.body.prepend(frame)
    }, THEME_PREVIEW_PATH)
    const app = page.frameLocator('iframe')
    await expect(app.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(app.locator('html')).toHaveAttribute(
      'data-ghost-theme',
      'default',
    )
  })

  test('leaves focus on the page that changes the view', async ({
    page,
    docsUrl,
  }) => {
    const app = await framePreview(page, docsUrl)
    await expect(app.locator(readySign.overview)).toBeVisible()
    await page.evaluate((hash) => {
      const button = document.createElement('button')
      button.textContent = 'Show billing'
      button.addEventListener('click', () => {
        const frame = document.querySelector('iframe')
        if (frame?.contentWindow) frame.contentWindow.location.hash = hash
      })
      document.body.append(button)
    }, themePreviewHash('billing'))
    const button = page.getByRole('button', { name: 'Show billing' })
    await button.press('Enter')
    await expect(
      app.getByRole('heading', { level: 1, name: 'Billing' }),
    ).toBeVisible()
    await expect(app.locator(readySign.billing).first()).toBeVisible()
    await expect(button).toBeFocused()
  })

  test('keeps the Components view when a link in an example is pressed', async ({
    page,
    docsUrl,
  }) => {
    await openView(page, docsUrl, 'components')
    const address = `${docsUrl}${THEME_PREVIEW_PATH}${themePreviewHash('components')}`
    const gallery = page.locator(readySign.components)
    await gallery.evaluate((element) => {
      element.dataset['same'] = ''
    })
    const same = page.locator('.gallery[data-same]')

    // A link to another page of the site.
    await page
      .getByRole('link', { name: 'Read the philosophy (inline)' })
      .click()
    // A link to a place on the page, `#billing`, that is also a view's name.
    await page.getByRole('button', { name: 'Products' }).click()
    await page
      .getByRole('link', { name: /^Billing/ })
      .last()
      .click()

    await expect(page).toHaveURL(address)
    await expect(same).toBeVisible()
    await page.reload()
    await expect(gallery).toBeVisible()
  })

  test('deploys and sends a message on Overview with the keyboard', async ({
    page,
    docsUrl,
  }) => {
    await openView(page, docsUrl, 'overview')
    const open = page.getByRole('button', { name: 'New deployment' })
    await open.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'New deployment' })
    const project = dialog.getByRole('combobox', { name: 'Project' })
    await project.press('Enter')
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(project).toContainText('edge-gateway')
    await expect(project).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Deploy' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(open).toBeFocused()
    await expect(
      page.getByText('edge-gateway goes to staging first.').first(),
    ).toBeVisible()

    const message = page.getByRole('textbox', { name: 'Message' })
    await message.focus()
    await page.keyboard.type('Done')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('log')).toContainText('Done')
    await expect(message).toHaveValue('')
    await expect(message).toBeFocused()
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
            const box = element.getBoundingClientRect()
            return {
              name: element.outerHTML.slice(0, 160),
              visible:
                element.checkVisibility({ visibilityProperty: true }) &&
                box.width > 0 &&
                box.height > 0 &&
                box.bottom > 0 &&
                box.right > 0 &&
                box.top < window.innerHeight &&
                box.left < window.innerWidth,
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

  // Components has tables that are wider than a phone with text of this size.
  for (const { id, title } of themePreviewViews) {
    if (id === 'components') continue
    test(`${title} fits a phone with twice the text size`, async ({
      page,
      docsUrl,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await openView(page, docsUrl, id)
      await page.addStyleTag({ content: 'html { font-size: 200% }' })
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
        )
        .toBe(0)
    })
  }

  test('keeps names and badges apart in Overview with twice the text size', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openView(page, docsUrl, 'overview')
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    const events = page.locator('.overview-event')
    const texts = events.locator('strong, .ghost-badge')
    await expect(texts).toHaveCount(2 * (await events.count()))
    expect(await countOverlaps(texts)).toBe(0)
  })

  test('keeps the metrics apart in Billing with large text', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openView(page, docsUrl, 'billing')
    const amounts = page.locator('.billing-metrics__amount')
    await expect(amounts).toHaveCount(3)
    for (const size of ['100%', '140%', '200%']) {
      await page.addStyleTag({ content: `html { font-size: ${size} }` })
      expect(await countOverlaps(amounts), size).toBe(0)
    }
  })

  test('gives the date of a selected invoice the color of its row in forced colors', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ forcedColors: 'active' })
    await openView(page, docsUrl, 'billing')
    const row = page.getByRole('row').filter({ hasText: 'INV-1050' })
    await row.getByRole('checkbox').check()
    const color = await row
      .getByRole('cell', { name: 'Northstar Studio', exact: true })
      .evaluate((cell) => getComputedStyle(cell).color)
    await expect(row.getByText('Nov 18, 2026')).toHaveCSS('color', color)
  })

  test('keeps names in one piece in Billing with twice the text size', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openView(page, docsUrl, 'billing')
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    const name = page.getByRole('cell', { name: 'Lumen Works', exact: true })
    // Two words need two lines at most. They took a line for each letter.
    expect(
      await name.evaluate((cell) => {
        const text = document.createRange()
        text.selectNodeContents(cell)
        const line = Number.parseFloat(getComputedStyle(cell).lineHeight)
        return Math.round(text.getBoundingClientRect().height / line)
      }),
    ).toBeLessThanOrEqual(2)
  })

  for (const { width, mode } of [
    { width: 1280, mode: 'light' },
    { width: 390, mode: 'dark' },
  ] as const) {
    test(
      `Overview at ${String(width)}px in ${mode} mode`,
      { tag: '@visual' },
      async ({ page, docsUrl }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
        await openView(page, docsUrl, 'overview')
        await page.evaluate(() => document.fonts.ready)
        await expect(page).toHaveScreenshot(
          `overview-${String(width)}-${mode}.png`,
          { fullPage: true },
        )
      },
    )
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
    expect(requests.length).toBeGreaterThan(5)
    expect(requests.filter((url) => url.includes(THEME_PREVIEW_PATH))).toEqual(
      [],
    )
    await page.keyboard.press('ControlOrMeta+k')
    const search = page.locator('.VPLocalSearchBox')
    await search.locator('input').fill('Tideline preview')
    await expect(search.locator('.result').first()).toBeVisible()
    await expect(page.locator(`a[href*="${THEME_PREVIEW_PATH}"]`)).toHaveCount(
      0,
    )

    // Words that only the Overview screen has, so no docs file bundles it.
    const words = 'media-worker failed and needs a look'
    const dist = 'apps/docs/.vitepress/dist'
    const files = [
      ...readdirSync(dist)
        .filter((name) => name.startsWith('llms'))
        .map((name) => `${dist}/${name}`),
      ...readdirSync(`${dist}/assets`, { recursive: true, encoding: 'utf8' })
        .filter((name) => name.endsWith('.js'))
        .map((name) => `${dist}/assets/${name}`),
    ]
    expect(files.length).toBeGreaterThan(100)
    expect(
      files.filter((file) => readFileSync(file, 'utf8').includes(words)),
    ).toEqual([])
    expect(
      readFileSync(`${dist}${THEME_PREVIEW_PATH}index.html`, 'utf8'),
    ).toContain('<meta name="robots" content="noindex" />')
  })
})
