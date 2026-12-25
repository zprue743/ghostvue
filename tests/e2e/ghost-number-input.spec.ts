import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

test('GhostNumberInput steps with the keyboard in the basic example', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/examples.html?id=number-input/basic`)
  const spinbutton = page.getByLabel('Rows per page')
  await spinbutton.click()
  await spinbutton.press('ControlOrMeta+a')
  await spinbutton.pressSequentially('50', { delay: 20 })
  await expect(spinbutton).toHaveValue('50')
  await spinbutton.press('ArrowUp')
  await expect(spinbutton).toHaveAttribute('aria-valuenow', '55')
  await expectNoAxeViolations(page)
})

test('GhostNumberInput submits the machine value for de-DE display', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/examples.html?id=number-input/form-locale`)
  const spinbutton = page.getByLabel('Amount (de-DE format)')
  await expect(spinbutton).toHaveValue('1.234,5')
  await spinbutton.fill('2.345,6')
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByTestId('amount-submitted')).toHaveText(
    'Submitted: 2345.6',
  )

  // Malformed de-DE grouping ('1.5') reverts to the last committed value on blur.
  await spinbutton.click()
  await spinbutton.fill('1.5')
  await spinbutton.blur()
  await expect(spinbutton).toHaveValue('2.345,6')

  await expectNoAxeViolations(page)
})

test.describe('GhostNumberInput without an edit', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    await page.goto(`${playgroundUrl}/number-input-focus.html`)
  })

  test('keeps full precision when tabbing through and pressing Enter', async ({
    page,
  }) => {
    const readonlyRate = page.getByRole('spinbutton', {
      name: 'Read-only rate',
    })
    const rate = page.getByRole('spinbutton', { name: 'Rate', exact: true })
    const quantity = page.getByRole('spinbutton', { name: 'Quantity' })
    await expect(readonlyRate).toHaveValue('13%')
    await expect(rate).toHaveValue('13%')

    await page.keyboard.press('Tab')
    await expect(readonlyRate).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Tab')
    await expect(rate).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(quantity).toBeFocused()

    // Enter commits any typed text, then submits the form.
    await page.keyboard.press('Shift+Tab')
    await expect(rate).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('submitted')).toHaveText(
      'readonlyRate="0.126" rate="0.126" quantity="4"',
    )
    await expect(page.getByTestId('updates')).toHaveText('')
    await expect(rate).toHaveValue('13%')
    await expectNoAxeViolations(page)
  })

  test('keeps an external update that arrives during focus', async ({
    page,
  }) => {
    const quantity = page.getByRole('spinbutton', { name: 'Quantity' })
    const save = page.getByRole('button', { name: 'Save' })
    await quantity.focus()
    await page.getByTestId('form').evaluate((form) => {
      form.dispatchEvent(new CustomEvent('external-update', { detail: 18 }))
    })
    await expect(quantity).toHaveValue('18')
    await expect(quantity).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(save).toBeFocused()
    await expect(quantity).toHaveValue('18')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('submitted')).toHaveText(
      'readonlyRate="0.126" rate="0.126" quantity="18"',
    )
    await expect(page.getByTestId('updates')).toHaveText('')

    // A real edit still commits on blur.
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.type('25')
    await page.keyboard.press('Tab')
    await expect(page.getByTestId('updates')).toHaveText('quantity=25')
  })
})
