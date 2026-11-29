import { expect, playgroundTest as test } from '../support/playground'
import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'

const guides = [
  {
    slug: 'dialog',
    example: 'edit-profile',
    trigger: 'Edit profile',
    panel: 'Edit profile',
  },
  {
    slug: 'drawer',
    example: 'themed',
    trigger: 'Inspect order',
    panel: 'Order #4182',
  },
  {
    slug: 'popover',
    example: 'share-settings',
    trigger: 'Share',
    panel: 'Share “Q3 launch plan”',
  },
  {
    slug: 'hover-card',
    example: 'themed',
    trigger: '@ghostvue/themes',
    panel: '',
  },
] as const

for (const {
  slug,
  example,
  trigger: triggerName,
  panel: panelName,
} of guides) {
  test(`${slug} guide gives the themed overlay and headless example distinct places`, async ({
    page,
    playgroundUrl,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    const id = `${slug}/${example}`
    const exercise = async (): Promise<void> => {
      const trigger = page.getByRole('button', {
        name: triggerName,
        exact: true,
      })
      const panel = page.getByRole(
        'dialog',
        panelName ? { name: panelName } : {},
      )
      await expect(async () => {
        if (await panel.isVisible()) return
        if (slug === 'hover-card') {
          await trigger.blur()
          await trigger.focus()
        } else {
          await trigger.press('Enter')
        }
        await expect(panel).toBeVisible({ timeout: 800 })
      }).toPass()
      await expect(panel).toBeInViewport()
      await page.keyboard.press('Escape')
      await expect(panel).toBeHidden()
      await expect(trigger).toBeFocused()
    }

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
          const main = page.locator('.vp-doc')
          await expect(
            main.locator('[data-example-id]').first(),
          ).toHaveAttribute('data-example-id', id)
          await expect(
            main
              .locator(
                '#advanced-headless-composition ~ #basic-use ~ [data-example-id]',
              )
              .first(),
          ).toHaveAttribute('data-example-id', `${slug}/basic`)
          await exercise()
          if (mode === 'light' && width === 1280) {
            await openExampleSource(page, id)
            await expect(exampleSourceBlock(page, id)).toContainText(
              '@ghostvue/themes',
            )
          }
        }
        await page.goto(`${playgroundUrl}/examples.html?id=${id}&mode=${mode}`)
        await exercise()
      }
    } finally {
      await docs.close()
    }
  })
}
