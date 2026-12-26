import { expect, test, type Locator, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The CommandPalette guide leads with themed command search (#447): the
 * themed palette opens from its trigger or an app-owned Mod+J shortcut, and
 * the themed async page search shows loading and empty feedback. The headless
 * palette and the virtualized fixture sit under the Advanced section. These
 * checks run the keyboard path in the built guide at phone and desktop widths
 * in light and dark, and in the standalone playground host.
 */

const LEAD_ID = 'command-palette/themed'
const ASYNC_ID = 'command-palette/async'

async function openGuide(page: Page, url: string, mode: 'light' | 'dark') {
  await page.addInitScript((appearance) => {
    localStorage.setItem('vitepress-theme-appearance', appearance)
  }, mode)
  await page.goto(`${url}/components/command-palette.html`)
  await expect(page.locator('html')).toHaveAttribute('data-ghost-mode', mode)
}

/** The live preview of one example; the source disclosure repeats text. */
function preview(page: Page, id: string): Locator {
  return page.locator(
    `[data-example-id="${id}"] [data-testid="ghost-example-preview"]`,
  )
}

async function expectActive(page: Page, input: Locator, name: string) {
  const option = page.getByRole('option', { name, exact: true })
  await expect(option).toHaveAttribute('aria-selected', 'true')
  const id = await option.getAttribute('id')
  expect(id).toBeTruthy()
  await expect(input).toHaveAttribute('aria-activedescendant', id ?? '')
}

/**
 * Open the lead palette with Mod+J, run "Switch to light theme" with the
 * keyboard, and check the visible result, focus return and empty feedback.
 */
async function runLeadFromShortcut(page: Page, root: Locator) {
  const trigger = root.getByRole('button', { name: /Search commands/ })
  const dialog = page.getByRole('dialog', { name: 'Commands' })
  const input = page.getByRole('combobox', { name: 'Commands' })

  // Static pages hydrate after load; retry until the listener is attached.
  await trigger.focus()
  await expect(async () => {
    await page.keyboard.press('ControlOrMeta+j')
    await expect(dialog).toBeVisible({ timeout: 500 })
  }).toPass()
  await expect(dialog).toHaveAttribute('data-themed', '')
  await expect(input).toBeFocused()
  // The site search owns Mod+K; Mod+J opens only the palette.
  await expect(page.locator('.VPLocalSearchBox')).toHaveCount(0)

  await input.pressSequentially('theme')
  await expect(dialog.getByRole('option')).toHaveCount(2)
  await page.keyboard.press('End')
  await expectActive(page, input, 'Switch to light theme')
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(root.locator('output')).toHaveText('Switch to light theme')
  await expect(trigger).toBeFocused()

  await page.keyboard.press('ControlOrMeta+j')
  await expect(input).toBeFocused()
  await input.pressSequentially('zzz')
  await expect(dialog.getByRole('option')).toHaveCount(0)
  await expect(dialog.getByText('No commands found.')).toBeVisible()
  await expect(dialog.locator('[data-part="announcer"]')).toHaveText(
    'No results available',
  )
}

test.describe('docs CommandPalette guide', () => {
  test('leads with themed examples, moves headless samples to Advanced, and keeps anchors', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/command-palette.html`)

      const ids = await page
        .locator('.vp-doc [data-example-id]')
        .evaluateAll((elements) =>
          elements.map((element) => [
            element.getAttribute('data-example-id'),
            element.getAttribute('data-example-layer'),
          ]),
        )
      expect(ids).toEqual([
        [LEAD_ID, 'themed'],
        ['command-palette/nested-pages', 'themed'],
        [ASYNC_ID, 'themed'],
        ['command-palette/basic', 'headless'],
        ['command-palette/virtualized', 'headless'],
      ])

      const afterAdvanced = await page.evaluate(() => {
        const advanced = document.getElementById(
          'advanced-headless-composition',
        )
        return ['command-palette/basic', 'command-palette/virtualized'].map(
          (id) => {
            const example = document.querySelector(`[data-example-id="${id}"]`)
            return Boolean(
              advanced &&
              example &&
              advanced.compareDocumentPosition(example) &
                Node.DOCUMENT_POSITION_FOLLOWING,
            )
          },
        )
      })
      expect(afterAdvanced).toEqual([true, true])

      // The headless shortcut sample is linked from the reference page.
      await expect(
        page
          .locator(
            '#keyboard-shortcut ~ p a[href*="/reference/vue/ghost-command-palette"]',
          )
          .first(),
      ).toBeVisible()

      for (const anchor of [
        'basic-use',
        'keyboard-shortcut',
        'empty-results',
        'activation-and-close',
        'nested-pages',
        'accessible-name',
        'themed-use',
        'async-search',
        'accessibility',
        'advanced-headless-composition',
        'large-command-sets',
        'styling-hooks',
        'api',
        'parts',
        'specification',
      ]) {
        await expect(page.locator(`.vp-doc [id="${anchor}"]`)).toHaveCount(1)
      }
    } finally {
      await docs.close()
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    for (const { width, height } of [
      { width: 320, height: 800 },
      { width: 1280, height: 900 },
    ]) {
      test(`Mod+J runs a themed command and async search reports loading and empty results in ${mode} mode at ${String(width)}px`, async ({
        page,
      }) => {
        const docs = await startStaticServer('apps/docs/.vitepress/dist')
        try {
          await page.setViewportSize({ width, height })
          await page.emulateMedia({ reducedMotion: 'reduce' })
          await openGuide(page, docs.url, mode)

          const lead = preview(page, LEAD_ID)
          await lead.scrollIntoViewIfNeeded()
          await runLeadFromShortcut(page, lead)

          // The open palette fits the viewport and follows the docs mode.
          const dialog = page.getByRole('dialog', { name: 'Commands' })
          const box = await dialog.boundingBox()
          expect(box).not.toBeNull()
          expect((box?.x ?? -1) >= 0).toBe(true)
          expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width)
          const results = await new AxeBuilder({ page })
            .include('[role="dialog"]')
            .analyze()
          expect(results.violations).toEqual([])
          await page.keyboard.press('Escape')
          await expect(dialog).toBeHidden()

          const asyncRoot = preview(page, ASYNC_ID)
          await asyncRoot.scrollIntoViewIfNeeded()
          const trigger = asyncRoot.getByRole('button', {
            name: 'Search pages',
          })
          await trigger.click()
          const pages = page.getByRole('dialog', { name: 'Search pages' })
          const input = page.getByRole('combobox', { name: 'Search pages' })
          await expect(input).toBeFocused()
          await input.pressSequentially('on', { delay: 10 })
          await expect(pages.getByRole('listbox')).toHaveAttribute(
            'aria-busy',
            'true',
          )
          await expect(pages.getByText('Searching pages…')).toBeVisible()
          await expect(pages.getByRole('option')).toHaveCount(2)
          await expect(pages.getByText('Searching pages…')).toBeHidden()
          await input.pressSequentially('zzz')
          await expect(pages.getByText('No pages match “onzzz”.')).toBeVisible()
          await expect(pages.locator('[data-part="announcer"]')).toHaveText(
            'No results available',
          )
          const empty = await new AxeBuilder({ page })
            .include('[role="dialog"]')
            .analyze()
          expect(empty.violations).toEqual([])
          await page.keyboard.press('Escape')
          await expect(pages).toBeHidden()
          await expect(trigger).toBeFocused()

          const pageOverflow = await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          )
          expect(pageOverflow).toBeLessThanOrEqual(1)
        } finally {
          await docs.close()
        }
      })
    }
  }

  test('the standalone playground host runs the same lead palette', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.setViewportSize({ width: 320, height: 800 })
      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(LEAD_ID)}`,
      )
      await runLeadFromShortcut(page, page.getByTestId('ghost-example-preview'))
    } finally {
      await playground.close()
    }
  })

  test('async search never opens an outdated page, by key or pointer, and can retry', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(ASYNC_ID)}`,
      )
      const root = page.getByTestId('ghost-example-preview')
      const trigger = root.getByRole('button', { name: 'Search pages' })
      const opened = root.locator('output')
      const dialog = page.getByRole('dialog', { name: 'Search pages' })
      const input = page.getByRole('combobox', { name: 'Search pages' })
      const listbox = dialog.getByRole('listbox')
      const roadmap = dialog.getByRole('option', { name: 'Roadmap Product' })
      const axe = async () => {
        const results = await new AxeBuilder({ page })
          .include('[role="dialog"]')
          .analyze()
        expect(results.violations).toEqual([])
      }

      // "z" matches nothing, so the highlighted Roadmap is outdated at once.
      await trigger.click()
      await expect(input).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expectActive(page, input, 'Roadmap Product')
      await page.keyboard.press('z')
      await page.keyboard.press('Enter')
      await expect(listbox).toHaveAttribute('aria-busy', 'true')
      await expect(roadmap).toHaveAttribute('aria-disabled', 'true')
      await expect(input).not.toHaveAttribute('aria-activedescendant')
      await roadmap.dispatchEvent('click')
      await axe()
      await expect(dialog.getByRole('option')).toHaveCount(0)
      await expect(dialog).toBeVisible()
      await expect(input).toBeFocused()
      await expect(opened).toHaveText('Nothing yet')

      // Once the results settle, the same keys open exactly one page.
      await page.keyboard.press('Backspace')
      await expect(dialog.getByRole('option')).toHaveCount(6)
      await expect(listbox).not.toHaveAttribute('aria-busy')
      await page.keyboard.press('ArrowDown')
      await expectActive(page, input, 'Roadmap Product')
      await page.keyboard.press('Enter')
      await expect(dialog).toBeHidden()
      await expect(opened).toHaveText('Roadmap')
      await expect(trigger).toBeFocused()

      // A failed search offers only the local retry, which keeps the palette.
      await root
        .getByRole('switch', { name: 'Fail searches until I retry' })
        .press('Space')
      await trigger.click()
      await expect(input).toBeFocused()
      await input.pressSequentially('pric')
      await expect(dialog.getByRole('option')).toHaveCount(1)
      await expect(dialog.locator('[data-part="announcer"]')).toHaveText(
        'Search failed. Try again is available.',
      )
      await axe()
      await page.keyboard.press('ArrowDown')
      await expectActive(page, input, 'Try again')
      await page.keyboard.press('Enter')
      await expect(
        dialog.getByRole('option', { name: 'Pricing experiments Growth' }),
      ).toBeVisible()
      await expect(input).toBeFocused()
      await expect(opened).toHaveText('Roadmap')
      await page.keyboard.press('ArrowDown')
      await expectActive(page, input, 'Pricing experiments Growth')
      await page.keyboard.press('Enter')
      await expect(dialog).toBeHidden()
      await expect(opened).toHaveText('Pricing experiments')
      await expect(trigger).toBeFocused()
    } finally {
      await playground.close()
    }
  })

  test('the source disclosure teaches the themed shortcut and async search', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/command-palette.html`)
      await openExampleSource(page, LEAD_ID)
      const lead = exampleSourceBlock(page, LEAD_ID)
      await expect(lead).toBeVisible()
      await expect(lead).toContainText("} from '@ghostvue/themes'")
      await expect(lead).toContainText(
        "import { useGhostHotkeys } from '@ghostvue/vue'",
      )
      await expect(lead).toContainText("keys: ['mod', 'j']")
      await expect(lead).toContainText('palette.value?.open()')
      await expect(lead).toContainText('aria-keyshortcuts="Control+J Meta+J"')

      await openExampleSource(page, ASYNC_ID)
      const search = exampleSourceBlock(page, ASYNC_ID)
      await expect(search).toContainText("} from '@ghostvue/themes'")
      await expect(search).toContainText('useGhostCommandPaletteAsyncSearch')
      await expect(search).toContainText('isLatest(requestId)')
      await expect(search).toContainText(':disabled="loading"')
      await expect(search).toContainText('GhostCommandPaletteEmpty')
      await expect(search).not.toContainText('@ghostvue/vue')
    } finally {
      await docs.close()
    }
  })
})
