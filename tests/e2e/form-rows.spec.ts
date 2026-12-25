import { expect, type Page } from '@playwright/test'

import { expectNoAxeViolations, playgroundTest } from '../support'

/** Uses `/form-rows.html`, a test-only playground fixture. */
playgroundTest.describe('GhostForm list rows', () => {
  async function expectOrder(page: Page, order: string[]): Promise<void> {
    await expect
      .poll(() =>
        page
          .getByRole('textbox')
          .evaluateAll((inputs) =>
            inputs.map((input) => input.getAttribute('data-testid')),
          ),
      )
      .toEqual(order)
  }

  playgroundTest(
    'focus, value and error stay with a row that moves @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/form-rows.html`)
      const first = page.getByTestId('first')
      const second = page.getByTestId('second')

      await first.focus()
      await page.keyboard.press('Enter')
      await expect(second).toBeFocused()
      await expect(second).toHaveAttribute('aria-invalid', 'true')

      // Up and down: the browser drops the focus in one of the directions.
      await page.keyboard.press('Alt+ArrowUp')
      await expectOrder(page, ['second', 'first', 'third'])
      await expect(second).toBeFocused()
      await expect(second).toHaveAccessibleName('Link 1')
      await expect(second).toHaveAttribute('aria-invalid', 'true')
      await expect(second).toHaveAccessibleDescription('Use an HTTPS link.')
      await expect(first).not.toHaveAttribute('aria-invalid', 'true')

      await page.keyboard.press('Alt+ArrowDown')
      await page.keyboard.press('Alt+ArrowDown')
      await expectOrder(page, ['first', 'third', 'second'])
      await expect(second).toBeFocused()
      await expect(second).toHaveAttribute('aria-invalid', 'true')
      await expect(page.getByRole('alert')).toHaveCount(1)

      // Typing goes on in the same row.
      await page.keyboard.press('End')
      await page.keyboard.type('!')
      await expect(second).toHaveValue('not a link!')
      await expectNoAxeViolations(page)
    },
  )

  playgroundTest(
    'moving a row does not count as leaving its field @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/form-rows.html`)
      const second = page.getByTestId('second')
      await second.focus()

      await page.keyboard.press('Alt+ArrowUp')
      await expectOrder(page, ['second', 'first', 'third'])
      await expect(second).toBeFocused()
      await expect(second).not.toHaveAttribute('aria-invalid', 'true')

      await page.keyboard.press('Tab')
      await expect(page.getByTestId('first')).toBeFocused()
      await expect(second).toHaveAttribute('aria-invalid', 'true')
    },
  )
})
