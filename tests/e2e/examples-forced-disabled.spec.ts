import { expect } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { playgroundTest as test } from '../support/playground'

/*
 * Muted and subtle text is plain text in contrast themes. An example that
 * grays a disabled part with one of those tokens has to ask for gray itself.
 */
test('forced colors gray the disabled parts of examples with their own CSS', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  const gray = () =>
    page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.color = 'GrayText'
      document.body.append(probe)
      const { color } = getComputedStyle(probe)
      probe.remove()
      return color
    })

  const calendar = await waitForExamplePreview(
    page,
    playgroundUrl,
    'calendar/controlled',
  )
  const days = calendar.locator("[data-part='cell']")
  const unavailable = days.and(
    page.locator("[aria-disabled='true']:not([data-outside-month])"),
  )
  await expect(unavailable.first()).toHaveCSS('color', await gray())
  await expect(days.filter({ hasText: /^11$/ })).not.toHaveCSS(
    'color',
    await gray(),
  )

  const select = await waitForExamplePreview(
    page,
    playgroundUrl,
    'select/billing-preferences',
  )
  await select.getByRole('combobox').first().click()
  await expect(page.getByText('Contact sales')).toHaveCSS('color', await gray())

  const stepper = await waitForExamplePreview(
    page,
    playgroundUrl,
    'stepper/custom-indicator',
  )
  await expect(stepper.getByText('About 2 minutes')).toHaveCSS(
    'color',
    await gray(),
  )
})
