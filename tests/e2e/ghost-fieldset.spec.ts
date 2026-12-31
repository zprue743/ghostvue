import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

const scope = { include: '[data-testid="ghost-example-preview"]' }
const TOGETHER = 'Check the city and postal code together.'

for (const dir of ['ltr', 'rtl'] as const) {
  test(`the legend is the only name of the group in ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'fieldset/billing',
    )
    await preview.evaluate((element, value) => {
      element.setAttribute('dir', value)
    }, dir)
    const group = preview.getByRole('group', {
      name: 'Billing address',
      exact: true,
    })
    const city = group.getByRole('textbox', { name: 'City', exact: true })
    const postcode = group.getByRole('textbox', { name: 'Postal code' })
    await expect(group).toHaveAccessibleDescription(
      'Use the address on your invoice.',
    )
    await expect(city).toHaveAccessibleDescription('')
    await expectNoAxeViolations(page, scope)

    // Tab passes the group itself.
    expect(await group.evaluate((element) => element.tabIndex)).toBe(-1)
    await city.focus()
    await page.keyboard.press('Tab')
    await expect(postcode).toBeFocused()
    await page.keyboard.press('Tab')
    const save = preview.getByRole('button', { name: 'Save address' })
    await expect(save).toBeFocused()

    // The rule about both fields shows once, on the group.
    await page.keyboard.press('Enter')
    await expect(preview.getByRole('alert')).toHaveText(TOGETHER)
    await expect(group).toHaveAttribute('aria-invalid', 'true')
    await expect(group).toHaveAccessibleDescription(
      `Use the address on your invoice. ${TOGETHER}`,
    )
    await expect(city).toBeFocused()
    await expect(city).toHaveAccessibleDescription('')
    await expectNoAxeViolations(page, scope)

    await postcode.fill('53703')
    await expect(preview.getByRole('alert')).toHaveCount(0)
    await postcode.press('Enter')
    await expect(preview.getByRole('status')).toHaveText('Address saved.')
  })
}

test('a group turned off keeps its values and leaves the Tab order @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'fieldset/disabled',
  )
  const same = preview.getByRole('checkbox', {
    name: 'Ship to the billing address',
  })
  const street = preview.getByRole('textbox', { name: 'Street' })
  await expect(street).toBeDisabled()
  await expectNoAxeViolations(page, scope)
  await same.focus()
  await page.keyboard.press('Space')
  await expect(street).toBeEnabled()
  await page.keyboard.press('Tab')
  await expect(street).toBeFocused()
  await street.fill('1 Main St')
  await same.click()
  await expect(street).toBeDisabled()
  await expect(street).toHaveValue('1 Main St')
})

test('a disabled group reaches every form control @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/fieldset-controls.html`)
  const toggle = page.getByRole('button', { name: 'Toggle', exact: true })
  const save = page.getByRole('button', { name: 'Save' })
  const entries = page.getByRole('status', { name: 'Entries' })

  await save.click()
  await expect(entries).toHaveText(
    'input input-group textarea password pin number tags checkbox switch checkbox-group radio select combobox files slider date',
  )
  await toggle.click()
  // A disabled listbox stays one Tab stop, so people can still find it.
  await page.keyboard.press('Tab')
  const listbox = page.getByRole('listbox', { name: 'Listbox' })
  await expect(listbox).toBeFocused()
  await expect(listbox).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Tab')
  await expect(save).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(entries).toBeEmpty()
})

test('a number field and a tag in a disabled group look disabled', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${playgroundUrl}/fieldset-controls.html`)
  // One frame around the number and its buttons has the look of the field.
  const number = page
    .locator('.ghost-number-input')
    .filter({ has: page.getByRole('spinbutton', { name: 'Number' }) })
  const input = page.getByRole('textbox', { name: 'Input', exact: true })
  const remove = page.getByRole('button', { name: 'Remove Open' })
  await expect(remove).toHaveCSS('opacity', '1')
  await page.getByRole('button', { name: 'Toggle', exact: true }).click()
  await expect(input).toBeDisabled()
  for (const property of ['background-color', 'color', 'cursor']) {
    const value = await input.evaluate(
      (element, name) => getComputedStyle(element).getPropertyValue(name),
      property,
    )
    await expect(number).toHaveCSS(property, value)
  }
  await expect(remove).toBeDisabled()
  await expect(remove).toHaveCSS('cursor', 'not-allowed')
  await expect(remove).not.toHaveCSS('opacity', '1')
})

test('the themed group has no frame and fits 320px', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'fieldset/states',
  )
  const group = preview.getByRole('group', { name: 'Emergency contact' })
  await expect(
    group.getByRole('heading', { name: 'Emergency contact' }),
  ).toBeVisible()
  await expect(group).toHaveCSS('border-top-width', '0px')
  await expect(group).toHaveCSS('min-inline-size', '0px')
  // Headings and messages keep the gap that separates the fields.
  const [legend, hint] = await Promise.all([
    group.locator('[data-part="legend"]').boundingBox(),
    group.locator('[data-part="description"]').first().boundingBox(),
  ])
  expect(hint?.y).toBeGreaterThan((legend?.y ?? 0) + (legend?.height ?? 0))
  await expectNoAxeViolations(page, scope)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})
