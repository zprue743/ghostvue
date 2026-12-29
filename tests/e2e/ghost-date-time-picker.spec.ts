import type { Locator } from '@playwright/test'

import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

const scope = { include: '[data-testid="ghost-example-preview"]' }

function parts(root: Locator) {
  return {
    date: root.getByRole('textbox', { name: 'Date' }),
    time: root.getByRole('combobox', { name: 'Time' }),
    choice: root.getByRole('group', { name: /^Which/ }),
    error: root.locator('[data-part="error"]:not(:empty)'),
    moment: root.getByText(/^UTC:/),
  }
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`both occurrences can be reached from the keyboard in ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'date-time-picker/clock-changes',
    )
    await preview.evaluate((element, value) => {
      element.setAttribute('dir', value)
    }, dir)
    const { date, time, choice, error, moment } = parts(preview)
    const first = choice.getByRole('radio', { name: 'First 1:30 AM (UTC-5)' })
    const second = choice.getByRole('radio', { name: 'Second 1:30 AM (UTC-6)' })

    // The loaded value is the second one, and passing through keeps it.
    await expect(second).toBeChecked()
    await expect(moment).toHaveText('UTC: 2027-11-07T07:30:00.000Z')
    await expectNoAxeViolations(page, scope)
    await date.focus()
    await time.focus()
    await page.keyboard.press('Tab')
    await expect(second).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(first).toBeChecked()
    await expect(moment).toHaveText('UTC: 2027-11-07T06:30:00.000Z')

    // Another repeated time clears the choice. It is there before Tab.
    await time.focus()
    await time.fill('1:45 am')
    await expect(choice).toHaveAccessibleName('Which 1:45 AM?')
    await expect(choice.getByRole('radio', { checked: true })).toHaveCount(0)
    await expect(error).toHaveCount(0)
    await page.keyboard.press('Enter')
    await expect(error).toHaveText('Choose which 1:45 AM.')
    await expect(choice).toHaveAttribute('aria-invalid', 'true')
    await expect(moment).toHaveText('UTC: 2027-11-07T06:30:00.000Z')
    await expectNoAxeViolations(page, scope)
    await page.keyboard.press('Tab')
    await expect(
      choice.getByRole('radio', { name: 'First 1:45 AM (UTC-5)' }),
    ).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(moment).toHaveText('UTC: 2027-11-07T07:45:00.000Z')
    await expect(error).toHaveCount(0)

    // A time that occurs once needs no choice.
    await time.focus()
    await time.fill('3 am')
    await expect(choice).toHaveCount(0)
    await page.keyboard.press('Enter')
    await expect(moment).toHaveText('UTC: 2027-11-07T09:00:00.000Z')
  })
}

test('a skipped time is explained and never moved @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'date-time-picker/clock-changes',
  )
  const { date, time, choice, error, moment } = parts(preview)
  await date.fill('2027-03-14')
  await time.fill('2:30 am')
  await expect(choice).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(error).toContainText('2:30 AM does not occur on Sunday')
  await expect(time).toHaveAttribute('aria-invalid', 'true')
  await expect(time).toHaveValue('2:30 AM')
  await expect(moment).toHaveText('UTC: 2027-11-07T07:30:00.000Z')

  await time.focus()
  await page.keyboard.press('Alt+ArrowDown')
  await expect(
    page.getByRole('option', { name: '2:30 AM', exact: true }),
  ).toBeDisabled()
  await page.getByRole('option', { name: '3:00 AM' }).click()
  await expect(error).toHaveCount(0)
  await expect(moment).toHaveText('UTC: 2027-03-14T08:00:00.000Z')
})

test('a form reports each half and submits one moment @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'date-time-picker/meeting',
  )
  const { date, time, error } = parts(preview)
  const save = preview.getByRole('button', { name: 'Schedule meeting' })
  const status = preview.getByRole('status').filter({ hasText: 'Saved' })

  // Moving on from the date says nothing about the empty time.
  await date.fill('2027-06-08')
  await time.focus()
  await expect(error).toHaveCount(0)
  await save.focus()
  await expect(error).toHaveText('Enter a time.')
  await expect(time).toHaveAttribute('aria-invalid', 'true')

  // The schema has no value yet, and it reports that on the date.
  await save.click()
  await expect(error).toHaveText(['Enter a date and time.', 'Enter a time.'])
  await expect(date).toBeFocused()

  await time.fill('9:07')
  await page.keyboard.press('Enter')
  await expect(error.last()).toHaveText(/steps of 15 minutes/)
  await time.fill('9 am')
  await page.keyboard.press('Enter')
  await expect(error).toHaveCount(0)

  // Text that cannot be read blocks the form instead of the earlier value.
  await time.fill('soon')
  await save.click()
  await expect(error).toHaveCount(1)
  await expect(status).toHaveCount(0)
  await expectNoAxeViolations(page, scope)

  await time.fill('9:15 am')
  await page.keyboard.press('Enter')
  await save.click()
  await expect(status).toHaveText('Saved as 2027-06-08T14:15:00.000Z.')
})

test('Escape restores the text of one input, and Enter submits once nothing is left to commit', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'date-time-picker/meeting',
  )
  const { date, time } = parts(preview)
  const status = preview.getByRole('status').filter({ hasText: 'Saved' })
  await date.fill('2027-06-08')
  await time.fill('9 am')
  await page.keyboard.press('Enter')
  await expect(time).toHaveValue('9:00 AM')
  await expect(status).toHaveCount(0)
  const committed = await date.inputValue()

  // Each input takes back its own text only.
  await date.fill('2027-06-09')
  await page.keyboard.press('Escape')
  await expect(date).toHaveValue(committed)
  await time.fill('10')
  await page.keyboard.press('Escape')
  await expect(time).toHaveValue('9:00 AM')
  await expect(date).toHaveValue(committed)

  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Saved as 2027-06-08T14:00:00.000Z.')
})

test('the fields wrap at 320 pixels', async ({ page, playgroundUrl }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'date-time-picker/clock-changes',
  )
  await expect(parts(preview).choice).toBeVisible()
  expect(
    await preview.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    ),
  ).toBeLessThanOrEqual(0)
})

test.describe('fixture', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    await page.goto(`${playgroundUrl}/date-time-pickers.html`)
  })

  test('the form has one entry and reset brings the occurrence back @cross-browser', async ({
    page,
  }) => {
    const output = page.locator('output')
    const second = page.getByRole('radio', { name: 'Second 1:30 AM (UTC-6)' })
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(output).toHaveText(
      '[["ends","2027-11-07T01:30:00-06:00[America/Chicago]"]]',
    )

    await page.getByRole('radio', { name: 'First 1:30 AM (UTC-5)' }).check()
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(output).toHaveText(
      '[["ends","2027-11-07T01:30:00-05:00[America/Chicago]"]]',
    )
    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(second).toBeChecked()
  })

  test('both popups work inside a dialog @cross-browser', async ({ page }) => {
    await page.getByRole('button', { name: 'Open dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'Reschedule' })
    const date = page.getByRole('textbox', { name: 'New date' })
    const time = page.getByRole('combobox', { name: 'New time' })
    const value = page.getByTestId('value')

    await date.fill('2027-11-01')
    await dialog.getByRole('button', { name: /date/i }).click()
    const day = page.getByRole('gridcell', { name: /November 7, 2027/ })
    await day.click()
    await expect(day).toBeHidden()
    await expect(date).toHaveValue('2027-11-07')
    await expect(value).toHaveText('empty')

    await dialog.getByRole('button', { name: 'Choose a time' }).click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('listbox')).toBeHidden()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Choose a time' }).click()
    await page.getByRole('option', { name: '1:00 AM', exact: true }).click()
    await expect(time).toBeFocused()

    // A picked time that occurs twice still asks.
    await expect(value).toHaveText('empty')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await expect(value).toHaveText('2027-11-07T06:00:00.000Z')
    await expect(dialog).toBeVisible()
  })
})
