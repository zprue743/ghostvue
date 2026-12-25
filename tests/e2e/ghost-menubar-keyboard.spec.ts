import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

playgroundTest.describe('GhostMenubar keyboard', () => {
  playgroundTest(
    'moves along the bar and through menus from every documented key @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'menubar/basic',
      )
      await preview.evaluate((element) => {
        for (const [position, label] of [
          ['beforebegin', 'Before bar'],
          ['afterend', 'After bar'],
        ] as const) {
          const button = document.createElement('button')
          button.textContent = label
          element.insertAdjacentElement(position, button)
        }
      })
      const before = page.getByRole('button', { name: 'Before bar' })
      const after = page.getByRole('button', { name: 'After bar' })
      const file = preview.getByRole('menuitem', { name: 'File' })
      const edit = preview.getByRole('menuitem', { name: 'Edit' })
      const menu = page.getByRole('menu')
      const newFile = page.getByRole('menuitem', { name: 'New' })
      const hidden = page.getByRole('menuitemcheckbox', {
        name: 'Show hidden files',
      })
      const byDate = page.getByRole('menuitemradio', { name: 'Sort by date' })

      // One tab stop for the whole bar.
      await before.focus()
      await page.keyboard.press('Tab')
      await expect(file).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(file).toBeFocused()

      // Closed bar: arrows wrap, Home and End jump, and nothing opens.
      await page.keyboard.press('ArrowLeft')
      await expect(edit).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(file).toBeFocused()
      await page.keyboard.press('End')
      await expect(edit).toBeFocused()
      await page.keyboard.press('Home')
      await expect(file).toBeFocused()
      await expect(menu).toHaveCount(0)

      // Alt+ArrowRight is the browser's Forward shortcut, on the bar and in a
      // menu. The page has no forward history, so nothing else happens here.
      await page.keyboard.press('Alt+ArrowRight')
      await expect(file).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(newFile).toBeFocused()
      await page.keyboard.press('Alt+ArrowRight')
      await expect(newFile).toBeFocused()
      await expect(file).toHaveAttribute('aria-expanded', 'true')
      // Each trigger names its menu without a label from the consumer.
      await expect(page.getByRole('menu', { name: 'File' })).toBeVisible()
      await expectNoAxeViolations(page, { include: ['[role="menu"]'] })
      await page.keyboard.press('ArrowRight')
      await expect(hidden).toBeFocused()
      await expect(file).toHaveAttribute('aria-expanded', 'false')
      await expect(edit).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('ArrowLeft')
      await expect(newFile).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(menu).toHaveCount(0)
      await expect(file).toBeFocused()

      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Space')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('Space')
      await expect(hidden).toHaveAttribute('aria-checked', 'true')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(byDate).toBeFocused()
      await page.keyboard.press('Home')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('End')
      await expect(byDate).toBeFocused()
      await page.keyboard.press('s')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('Escape')

      await page.keyboard.press('ArrowUp')
      await expect(byDate).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(menu).toHaveCount(0)
      await expect(edit).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(hidden).toBeFocused()
      await expect(byDate).toHaveAttribute('aria-checked', 'true')
      await page.keyboard.press('Tab')
      await expect(menu).toHaveCount(0)
      await expect(after).toBeFocused()

      await edit.focus()
      await page.keyboard.press('ArrowDown')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(menu).toHaveCount(0)
      await expect(before).toBeFocused()
    },
  )
})
