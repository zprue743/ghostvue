import { readFile } from 'node:fs/promises'

import type { Download, FrameLocator, Locator, Page } from '@playwright/test'

import {
  defineTheme,
  type DefineThemeInput,
} from '../../packages/themes/scripts/lib/define-theme.js'
import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/*
 * Themes that go out of Theme Studio and come back, on the built site. What the
 * formats contain is in tests/integration/theme-studio-files.test.ts.
 */

const STORAGE_KEY = 'ghost-theme-studio'

const brand: DefineThemeInput = {
  name: 'harbor',
  primary: '#0f766e',
  neutralTint: 'none',
  status: { info: '#5b6b3a' },
  roundness: 0.35,
  density: 'compact',
  fontFamily: '"Harbor */ Sans", system-ui, sans-serif',
  overrides: { 'surface.bg': { light: '#fffdf8', dark: '#12100c' } },
}

/** Saves settings as the work of an earlier visit. */
async function saveWork(page: Page, settings: DefineThemeInput): Promise<void> {
  await page.addInitScript(
    ([key, work]) => {
      if (window.top === window && !window.localStorage.getItem(key)) {
        window.localStorage.setItem(key, work)
      }
    },
    [
      STORAGE_KEY,
      JSON.stringify({ state: { start: 'default', settings } }),
    ] as const,
  )
}

function preview(page: Page): FrameLocator {
  return page.frameLocator('.theme-studio__frame')
}

async function expectTheme(
  page: Page,
  settings: DefineThemeInput,
): Promise<void> {
  const { css } = defineTheme(settings)
  await expect
    .poll(async () => {
      const shown = await preview(page)
        .locator('head style')
        .last()
        .evaluate((style) => style.textContent)
      return shown === css
    })
    .toBe(true)
}

async function openStudio(page: Page, docsUrl: string): Promise<void> {
  await page.goto(`${docsUrl}/themes/studio`)
  await expect(preview(page).locator('.overview__stats')).toBeVisible()
}

async function openDialog(
  page: Page,
  button: 'Export' | 'Open',
): Promise<Locator> {
  await page.getByRole('button', { name: button, exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  return dialog
}

async function textOf(download: Promise<Download>): Promise<string> {
  return readFile(await (await download).path(), 'utf8')
}

/** Every public variable of the theme as `element` has it. */
function variablesOf(element: Locator, names: string[]) {
  return element.evaluate((node, list) => {
    const style = getComputedStyle(node)
    return Object.fromEntries(
      list.map((name) => [name, style.getPropertyValue(name)]),
    )
  }, names)
}

function status(page: Page): Locator {
  return page.locator('.theme-studio__message')
}

test.describe('Theme Studio files', () => {
  test('the downloaded CSS makes an app look like the preview', async ({
    page,
    docsUrl,
    context,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await saveWork(page, brand)
    await openStudio(page, docsUrl)
    await expectTheme(page, brand)

    const dialog = await openDialog(page, 'Export')
    const started = page.waitForEvent('download')
    await dialog.getByRole('button', { name: 'Download CSS' }).click()
    expect((await started).suggestedFilename()).toBe('harbor.css')
    await expect(dialog.getByRole('status').last()).toHaveText(
      'harbor.css is saved to your downloads.',
    )
    const css = await textOf(started)
    expect(css.slice(css.indexOf('*/\n') + 3)).toBe(defineTheme(brand).css)

    // An app with GhostVue's own styles and nothing else, set up as the dialog
    // says: this one is the preview app outside of its frame.
    const html = await dialog.getByText('<html lang="en"').innerText()
    await page.keyboard.press('Escape')
    const app = await context.newPage()
    await app.emulateMedia({ reducedMotion: 'reduce' })
    await app.goto(`${docsUrl}/theme-studio-preview/`)
    await expect(app.locator('.overview__stats')).toBeVisible()
    await app.addStyleTag({ content: css })
    await app.locator('html').evaluate((root, tag) => {
      for (const [, name = '', value = ''] of tag.matchAll(/([\w-]+)="(.*?)"/g))
        root.setAttribute(name, value)
    }, html)

    const names = [...new Set(css.match(/--ghost-[\w-]+(?=:)/g))]
    expect(names.length).toBeGreaterThan(200)
    for (const mode of ['light', 'dark'] as const) {
      await page
        .getByRole('group', { name: 'Mode of the preview' })
        .getByRole('button', { name: mode === 'light' ? 'Light' : 'Dark' })
        .click()
      await expect(preview(page).locator('html')).toHaveAttribute(
        'data-ghost-mode',
        mode,
      )
      // The app has no mode of its own, so it follows the device.
      await app.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
      for (const root of [app, preview(page)]) {
        await root
          .getByRole('button', { name: 'New deployment' })
          .press('Enter')
      }
      for (const part of ['html', '[role="dialog"]']) {
        const expected = await variablesOf(preview(page).locator(part), names)
        expect(expected['--ghost-action-primary-bg']).not.toBe('')
        expect(await variablesOf(app.locator(part), names)).toEqual(expected)
      }
      for (const root of [app, preview(page)]) {
        const cancel = root.getByRole('dialog').getByRole('button', {
          name: 'Cancel',
        })
        await cancel.press('Enter')
        await expect(root.getByRole('dialog')).toHaveCount(0)
      }
    }
  })

  test('a file, dropped or chosen, brings the settings back', async ({
    page,
    docsUrl,
  }) => {
    await saveWork(page, brand)
    await openStudio(page, docsUrl)
    await expectTheme(page, brand)
    const exporting = await openDialog(page, 'Export')
    const downloads: Record<string, string> = {}
    for (const name of [
      'Download CSS',
      'Download JSON',
      'Download smaller CSS',
    ]) {
      const started = page.waitForEvent('download')
      await exporting.getByRole('button', { name }).click()
      downloads[(await started).suggestedFilename()] = await textOf(started)
    }
    expect(Object.keys(downloads)).toEqual([
      'harbor.css',
      'harbor.theme.json',
      'harbor.palette.css',
    ])
    await page.keyboard.press('Escape')

    const other: DefineThemeInput = {
      name: 'my-theme',
      primary: '#1d4ed8',
      neutralTint: '#334155',
    }
    for (const [name, text] of Object.entries(downloads)) {
      await page.getByRole('button', { name: 'Reset all' }).click()
      await expectTheme(page, other)
      const dialog = await openDialog(page, 'Open')
      if (name.endsWith('.json')) {
        const data = await page.evaluateHandle(
          ([file, content]) => {
            const transfer = new DataTransfer()
            transfer.items.add(new File([content], file))
            return transfer
          },
          [name, text] as const,
        )
        await dialog
          .locator('[data-part="dropzone"]')
          .dispatchEvent('drop', { dataTransfer: data })
      } else {
        await dialog
          .locator('input[type="file"]')
          .setInputFiles({ name, mimeType: '', buffer: Buffer.from(text) })
      }
      await expect(dialog).toBeHidden()
      await expectTheme(page, brand)
      await expect(status(page)).toHaveText(
        'harbor is open. You can undo this.',
      )
      await expect(
        page.getByRole('button', { name: 'Open', exact: true }),
      ).toBeFocused()
    }
    await page.getByRole('button', { name: 'Undo' }).click()
    await expectTheme(page, other)
  })

  test('says what is wrong with a file and what it left out', async ({
    page,
    docsUrl,
  }) => {
    await saveWork(page, brand)
    await openStudio(page, docsUrl)
    const dialog = await openDialog(page, 'Open')
    const file = dialog.locator('input[type="file"]')
    const choose = (name: string, text: string) =>
      file.setInputFiles({ name, mimeType: '', buffer: Buffer.from(text) })
    await choose('theme.png', 'x')
    await expect(dialog.getByRole('alert')).toHaveText(
      'Choose one file that ends with .css or .json.',
    )
    await choose('cut.json', '{"name":"acme","prim')
    await expect(dialog.getByRole('alert')).toHaveText(
      'The settings in this text are damaged or cut off.',
    )

    const text = dialog.getByRole('textbox', { name: 'CSS, JSON or a link' })
    await text.fill('body { color: red }')
    await dialog.getByRole('button', { name: 'Open theme' }).click()
    await expect(text).toBeFocused()
    await expect(text).toHaveAccessibleDescription(/no theme settings/)
    await expect(dialog.getByRole('alert')).toHaveText(/^This has no theme/)
    await expectTheme(page, brand)

    const hostile = {
      ...brand,
      name: 'acme',
      fontFamily: 'x; } body { display: none } y {',
      '<img src=x onerror=alert(1)>': 1,
    }
    await text.fill(
      `/* (@ghostvue/themes 0.0.1)\n * ghostvue-theme-settings: ${JSON.stringify(hostile)}\n */`,
    )
    await dialog.getByRole('button', { name: 'Open theme' }).click()
    await expect(dialog).toBeHidden()
    const kept = { ...brand, name: 'acme' }
    delete kept.fontFamily
    await expectTheme(page, kept)
    const notice = page.locator('.theme-studio__notices')
    await expect(notice).toContainText(
      'their value is wrong: <img src=x onerror=alert(1)>, Text font.',
    )
    await expect(notice).toContainText('made with @ghostvue/themes 0.0.1')
    await notice.getByRole('button', { name: 'Dismiss' }).click()
    await expect(notice.getByRole('heading')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  })

  test('a link opens the theme and an undo brings back the own work', async ({
    page,
    docsUrl,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await saveWork(page, brand)
    const requests: string[] = []
    context.on('request', (request) => requests.push(request.url()))
    await openStudio(page, docsUrl)
    await expectTheme(page, brand)
    const dialog = await openDialog(page, 'Export')
    await dialog.getByRole('button', { name: 'Copy link' }).click()
    await expect(dialog.getByText('Link copied')).toBeAttached()
    const link = await page.evaluate(() => navigator.clipboard.readText())
    expect(link).toMatch(/\/themes\/studio#theme=[\w-]+$/)
    await page.keyboard.press('Escape')

    // Someone else's work, and the link pasted into the address of their page.
    const own: DefineThemeInput = { name: 'own', primary: 300 }
    await page.evaluate(
      ([key, work]) => {
        window.localStorage.setItem(key, work)
      },
      [
        STORAGE_KEY,
        JSON.stringify({ state: { start: 'default', settings: own } }),
      ] as const,
    )
    await page.reload()
    await expectTheme(page, own)
    await page.goto(link)
    await expectTheme(page, brand)
    await expect(page).toHaveURL(/\/themes\/studio$/)
    await expect(
      page.getByRole('heading', { name: 'harbor is open' }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expectTheme(page, own)
    await expect(
      page.getByRole('heading', { name: 'harbor is open' }),
    ).toHaveCount(0)

    // Opened anew, and cut off on its way.
    const visitor = await context.newPage()
    await visitor.goto(link)
    await expectTheme(visitor, brand)
    await expect(visitor).toHaveURL(/\/themes\/studio$/)
    await visitor.reload()
    await expectTheme(visitor, brand)
    await visitor.goto(link.slice(0, -9))
    await expect(
      visitor.getByRole('heading', { name: 'The link did not open' }),
    ).toBeVisible()
    await expect(visitor.getByText(/damaged or cut off/).first()).toBeVisible()
    await expectTheme(visitor, brand)
    expect(requests.filter((url) => url.includes('theme='))).toEqual([])
  })

  test('works from the keyboard and shows the steps for each kind of app', async ({
    page,
    docsUrl,
  }) => {
    await saveWork(page, brand)
    await openStudio(page, docsUrl)
    await expectTheme(page, brand)
    const button = page.getByRole('button', { name: 'Export', exact: true })
    await button.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Export harbor' })
    await expect(dialog.getByText("import './harbor.css'")).toBeVisible()
    await expect(dialog.getByText(/^Load Harbor \*\/ Sans, /)).toBeVisible()

    const css = dialog.getByRole('button', { name: 'Download CSS' })
    for (let press = 0; press < 3; press += 1) {
      if (await css.evaluate((node) => node === document.activeElement)) break
      await page.keyboard.press('Tab')
    }
    await expect(css).toBeFocused()
    const started = page.waitForEvent('download')
    await page.keyboard.press('Enter')
    await started
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(
      dialog.getByRole('button', { name: 'Nuxt', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(dialog.getByText("'data-ghost-theme': 'harbor'")).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(button).toBeFocused()

    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Enter')
    const opening = page.getByRole('dialog', { name: 'Open a theme' })
    await expect(
      opening.getByRole('button', { name: 'Choose a file' }),
    ).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.insertText('{"name":"acme","primary":200}')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(opening).toBeHidden()
    await expectTheme(page, { name: 'acme', primary: 200 })
  })

  test('exports the last working theme while a setting has a problem', async ({
    page,
    docsUrl,
  }) => {
    await saveWork(page, brand)
    await openStudio(page, docsUrl)
    await expectTheme(page, brand)
    await page.getByRole('textbox', { name: 'Theme name' }).fill('No Name')
    await expect(
      page.getByRole('button', { name: 'Fix Theme name' }),
    ).toBeVisible()
    const dialog = await openDialog(page, 'Export')
    await expect(dialog).toHaveAccessibleName('Export harbor')
    await expect(dialog.getByText(/this is your last working/)).toBeVisible()
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`passes axe and fits a phone with large text in ${mode} mode`, async ({
      page,
      docsUrl,
    }) => {
      await page.addInitScript((appearance) => {
        window.localStorage.setItem('vitepress-theme-appearance', appearance)
      }, mode)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 390, height: 844 })
      await saveWork(page, brand)
      await openStudio(page, docsUrl)
      for (const name of ['Export', 'Open'] as const) {
        await page.addStyleTag({ content: 'html { font-size: 100% }' })
        const dialog = await openDialog(page, name)
        if (name === 'Open') {
          await dialog.getByRole('button', { name: 'Open theme' }).click()
          await expect(dialog.getByText('nothing to open')).toBeVisible()
        }
        await expectNoAxeViolations(page, { mode, include: '[role="dialog"]' })
        await page.addStyleTag({ content: 'html { font-size: 200% }' })
        expect(
          await dialog.evaluate((node) =>
            [node, ...node.querySelectorAll('.theme-export__body')].map(
              (part) => part.scrollWidth - part.clientWidth,
            ),
          ),
        ).toEqual(name === 'Export' ? [0, 0] : [0])
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      }
    })
  }
})
