import { expect } from '@playwright/test'

import {
  addFocusSentinels,
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostRadioGroup` root manifest. The keys are
 * native: the group renders same-name `<input type="radio">` elements and adds
 * no key handling, so these cases pin the browser behavior the contract
 * relies on. RTL horizontal arrows, where WebKit does not mirror, are pressed
 * in `rtl-roving.spec.ts`; Tab cycles in focus traps live in `focus.spec.ts`.
 */
playgroundTest.describe('GhostRadioGroup keyboard', () => {
  playgroundTest(
    'Tab enters at the checked radio and leaves the group in one press @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'radio-group/basic')
      const { before, after } = await addFocusSentinels(page)
      const starter = page.getByRole('radio', { name: 'Starter' })
      const pro = page.getByRole('radio', { name: 'Pro' })

      await pro.check()
      await expect(pro).toBeChecked()

      await before.focus()
      await page.keyboard.press('Tab')
      await expect(pro).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(pro).toBeFocused()
      await expect(starter).not.toBeFocused()
    },
  )

  playgroundTest(
    'arrow keys move focus and selection together in LTR @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'radio-group/basic')
      const starter = page.getByRole('radio', { name: 'Starter' })
      const pro = page.getByRole('radio', { name: 'Pro' })
      const enterprise = page.getByRole('radio', { name: 'Enterprise' })
      const summary = page.getByText(/^Selected plan:/)

      await expect(starter).toBeChecked()
      await starter.focus()

      await page.keyboard.press('ArrowDown')
      await expect(pro).toBeFocused()
      await expect(pro).toBeChecked()
      await expect(summary).toHaveText('Selected plan: pro')

      await page.keyboard.press('ArrowRight')
      await expect(enterprise).toBeFocused()
      await expect(enterprise).toBeChecked()
      await expect(pro).not.toBeChecked()
      await expect(summary).toHaveText('Selected plan: enterprise')

      await page.keyboard.press('ArrowUp')
      await expect(pro).toBeFocused()
      await expect(pro).toBeChecked()

      await page.keyboard.press('ArrowLeft')
      await expect(starter).toBeFocused()
      await expect(starter).toBeChecked()
      await expect(summary).toHaveText('Selected plan: starter')
      await expectNoAxeViolations(page)
    },
  )

  playgroundTest(
    'Space checks a focused unchecked radio and updates the model @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'radio-group/basic')
      const starter = page.getByRole('radio', { name: 'Starter' })
      const enterprise = page.getByRole('radio', { name: 'Enterprise' })

      await expect(starter).toBeChecked()
      // Focusing a radio programmatically does not check it, unlike arrows.
      await enterprise.focus()
      await expect(enterprise).not.toBeChecked()

      await page.keyboard.press('Space')
      await expect(enterprise).toBeChecked()
      await expect(enterprise).toBeFocused()
      await expect(starter).not.toBeChecked()
      await expect(page.getByText(/^Selected plan:/)).toHaveText(
        'Selected plan: enterprise',
      )

      // Space on the checked radio keeps it checked.
      await page.keyboard.press('Space')
      await expect(enterprise).toBeChecked()
    },
  )

  playgroundTest(
    'a group cleared while a radio has focus keeps focus and its keys @cross-browser',
    async ({ browserName, page, playgroundUrl }) => {
      await waitForExamplePreview(
        page,
        playgroundUrl,
        'radio-group/clear-answer',
      )
      const { before } = await addFocusSentinels(page)
      const yes = page.getByRole('radio', { name: 'Yes' })
      const partly = page.getByRole('radio', { name: 'Partly' })
      const no = page.getByRole('radio', { name: 'No' })
      const clear = page.getByRole('button', { name: 'Clear answer' })
      const checked = page.getByRole('radio', { checked: true })
      /** The app clears the model, and focus is not on its button. */
      const clearWithoutFocus = async () => {
        await clear.evaluate((button: HTMLElement) => {
          button.click()
        })
        await expect(checked).toHaveCount(0)
      }

      await before.focus()
      await page.keyboard.press('Tab')
      await expect(partly).toBeFocused()
      await clearWithoutFocus()
      await expect(partly).toBeFocused()

      // One Tab stop in both directions. When a native radio is unchecked while
      // it has focus, Chromium stops once more, at the next radio.
      await page.keyboard.press('Tab')
      if (browserName === 'chromium') {
        await expect(no).toBeFocused()
        await page.keyboard.press('Tab')
      }
      await expect(clear).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(page.locator('input[type="radio"]:focus')).toHaveCount(1)
      await page.keyboard.press('Shift+Tab')
      await expect(before).toBeFocused()
      await expect(checked).toHaveCount(0)

      await partly.focus()
      await page.keyboard.press('Space')
      await expect(partly).toBeChecked()
      await clearWithoutFocus()
      await page.keyboard.press('ArrowDown')
      await expect(no).toBeFocused()
      await expect(no).toBeChecked()
      await expect(yes).not.toBeChecked()

      await clear.click()
      await expect(checked).toHaveCount(0)
      await expect(page.getByRole('status')).toHaveText('Answer cleared.')
      await expectNoAxeViolations(page)
    },
  )
})
