import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import {
  AxeBuilder,
  expectNoAxeViolations,
  playgroundTest,
  waitForAnimationsToSettle,
} from '../support'

const tag = '@component:GhostBreadcrumb'

test.describe('GhostBreadcrumb', { tag }, () => {
  test('basic example exposes navigation landmark and passes axe', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(`${playground.url}/examples.html?id=breadcrumb/basic`)

      const nav = page.getByRole('navigation', { name: 'Project trail' })
      await expect(nav).toBeVisible()

      const list = nav.locator('ol')
      await expect(list).toBeVisible()
      await expect(nav.locator('[aria-current="page"]')).toHaveText('GhostVue')

      const separators = nav.locator('[data-part="separator"]')
      await expect(separators).toHaveCount(2)
      for (const separator of await separators.all()) {
        await expect(separator).toHaveAttribute('aria-hidden', 'true')
      }

      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('collapsed example exposes hidden ancestors from ellipsis', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(`${playground.url}/examples.html?id=breadcrumb/collapsed`)

      const nav = page.getByRole('navigation', { name: 'Settings trail' })
      await expect(nav).toBeVisible()

      await nav.getByRole('button', { name: 'Show hidden segments' }).click()

      const catalog = page.getByRole('link', { name: 'Catalog' })
      await expect(catalog).toBeVisible()
      await catalog.focus()

      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })
})

playgroundTest.describe('GhostBreadcrumb in little space', { tag }, () => {
  for (const [space, narrow] of [
    ['wide', false],
    ['narrow', true],
  ] as const) {
    playgroundTest(
      `offers every ancestor once in a ${space} container @cross-browser`,
      async ({ page, playgroundUrl }) => {
        await page.goto(
          `${playgroundUrl}/examples.html?id=breadcrumb/narrow-trail`,
        )
        const toggle = page.getByRole('switch', { name: 'Narrow panel' })
        if (narrow) await toggle.click()

        const trail = page.getByRole('navigation', { name: 'Folder path' })
        const folders = ['Documents', 'Contracts', 'Suppliers in Europe']
        const ellipsis = trail.getByRole('button')
        await expect(ellipsis).toHaveCount(narrow ? 1 : 0)
        await expect(trail.getByRole('link')).toHaveText(
          narrow ? ['Home'] : ['Home', ...folders],
        )
        const current = trail.getByText('Northwind frame agreement 2027')
        await expect(current).toBeVisible()
        await expect(current).toHaveAttribute('aria-current', 'page')

        // The tab order offers the same as the roles.
        await toggle.focus()
        const reached: string[] = []
        const next = page.getByRole('button', { name: 'Share' })
        while (reached.length < 6) {
          await page.keyboard.press('Tab')
          if (await next.evaluate((el) => el === document.activeElement)) break
          reached.push(
            await page.evaluate(
              () =>
                document.activeElement?.getAttribute('aria-label') ??
                document.activeElement?.textContent.trim() ??
                '',
            ),
          )
        }
        expect(reached).toEqual(
          narrow ? ['Home', 'Show parent folders'] : ['Home', ...folders],
        )

        if (narrow) {
          await ellipsis.click()
          for (const folder of folders) {
            await expect(page.getByRole('link', { name: folder })).toHaveCount(
              1,
            )
          }
        }
      },
    )
  }

  playgroundTest(
    'the adapting trail passes axe at both widths',
    async ({ page, playgroundUrl }) => {
      await page.goto(
        `${playgroundUrl}/examples.html?id=breadcrumb/narrow-trail`,
      )
      await expectNoAxeViolations(page)
      await page.getByRole('switch', { name: 'Narrow panel' }).click()
      await page.getByRole('button', { name: 'Show parent folders' }).click()
      await expect(page.getByRole('link', { name: 'Contracts' })).toBeVisible()
      // A link counts as visible while the popover still fades in, and axe
      // would measure its color blended toward the surface.
      await waitForAnimationsToSettle(page, '.ghost-popover-content')
      await expectNoAxeViolations(page)
    },
  )
})
