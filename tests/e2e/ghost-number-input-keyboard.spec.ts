import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

playgroundTest.describe('GhostNumberInput keyboard', () => {
  playgroundTest(
    'steps, jumps, and commits from every documented key @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'number-input/bounds')
      const spinbutton = page.getByRole('spinbutton', {
        name: 'Quantity (clamped 1–9)',
      })
      await expectNoAxeViolations(page)
      await expect(spinbutton).toHaveAttribute('aria-valuemin', '1')
      await expect(spinbutton).toHaveAttribute('aria-valuemax', '9')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '3')

      await spinbutton.focus()
      await page.keyboard.press('ArrowUp')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '4')
      await page.keyboard.press('ArrowDown')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '3')

      // Large steps are ten steps, clamped to the bounds.
      await page.keyboard.press('PageUp')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '9')
      await expect(spinbutton).toHaveValue('9')
      await page.keyboard.press('PageDown')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '1')

      await page.keyboard.press('End')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '9')
      await page.keyboard.press('Home')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '1')

      // Typed text stays a draft until Enter commits it.
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('6')
      await expect(spinbutton).toHaveValue('6')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '1')
      await page.keyboard.press('Enter')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '6')
      await expect(spinbutton).toBeFocused()

      // A typed value out of range commits clamped.
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('42')
      await page.keyboard.press('Enter')
      await expect(spinbutton).toHaveAttribute('aria-valuenow', '9')
      await expect(spinbutton).toHaveValue('9')
    },
  )
})
