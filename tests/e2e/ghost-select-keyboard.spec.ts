import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  gotoPlaygroundSection,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

playgroundTest.describe('GhostSelect keyboard', () => {
  playgroundTest(
    'opens, moves, selects, and closes from every documented key @cross-browser',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'select/basic',
      )
      await preview.evaluate((element) => {
        for (const [position, label] of [
          ['beforebegin', 'Before select'],
          ['afterend', 'After select'],
        ] as const) {
          const button = document.createElement('button')
          button.textContent = label
          element.insertAdjacentElement(position, button)
        }
      })
      const before = page.getByRole('button', { name: 'Before select' })
      const after = page.getByRole('button', { name: 'After select' })
      const trigger = page.getByTestId('select-basic-trigger')
      const listbox = page.getByRole('listbox')
      const apple = page.getByRole('option', { name: 'Apple' })
      const banana = page.getByRole('option', { name: 'Banana' })
      const orange = page.getByRole('option', { name: 'Orange' })

      await expect(trigger).toHaveAttribute('role', 'combobox')
      await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toHaveText('Banana')

      // Enter on the closed trigger opens on the selected option; Escape
      // closes and returns focus to the trigger.
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(listbox).toBeVisible()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(banana).toBeFocused()
      await expect(banana).toHaveAttribute('aria-selected', 'true')
      await expectNoAxeViolations(page, { include: ['[role="listbox"]'] })
      await page.keyboard.press('Escape')
      await expect(listbox).toBeHidden()
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')

      // Space opens too. Arrows skip the disabled option and wrap; Home and
      // End jump; a typed character moves to the matching option.
      await page.keyboard.press('Space')
      await expect(banana).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(orange).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(apple).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(orange).toBeFocused()
      await page.keyboard.press('Home')
      await expect(apple).toBeFocused()
      await page.keyboard.press('End')
      await expect(orange).toBeFocused()
      await page.keyboard.press('b')
      await expect(banana).toBeFocused()
      await page.keyboard.press('a')
      await expect(banana).toBeFocused()

      // Enter on an option selects it, closes, and focuses the trigger.
      await page.keyboard.press('Home')
      await expect(apple).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(listbox).toBeHidden()
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveText('Apple')

      // ArrowDown and ArrowUp open a closed trigger on the selected option;
      // Space on an option selects it.
      await page.keyboard.press('ArrowDown')
      await expect(apple).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(banana).toBeFocused()
      await page.keyboard.press('Space')
      await expect(listbox).toBeHidden()
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveText('Banana')

      await page.keyboard.press('ArrowUp')
      await expect(banana).toBeFocused()

      // Tab and Shift+Tab close the list without selecting and move to the
      // stop after or before the trigger, although the list is portaled.
      await page.keyboard.press('Tab')
      await expect(listbox).toBeHidden()
      await expect(after).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toHaveText('Banana')

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(banana).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(orange).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(listbox).toBeHidden()
      await expect(before).toBeFocused()
      await expect(trigger).toHaveText('Banana')
    },
  )
  playgroundTest(
    'Tab from the open list reveals an off-screen next stop',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'select/basic',
      )
      await preview.evaluate((element) => {
        const spacer = document.createElement('div')
        spacer.style.blockSize = '300vh'
        const button = document.createElement('button')
        button.textContent = 'Far below select'
        element.insertAdjacentElement('afterend', button)
        element.insertAdjacentElement('afterend', spacer)
      })
      const far = page.getByRole('button', { name: 'Far below select' })
      const trigger = page.getByTestId('select-basic-trigger')
      const listbox = page.getByRole('listbox')

      await trigger.scrollIntoViewIfNeeded()
      await expect(far).not.toBeInViewport()
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(listbox).toBeVisible()
      await page.keyboard.press('Tab')
      await expect(listbox).toBeHidden()
      await expect(far).toBeFocused()
      await expect(far).toBeInViewport()
    },
  )

  playgroundTest(
    'keeps focus in the open list when the focused option is removed @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'Select')
      const trigger = page.getByTestId('select-order-trigger')
      const content = page.getByTestId('select-order-content')
      const option = (name: string) =>
        content.getByRole('option', { name, exact: true })
      await trigger.scrollIntoViewIfNeeded()

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(option('Apple')).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(option('Banana')).toBeFocused()

      // The list changes by itself, as after a refetch. `dispatchEvent` sends
      // no pointer press, which would dismiss the list.
      await page.getByTestId('select-order-filter').dispatchEvent('click')
      await expect(option('Banana')).toHaveCount(0)
      await expect(option('Cherry')).toBeFocused()

      await page.getByTestId('select-order-restore').dispatchEvent('click')
      await page.keyboard.press('ArrowUp')
      await expect(option('Blueberry')).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(content).toBeHidden()
      await expect(trigger).toHaveText('Blueberry')
      await expect(trigger).toBeFocused()
    },
  )

  playgroundTest(
    'the first arrow key enters a refilled list at its first option @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'Select')
      const trigger = page.getByTestId('select-order-trigger')
      const content = page.getByTestId('select-order-content')
      const listbox = content.getByRole('listbox')
      const option = (name: string) =>
        content.getByRole('option', { name, exact: true })
      await trigger.scrollIntoViewIfNeeded()

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(option('Apple')).toBeFocused()

      // A refetch with an empty step: focus waits on the list itself.
      await page.getByTestId('select-order-empty').dispatchEvent('click')
      await expect(listbox).toBeFocused()
      await page.getByTestId('select-order-restore').dispatchEvent('click')
      await expect(option('Cherry')).toBeVisible()
      await expect(listbox).toBeFocused()

      await page.keyboard.press('ArrowDown')
      await expect(option('Apple')).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(option('Banana')).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(content).toBeHidden()
      await expect(trigger).toHaveText('Banana')
      await expect(trigger).toBeFocused()
    },
  )
})
