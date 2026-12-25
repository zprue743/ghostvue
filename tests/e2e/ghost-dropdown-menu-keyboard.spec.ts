import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

playgroundTest.describe('GhostDropdownMenu keyboard', () => {
  playgroundTest(
    'opens, roves, activates, and closes from every documented key @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'dropdown-menu/basic',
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
      const trigger = preview.getByRole('button', { name: 'File actions' })
      // The trigger names its menu without any label from the consumer.
      const menu = page.getByRole('menu', { name: 'File actions' })
      const edit = page.getByRole('menuitem', { name: 'Edit' })
      const hidden = page.getByRole('menuitemcheckbox', {
        name: 'Show hidden files',
      })
      const byName = page.getByRole('menuitemradio', { name: 'Sort by name' })
      const byDate = page.getByRole('menuitemradio', { name: 'Sort by date' })

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(edit).toBeFocused()
      await expect(menu).toBeVisible()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expectNoAxeViolations(page, { include: ['[role="menu"]'] })

      // Roving skips the disabled item and wraps at both ends.
      await page.keyboard.press('ArrowDown')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(edit).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(byDate).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(edit).toBeFocused()
      await page.keyboard.press('End')
      await expect(byDate).toBeFocused()
      await page.keyboard.press('Home')
      await expect(edit).toBeFocused()

      // Modified keys are browser and system shortcuts, not menu keys.
      for (const shortcut of ['Control+End', 'Meta+ArrowDown']) {
        await page.keyboard.press(shortcut)
        await expect(edit).toBeFocused()
      }
      await page.keyboard.press('s')
      await expect(hidden).toBeFocused()

      // A checkbox toggles from both keys and keeps the menu open.
      await page.keyboard.press('Enter')
      await expect(hidden).toHaveAttribute('aria-checked', 'true')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(menu).toHaveCount(0)
      await expect(trigger).toBeFocused()

      await page.keyboard.press('Space')
      await expect(edit).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Space')
      await expect(hidden).toHaveAttribute('aria-checked', 'false')
      await expect(hidden).toBeFocused()
      await page.keyboard.press('Escape')

      await page.keyboard.press('ArrowDown')
      await expect(edit).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(menu).toHaveCount(0)
      await expect(trigger).toBeFocused()

      await page.keyboard.press('ArrowUp')
      await expect(byDate).toBeFocused()
      await page.keyboard.press('Space')
      await expect(menu).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(edit).toBeFocused()
      await expect(byDate).toHaveAttribute('aria-checked', 'true')
      await expect(byName).toHaveAttribute('aria-checked', 'false')

      // The menu is portaled to the end of the page, but Tab is measured from
      // the trigger.
      await page.keyboard.press('Tab')
      await expect(menu).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: 'After menu' }),
      ).toBeFocused()
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(edit).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(menu).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: 'Before menu' }),
      ).toBeFocused()
    },
  )

  playgroundTest(
    'returns focus to the trigger after a press on a non-focusable area',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'dropdown-menu/basic',
      )
      const trigger = preview.getByRole('button', { name: 'File actions' })
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused()
      await page.mouse.click(2, 700)
      await expect(page.getByRole('menu')).toHaveCount(0)
      await expect(trigger).toBeFocused()
    },
  )
})
