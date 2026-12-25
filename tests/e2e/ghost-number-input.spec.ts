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

test(
  'GhostNumberInput validates, submits and resets with its external form owner',
  { tag: '@cross-browser' },
  async ({ page, playgroundUrl }) => {
    await page.goto(`${playgroundUrl}/number-input-owner.html`)
    const seats = page.getByRole('spinbutton', { name: 'Seats' })
    const submitted = page.getByTestId('submitted')
    const submitA = page.getByRole('button', { name: 'Submit A' })
    const submitB = page.getByRole('button', { name: 'Submit B' })

    // Empty and required: blocks its owner A, not the form around it.
    await submitB.click()
    await expect(submitted).toHaveText('B[]')
    await submitA.click()
    await expect(seats).toBeFocused()
    await expect(submitted).toHaveText('B[]')
    await expectNoAxeViolations(page)

    // Enter commits the draft and submits A once.
    await page.keyboard.type('42')
    await page.keyboard.press('Enter')
    await expect(submitted).toHaveText('B[] A[seats=42]')
    await expect(seats).toBeFocused()
    await submitB.click()
    await expect(submitted).toHaveText('B[] A[seats=42] B[]')

    // Resetting B leaves the value; resetting A clears it.
    await page.getByRole('button', { name: 'Reset B' }).click()
    await expect(page.getByTestId('resets')).toHaveText('B')
    await expect(seats).toHaveValue('42')
    await page.getByRole('button', { name: 'Reset A' }).click()
    await expect(seats).toHaveValue('')

    // Disabled, it neither blocks nor submits.
    const disabled = page.getByRole('checkbox', { name: 'Disabled' })
    await disabled.check()
    await submitA.click()
    await expect(submitted).toHaveText('B[] A[seats=42] B[] A[]')
    await disabled.uncheck()

    // Without `form`, the surrounding form B owns it again.
    await page.getByRole('checkbox', { name: 'Owned by A' }).uncheck()
    await submitA.click()
    await expect(submitted).toHaveText('B[] A[seats=42] B[] A[] A[]')
    await submitB.click()
    await expect(seats).toBeFocused()
    await page.keyboard.type('7')
    await page.keyboard.press('Enter')
    await expect(submitted).toHaveText('B[] A[seats=42] B[] A[] A[] B[seats=7]')
  },
)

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
