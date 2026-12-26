import { expect } from '@playwright/test'

import { expectNoAxeViolations, playgroundTest } from '../support'

/** Uses `/field-short-form.html`, a test-only playground fixture. */
playgroundTest.describe('GhostField short form', () => {
  playgroundTest(
    'the label prop names each control, and a click on it reaches the control @cross-browser',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/field-short-form.html`)
      const label = (text: string) => page.getByText(text, { exact: true })

      const name = page.getByRole('textbox', { name: 'Name' })
      await label('Name').click()
      await expect(name).toBeFocused()
      await expect(name).toHaveAccessibleDescription('As on your ID.')

      const notes = page.getByRole('textbox', { name: 'Notes' })
      await label('Notes').click()
      await expect(notes).toBeFocused()
      await expect(notes).toHaveAttribute('aria-invalid', 'true')
      await expect(notes).toHaveAccessibleDescription('Add a note.')

      await label('Seats').click()
      await expect(
        page.getByRole('spinbutton', { name: 'Seats' }),
      ).toBeFocused()

      await label('Terms').click()
      await expect(page.getByRole('checkbox', { name: 'Terms' })).toBeChecked()
      await label('Alerts').click()
      await expect(page.getByRole('switch', { name: 'Alerts' })).toBeChecked()

      await expect(page.getByRole('group', { name: 'Channel' })).toBeVisible()
      await expect(page.getByRole('group', { name: 'Days' })).toBeVisible()
      await expect(page.getByRole('slider', { name: 'Volume' })).toBeAttached()
      await expectNoAxeViolations(page)

      const region = page.getByRole('combobox', { name: 'Region' })
      await label('Region').click()
      await page.keyboard.press('Escape')
      await expect(region).toBeFocused()
    },
  )

  playgroundTest(
    'field/short-form drops its error from the description once the address is right',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/examples.html?id=field/short-form`)
      const email = page.getByRole('textbox', { name: 'Alert email' })
      await expect(email).toHaveAccessibleDescription(
        'We write only when a deploy fails. Enter an address like team@company.com.',
      )
      await expectNoAxeViolations(page)

      await email.focus()
      await page.keyboard.press('End')
      await page.keyboard.type('.com')
      await expect(email).not.toHaveAttribute('aria-invalid', 'true')
      await expect(email).toHaveAccessibleDescription(
        'We write only when a deploy fails.',
      )
      await expect(page.getByRole('alert')).toHaveCount(0)

      await page.keyboard.press('Tab')
      await expect(page.getByRole('radio', { name: 'Email' })).toBeFocused()
      await expectNoAxeViolations(page)
    },
  )
})
