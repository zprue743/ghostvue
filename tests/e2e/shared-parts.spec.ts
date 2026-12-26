import { expect, playgroundTest as test } from '../support/playground'

/**
 * `@ghostvue/themes` exports the form, tooltip provider and table parts of
 * `@ghostvue/vue` as the same objects. These tests mix both sources on one
 * page: a wrapper in either package would break the shared context.
 */
test.beforeEach(async ({ page, playgroundUrl }) => {
  await page.goto(`${playgroundUrl}/shared-parts.html`)
})

test('a form from @ghostvue/themes validates themed fields', async ({
  page,
}) => {
  const email = page.getByRole('textbox', { name: 'Email' })
  await page.getByRole('button', { name: 'Invite' }).click()
  await expect(page.getByText('Enter an email address.')).toBeVisible()
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(email).toBeFocused()

  await email.fill('ada@example.com')
  await page.getByRole('button', { name: 'Invite' }).click()
  await expect(page.getByTestId('sent')).toHaveText('ada@example.com')
})

test('a tooltip provider sets the delay of tooltips from the other package', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Headless tip' }).hover()
  // The default delay is 700 ms, so a provider without effect fails here.
  await expect(
    page.getByRole('tooltip', { name: 'Opened at once' }),
  ).toBeVisible({ timeout: 500 })

  await page.getByRole('button', { name: 'Themed tip' }).hover()
  await expect(page.getByText('Opened at once')).toBeHidden()
  await page.waitForTimeout(1000)
  await expect(page.getByText('Opened late')).toBeHidden()
})

test('rows and cells from both packages look the same in a themed table', async ({
  page,
}) => {
  const style = (name: string) =>
    page.getByRole('cell', { name }).evaluate((cell) => {
      const { borderTop, color, font, padding } = getComputedStyle(cell)
      return { borderTop, color, font, padding }
    })
  const themed = await style('From themes')
  expect(themed.padding).not.toBe('0px')
  expect(themed.padding).not.toBe('1px')
  expect(await style('From vue')).toEqual(themed)
})
