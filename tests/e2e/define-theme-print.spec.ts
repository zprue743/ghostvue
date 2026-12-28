import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * `defineTheme({ print: 'light' })` (ADR 0008, "Amendment (approved): `print`
 * input"): the computed colors of a printed page are the light ones wherever a
 * dark mode is set, except inside a nested host of a theme made without it.
 */

const input = {
  primary: 200,
  overrides: { 'surface.bg': { light: '#fefcf8', dark: '#101418' } },
}
const lit = defineTheme({ ...input, name: 'lit', print: 'light' })
const kept = defineTheme({ ...input, name: 'kept' })

const fixture = `<!doctype html>
<html>
  <body>
    <div data-ghost-mode="dark">
      <div data-probe="around" data-ghost-theme="lit"></div>
    </div>
    <div data-ghost-theme="lit" data-ghost-mode="dark" data-probe="host">
      <section data-ghost-mode="dark" data-probe="inside"></section>
      <div data-ghost-theme="lit" data-ghost-mode="dark" data-probe="same theme"></div>
      <div data-ghost-theme="kept" data-probe="other theme, no mode"></div>
      <div data-ghost-theme="kept" data-ghost-mode="dark" data-probe="other theme, dark"></div>
    </div>
  </body>
</html>`

const lightColors = ['#fefcf8', 'light']
const darkColors = ['#101418', 'dark']
const printed = {
  around: lightColors,
  host: lightColors,
  inside: lightColors,
  'same theme': lightColors,
  'other theme, no mode': lightColors,
  'other theme, dark': darkColors,
}

function measure(page: Page) {
  return page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll<HTMLElement>('[data-probe]')].map(
        (element): [string, string[]] => {
          const style = getComputedStyle(element)
          return [
            element.dataset['probe'] ?? '',
            [
              style.getPropertyValue('--ghost-surface-bg').trim(),
              style.colorScheme,
            ],
          ]
        },
      ),
    ),
  )
}

async function expectPrintedLight(page: Page, sheets: string[]) {
  await page.setContent(fixture)
  for (const content of sheets) await page.addStyleTag({ content })
  await page.emulateMedia({ media: 'screen', colorScheme: 'dark' })
  const screen = await measure(page)
  expect(screen['host']).toEqual(darkColors)
  expect(screen['inside']).toEqual(darkColors)
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' })
  expect(await measure(page)).toEqual(printed)
}

test.describe('defineTheme print light', () => {
  for (const order of ['first', 'last'] as const) {
    test(`full sheets, loaded ${order}`, async ({ page }) => {
      const sheets = [lit.css, kept.css]
      await expectPrintedLight(
        page,
        order === 'first' ? sheets : sheets.reverse(),
      )
    })

    test(`palette sheets, shared sheet ${order}`, async ({ page }) => {
      const shared = await readFile(
        resolve(
          process.cwd(),
          'packages/themes/src/generated/palettes/shared.css',
        ),
        'utf8',
      )
      const sheets = [shared, lit.paletteCss, kept.paletteCss]
      await expectPrintedLight(
        page,
        order === 'first' ? sheets : sheets.reverse(),
      )
    })
  }
})
