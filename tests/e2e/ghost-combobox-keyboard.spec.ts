import { expect } from '@playwright/test'

import { gotoPlaygroundSection, playgroundTest } from '../support'

playgroundTest.describe('GhostCombobox keyboard', () => {
  playgroundTest(
    'Enter and Space on the trigger toggle the list and focus the input @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'Combobox')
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

  playgroundTest(
    'selecting an option renamed in place shows its current label @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'Combobox')
      const input = page.getByTestId('combobox-relabel-input')
      const content = page.getByTestId('combobox-relabel-content')
      const form = page.getByTestId('combobox-relabel-form')
      await input.scrollIntoViewIfNeeded()

      await page.getByTestId('combobox-relabel-change').click()
      await input.click()
      await expect(content).toBeVisible()
      await page.keyboard.press('ArrowDown')
      const option = content.getByRole('option', {
        name: 'Red apple',
        exact: true,
      })
      await expect(input).toHaveAttribute(
        'aria-activedescendant',
        (await option.getAttribute('id')) ?? '',
      )
      await page.keyboard.press('Enter')

      await expect(content).toBeHidden()
      await expect(input).toBeFocused()
      await expect(input).toHaveValue('Red apple')
      expect(
        await form.evaluate((element) =>
          element instanceof HTMLFormElement
            ? new FormData(element).get('fruit')
            : null,
        ),
      ).toBe('a')

      await page.keyboard.press('ArrowDown')
      await expect(content).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(content).toBeHidden()
      await expect(input).toHaveValue('Red apple')
    },
  )

  playgroundTest(
    'Home and End with Control or Shift edit the text, not the highlight @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'Combobox')
      const input = page.getByTestId('combobox-departure-input')
      const content = page.getByTestId('combobox-departure-content')
      const caret = () =>
        input.evaluate((element) =>
          element instanceof HTMLInputElement ? element.selectionStart : null,
        )
      const selectedText = () =>
        input.evaluate((element) =>
          element instanceof HTMLInputElement
            ? element.value.slice(
                element.selectionStart ?? 0,
                element.selectionEnd ?? 0,
              )
            : null,
        )
      await input.scrollIntoViewIfNeeded()
      await input.click()
      await page.keyboard.type('fruit')
      await expect(content).toBeVisible()
      await page.keyboard.press('ArrowDown')
      const apple = content.getByRole('option', { name: 'Apple', exact: true })
      const appleId = (await apple.getAttribute('id')) ?? ''
      await expect(input).toHaveAttribute('aria-activedescendant', appleId)

      await page.keyboard.press('Control+Home')
      await expect.poll(caret).toBe(0)
      await expect(input).toHaveAttribute('aria-activedescendant', appleId)
      await page.keyboard.press('Control+End')
      await expect.poll(caret).toBe(5)
      await expect(input).toHaveAttribute('aria-activedescendant', appleId)

      const typed = await input.inputValue()
      await page.keyboard.press('Shift+Home')
      await expect.poll(selectedText).toBe(typed)
      await expect(input).toHaveAttribute('aria-activedescendant', appleId)
      await page.keyboard.press('Control+Home')
      await page.keyboard.press('Shift+End')
      await expect.poll(selectedText).toBe(typed)
      await expect(input).toHaveAttribute('aria-activedescendant', appleId)
    },
  )
})
