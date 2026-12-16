import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

playgroundTest.describe('GhostContextMenu keyboard', () => {
  playgroundTest(
    'opens, roves, activates, and closes from every documented key @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'context-menu/basic',
      )
      await preview.evaluate((element) => {
        for (const [position, label] of [
          ['beforebegin', 'Before menu'],
          ['afterend', 'After menu'],
        ] as const) {
          const button = document.createElement('button')
          button.textContent = label
          element.insertAdjacentElement(position, button)
        }
      })
      const trigger = preview.getByTestId('context-basic-trigger')
      const menu = page.getByTestId('context-basic-content')
      const edit = page.getByTestId('context-basic-item-edit')
      const hidden = page.getByTestId('context-checkbox-item')
      const byDate = page.getByTestId('context-radio-date')

      await trigger.focus()
      await page.keyboard.press('Shift+F10')
      await expect(edit).toBeFocused()
      await expectNoAxeViolations(page, { include: ['[role="menu"]'] })
      await page.keyboard.press('ArrowDown')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(edit).toBeFocused()
      await page.keyboard.press('End')
      await expect(byDate).toBeFocused()
      await page.keyboard.press('Home')
      await expect(edit).toBeFocused()
      await page.keyboard.press('s')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(hidden).toHaveAttribute('aria-checked', 'true')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(menu).toHaveCount(0)
      await expect(trigger).toBeFocused()

      await page.keyboard.press('ContextMenu')
      await expect(edit).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Space')
      await expect(hidden).toHaveAttribute('aria-checked', 'false')
      await page.keyboard.press('End')
      await page.keyboard.press('Space')
      await expect(menu).toHaveCount(0)
      await expect(trigger).toBeFocused()

      await page.keyboard.press('Shift+F10')
      await expect(edit).toBeFocused()
      await expect(byDate).toHaveAttribute('aria-checked', 'true')
      await page.keyboard.press('Tab')
      await expect(menu).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: 'After menu' }),
      ).toBeFocused()
      await trigger.focus()
      await page.keyboard.press('Shift+F10')
      await expect(edit).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(menu).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: 'Before menu' }),
      ).toBeFocused()
    },
  )

  playgroundTest(
    'keeps keyboard focus in the menu after a second right-click and closes on a primary press',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'context-menu/basic',
      )
      const trigger = preview.getByTestId('context-basic-trigger')
      const menu = page.getByTestId('context-basic-content')
      const edit = page.getByTestId('context-basic-item-edit')
      const bounds = await trigger.boundingBox()
      if (!bounds) throw new Error('The trigger must be visible')

      await page.mouse.click(bounds.x + 60, bounds.y + 40, { button: 'right' })
      await expect(edit).toBeFocused()
      await page.mouse.click(bounds.x + 10, bounds.y + 10, { button: 'right' })
      await expect(edit).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(page.getByTestId('context-checkbox-item')).toBeFocused()

      await page.mouse.click(bounds.x + 4, bounds.y + 4)
      await expect(menu).toHaveCount(0)
      await expect(trigger).toBeFocused()
    },
  )
})
