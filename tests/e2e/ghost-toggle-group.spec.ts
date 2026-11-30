import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'

const tag = '@component:GhostToggleGroup'

test.describe('GhostToggleGroup', { tag }, () => {
  test('basic example toggles with pointer and keyboard', async ({ page }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=toggle-group/basic`)

      const group = page.getByRole('group', { name: 'Row density' })
      await expect(group).toBeVisible()

      const comfortable = page.getByRole('button', { name: 'Comfortable' })
      const compact = page.getByRole('button', { name: 'Compact' })

      await expect(comfortable).toHaveAttribute('aria-pressed', 'true')
      await compact.click()
      await expect(compact).toHaveAttribute('aria-pressed', 'true')
      await expect(comfortable).toHaveAttribute('aria-pressed', 'false')

      await compact.focus()
      await page.keyboard.press('ArrowRight')
      await expect(comfortable).toBeFocused()

      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('multiple example keeps independent toggles', async ({ page }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(
        `${playground.url}/examples.html?id=toggle-group/multiple`,
      )

      const bold = page.getByRole('button', { name: 'Bold' })
      const italic = page.getByRole('button', { name: 'Italic' })

      await expect(bold).toHaveAttribute('aria-pressed', 'true')
      await italic.click()
      await expect(italic).toHaveAttribute('aria-pressed', 'true')
      await bold.click()
      await expect(bold).toHaveAttribute('aria-pressed', 'false')

      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })
})

test.describe('GhostToggleGroup sizing', { tag }, () => {
  test('themed track is one medium control tall on a fine pointer', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=toggle-group/themed`)
      const group = page.getByRole('group', { name: 'Asset layout' })
      // Comfortable density: 36px, the same height as GhostInput and
      // GhostButton, so the control lines up in a toolbar.
      expect((await group.boundingBox())?.height).toBe(36)
    } finally {
      await playground.close()
    }
  })

  test.describe('coarse pointer', () => {
    test.use({
      viewport: { width: 393, height: 851 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    })

    test('every themed item is a 44px touch target', async ({ page }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await page.goto(
          `${playground.url}/examples.html?id=toggle-group/themed`,
        )
        expect(
          await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
        ).toBe(true)
        const group = page.getByRole('group', { name: 'Asset layout' })
        // Only the items handle activation, so the minimum is measured on
        // them and not on the track that surrounds them.
        const items = await group.getByRole('button').all()
        expect(items).toHaveLength(3)
        for (const item of items) {
          expect((await item.boundingBox())?.height).toBeGreaterThanOrEqual(44)
        }
      } finally {
        await playground.close()
      }
    })
  })
})
