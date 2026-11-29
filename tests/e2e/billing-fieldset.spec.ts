import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

test('billing fields retain names, values and focus order through validation and disablement @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'field/billing-address',
  )
  const group = preview.getByRole('group', {
    name: 'Billing address',
    exact: true,
  })
  const street = group.getByRole('textbox', { name: 'Street address' })
  const city = group.getByRole('textbox', { name: 'City' })
  const save = preview.getByRole('button', { name: 'Save address' })
  const result = preview.getByRole('status', { name: 'Submitted entries' })
  await expect(group).toHaveAccessibleDescription(
    'Use the address on your invoice.',
  )
  await expect(street).toHaveAccessibleDescription(
    'Include your apartment number.',
  )
  await expect(city).toHaveAccessibleDescription('Use the postal city name.')
  await expectNoAxeViolations(page, {
    include: '[data-testid="ghost-example-preview"]',
  })
  await group.getByText('Street address', { exact: true }).click()
  await expect(street).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(city).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(save).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(result).toHaveText('street=14 Oak St, city=Madison')
  await page.keyboard.press('Shift+Tab')
  await expect(city).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(street).toBeFocused()
  await street.fill('18 Oak St')

  const settings = preview.getByText('Example settings', { exact: true })
  await settings.click()
  const groupError = preview.getByLabel('Show group error')
  const cityError = preview.getByLabel('Show city error')
  await groupError.check()
  await expect(group).toHaveAccessibleDescription(
    'Use the address on your invoice. Check the street and city together.',
  )
  await expect(group).toHaveAttribute('aria-invalid', 'true')
  await expect(city).not.toHaveAttribute('aria-invalid', 'true')
  await cityError.check()
  await expect(city).toHaveAccessibleDescription(
    'Use the postal city name. Check the city on your invoice.',
  )
  await expect(city).toHaveAttribute('aria-invalid', 'true')
  await expectNoAxeViolations(page, {
    include: '[data-testid="ghost-example-preview"]',
  })
  await groupError.uncheck()
  await expect(group).not.toHaveAttribute('aria-invalid', 'true')
  await expect(group).toHaveAccessibleDescription(
    'Use the address on your invoice.',
  )
  await expect(city).toHaveAttribute('aria-invalid', 'true')
  await cityError.uncheck()
  await expect(city).toHaveAccessibleDescription('Use the postal city name.')
  const disabled = preview.getByLabel('Disable address fields')
  await disabled.check()
  await expect(street).toBeDisabled()
  await expect(city).toBeDisabled()
  await settings.focus()
  await page.keyboard.press('Shift+Tab')
  await expect(save).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(result).toHaveText('No address fields submitted.')
  await expectNoAxeViolations(page, {
    include: '[data-testid="ghost-example-preview"]',
  })
  await disabled.uncheck()
  await expect(street).toHaveValue('18 Oak St')
  await save.click()
  await expect(result).toHaveText('street=18 Oak St, city=Madison')

  await group.locator('legend').evaluate((el) => {
    el.textContent =
      'Rechnungsanschrift für internationale Geschäftsbeziehungen'
  })
  expect(
    await preview
      .getByRole('group', { name: /Rechnungsanschrift/ })
      .evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.getBoundingClientRect().right <= window.innerWidth,
      ),
  ).toBe(true)
})

test('disabled fieldset exempts controls inside the first legend @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'field/billing-address',
  )
  await preview.getByText('Example settings', { exact: true }).click()
  await preview.getByLabel('Disable address fields').check()
  // Exercise the native exception in a separate variant, keeping the example's plain legend.
  await preview
    .locator('legend')
    .first()
    .evaluate((legend) => {
      const checkbox = document.createElement('input')
      checkbox.type = 'checkbox'
      checkbox.name = 'include'
      checkbox.value = 'yes'
      checkbox.checked = true
      checkbox.setAttribute('aria-label', 'Include address')
      legend.append(checkbox)
    })
  const save = preview.getByRole('button', { name: 'Save address' })
  const include = preview.getByRole('checkbox', { name: 'Include address' })
  await save.focus()
  await page.keyboard.press('Shift+Tab')
  await expect(include).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(save).toBeFocused()
  await page.keyboard.press('Enter')
  const result = preview.getByRole('status', { name: 'Submitted entries' })
  await expect(result).toHaveText('include=yes')
  await include.uncheck()
  await save.click()
  await expect(result).toHaveText('No address fields submitted.')
})

test('one legend names the radio question and its selected value submits @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'field/billing-address',
  )
  await preview
    .getByText('Group a single radio question', { exact: true })
    .click()
  const group = preview.getByRole('group', { name: 'Billing cadence' })
  await expect(group.locator('legend')).toHaveCount(1)
  await expect(group.getByRole('radiogroup')).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(group.getByRole('radio', { name: 'Annual' })).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  const monthly = group.getByRole('radio', { name: 'Monthly' })
  await expect(monthly).toBeFocused()
  await expect(monthly).toBeChecked()
  await page.keyboard.press('Tab')
  await expect(
    preview.getByRole('button', { name: 'Save cadence' }),
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    preview.getByRole('status', { name: 'Submitted cadence' }),
  ).toHaveText('monthly')
})
