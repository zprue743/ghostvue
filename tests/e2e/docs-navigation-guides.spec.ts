import type { Locator } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'
import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'

const guides = [
  {
    id: 'tabs/review-sections',
    exercise: async (stage: Locator) => {
      const list = stage.getByRole('tablist', { name: 'Release review' })
      const overview = list.getByRole('tab', { name: 'Overview' })
      const checks = list.getByRole('tab', { name: 'Release checks' })
      await expect(list).toHaveAttribute('aria-orientation', 'vertical')
      await expect(async () => {
        await overview.press('ArrowDown')
        await expect(checks).toBeFocused({ timeout: 500 })
      }).toPass()
      await expect(overview).toHaveAttribute('aria-selected', 'true')
      await expect(checks).toHaveAttribute('aria-selected', 'false')
      await expect(stage.getByRole('tabpanel')).toContainText(
        'before publishing',
      )
      await checks.press('Enter')
      await expect(checks).toHaveAttribute('aria-selected', 'true')
      await expect(stage.getByRole('tabpanel')).toContainText(
        'Two checks remain',
      )
    },
  },
  {
    id: 'toolbar/themed',
    exercise: async (stage: Locator) => {
      const toolbar = stage.getByRole('toolbar', { name: 'Annotation tools' })
      const text = toolbar.getByRole('button', { name: 'Text' })
      const highlight = toolbar.getByRole('button', { name: 'Highlight' })
      const clear = toolbar.getByRole('button', { name: 'Clear' })
      await expect(toolbar).toHaveAttribute('aria-orientation', 'vertical')
      await expect(async () => {
        await text.press('ArrowDown')
        await expect(highlight).toBeFocused({ timeout: 500 })
      }).toPass()
      await highlight.press('Enter')
      await expect(stage.getByRole('status')).toHaveText('Added a highlight')
      await highlight.press('ArrowDown')
      await expect(clear).toBeFocused()
    },
  },
  {
    id: 'toggle-group/editor-toolbar',
    exercise: async (stage: Locator) => {
      const bold = stage.getByRole('button', { name: 'Bold' })
      const italic = stage.getByRole('button', { name: 'Italic' })
      await expect(async () => {
        await bold.press('ArrowRight')
        await expect(italic).toBeFocused({ timeout: 500 })
      }).toPass()
      await expect(italic).toHaveAttribute('aria-pressed', 'false')
      await italic.press('Space')
      await expect(italic).toHaveAttribute('aria-pressed', 'true')
      await expect(bold).toHaveAttribute('aria-pressed', 'true')
      await expect(stage.getByRole('status')).toContainText('bold, italic')
    },
  },
  {
    id: 'segmented-control/analytics-period',
    exercise: async (stage: Locator) => {
      const week = stage.getByRole('button', { name: '7d' })
      const month = stage.getByRole('button', { name: '30d' })
      await expect(async () => {
        await week.press('ArrowRight')
        await expect(month).toBeFocused({ timeout: 500 })
      }).toPass()
      await expect(week).toHaveAttribute('aria-pressed', 'true')
      await month.press('Space')
      await expect(month).toHaveAttribute('aria-pressed', 'true')
      await expect(week).toHaveAttribute('aria-pressed', 'false')
      await expect(stage.getByRole('status')).toContainText('4.12M')
    },
  },
] as const

for (const { id, exercise } of guides) {
  test(`${id} teaches the keyboard result in both hosts`, async ({
    page,
    playgroundUrl,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    const slug = id.slice(0, id.indexOf('/'))
    try {
      await page.addInitScript(() => {
        const mode = new URL(location.href).searchParams.get('appearance')
        if (mode) localStorage.setItem('vitepress-theme-appearance', mode)
      })
      for (const mode of ['light', 'dark'] as const) {
        for (const width of [390, 1280]) {
          await page.setViewportSize({ width, height: 900 })
          await page.goto(
            `${docs.url}/components/${slug}.html?appearance=${mode}`,
          )
          await expect(page.locator('html')).toHaveAttribute(
            'data-ghost-mode',
            mode,
          )
          const frame = page.locator(`[data-example-id="${id}"]`)
          await expect(frame).toHaveAttribute('data-example-layer', 'themed')
          await exercise(frame.getByTestId('ghost-example-preview'))
          if (mode === 'light' && width === 1280) {
            await openExampleSource(page, id)
            await expect(exampleSourceBlock(page, id)).toContainText(
              '@ghostvue/themes',
            )
          }
        }
        await page.goto(`${playgroundUrl}/examples.html?id=${id}&mode=${mode}`)
        await exercise(page.getByTestId('ghost-example-stage'))
      }
    } finally {
      await docs.close()
    }
  })
}
