import { expect } from '@playwright/test'

import { expectNoAxeViolations, playgroundTest } from '../support'

/** Uses `/field-controls.html`, a test-only playground fixture. */
playgroundTest.describe('Controls inside GhostField', () => {
  playgroundTest(
    'a required field submits a multiple combobox once a value is selected @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/field-controls.html`)
      const input = page.getByRole('combobox', { name: 'Labels' })
      const save = page.getByRole('button', { name: 'Save labels' })
      const submitted = page.getByLabel('Submitted labels')
      await expect(input).toHaveAttribute('aria-required', 'true')

      // Nothing selected: the root's mirror still blocks the form.
      await save.click()
      await expect(input).toBeFocused()
      await expect(input).toHaveAttribute('aria-invalid', 'true')
      await expect(submitted).toHaveText('')

      await page.keyboard.press('ArrowDown')
      await expect(input).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Enter')
      await page.keyboard.press('Escape')
      await expect(input).toHaveAttribute('aria-expanded', 'false')
      // The query is empty while a value is selected.
      await expect(input).toHaveValue('')

      await save.click()
      await expect(submitted).toHaveText('bug')
    },
  )

  playgroundTest(
    'the switch and the slider thumb expose the field state and pass axe',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/field-controls.html`)
      const alerts = page.getByRole('switch', { name: 'Alerts' })
      await expect(alerts).toHaveAccessibleDescription(
        'Turn alerts on to continue.',
      )
      await expect(alerts).toHaveAttribute('aria-required', 'true')
      await expect(alerts).toHaveAttribute('aria-invalid', 'true')

      const volume = page.getByRole('slider', { name: 'Volume' })
      await expect(volume).toHaveAccessibleDescription('Pick at least 10.')
      await expect(volume).toHaveAttribute('aria-invalid', 'true')

      await expectNoAxeViolations(page)
    },
  )
})
