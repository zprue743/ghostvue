import { expect } from '@playwright/test'

import { gotoPlayground, playgroundTest } from '../support'

playgroundTest.describe('GhostCombobox keyboard', () => {
  playgroundTest(
    'Enter and Space on the trigger toggle the list and focus the input @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoPlayground(page, playgroundUrl)
      const input = page.getByTestId('combobox-departure-input')
      const trigger = page.getByTestId('combobox-departure-trigger')
      const content = page.getByTestId('combobox-departure-content')
      await input.scrollIntoViewIfNeeded()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')

      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(content).toBeVisible()
      await expect(input).toHaveAttribute('aria-expanded', 'true')
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(input).toBeFocused()

      await trigger.focus()
      await page.keyboard.press('Space')
      await expect(content).toBeHidden()
      await expect(input).toHaveAttribute('aria-expanded', 'false')
      await expect(input).toBeFocused()

      await trigger.focus()
      await page.keyboard.press('Space')
      await expect(content).toBeVisible()
      await expect(input).toBeFocused()

      // Escape from the input closes without moving focus.
      await page.keyboard.press('Escape')
      await expect(content).toBeHidden()
      await expect(input).toBeFocused()
    },
  )
})
