import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

const scope = { include: '[data-testid="ghost-example-preview"]' }

/** The option that Enter commits. DOM focus stays in the input. */
async function expectHighlighted(page: Page, input: Locator, text: string) {
  const id = await input.getAttribute('aria-activedescendant')
  const option = page.locator(`[id="${id ?? ''}"]`)
  await expect(option).toHaveText(text)
  await expect(option).toHaveAttribute('data-highlighted', '')
  await expect(option).toBeInViewport({ ratio: 0.9 })
  await expect(input).toBeFocused()
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`typing and the list work from the keyboard in ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'time-picker/basic',
    )
    await preview.evaluate((element, value) => {
      element.setAttribute('dir', value)
    }, dir)
    const input = preview.getByRole('combobox', { name: 'Meeting starts' })
    const list = page.getByRole('listbox', { name: 'Times' })
    const value = preview.locator('input[type="hidden"]')
    await expect(input).toHaveValue('9:30 AM')
    await expectNoAxeViolations(page, scope)

    // Its arrow keys open the list, so the button is not a Tab stop.
    await input.focus()
    await page.keyboard.press('Tab')
    await expect(
      preview.getByRole('button', { name: 'Choose a time' }),
    ).not.toBeFocused()
    await input.focus()
    await page.keyboard.press('ArrowDown')
    await expect(list).toBeVisible()
    await expectHighlighted(page, input, '9:30 AM')
    await expectNoAxeViolations(page, {
      include: [scope.include, '.ghost-time-picker-content'],
    })
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await expectHighlighted(page, input, '8:00 AM')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(list).toBeHidden()
    await expect(input).toHaveValue('8:30 AM')
    await expect(value).toHaveValue('08:30')

    // Typing moves the highlight to a time that the text names.
    await input.fill('5')
    await page.keyboard.press('Alt+ArrowDown')
    await expectHighlighted(page, input, '5:00 PM')
    await page.keyboard.type('07')
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    // Enter keeps the typed time.
    await page.keyboard.press('Enter')
    await expect(list).toBeHidden()
    await expect(input).toHaveValue('5:07 PM')

    // Up opens the list as well.
    await page.keyboard.press('ArrowUp')
    await expect(list).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(list).toBeHidden()
    await expect(input).toHaveValue('5:07 PM')

    // Alt + Up closes, and Tab closes without choosing the highlight.
    await page.keyboard.press('Alt+ArrowDown')
    await expect(list).toBeVisible()
    await page.keyboard.press('Alt+ArrowUp')
    await expect(list).toBeHidden()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expectHighlighted(page, input, '5:30 PM')
    await page.keyboard.press('Tab')
    await expect(list).toBeHidden()
    await expect(input).not.toBeFocused()
    await expect(value).toHaveValue('17:07')

    // Home, End and the arrows belong to the text.
    await input.focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Backspace')
    await page.keyboard.type('4')
    await page.keyboard.press('Escape')
    await expect(input).toHaveValue('5:07 PM')
  })
}

test('the pointer opens the list, picks a time and keeps focus in the field @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'time-picker/basic',
  )
  const input = preview.getByRole('combobox', { name: 'Meeting starts' })
  const trigger = preview.getByRole('button', { name: 'Choose a time' })
  const list = page.getByRole('listbox')

  // Text that is not finished gives no error on the way to the list.
  await input.click()
  await expect(list).toBeHidden()
  await input.fill('9:')
  await trigger.click()
  await expect(list).toBeVisible()
  await expect(input).toBeFocused()
  await expect(input).not.toHaveAttribute('aria-invalid')

  // Pointing at a time does not decide what Enter commits.
  await page.getByRole('option', { name: '10:30 AM' }).hover()
  await expect(input).not.toHaveAttribute('aria-activedescendant')
  await page.getByRole('option', { name: '10:30 AM' }).click()
  await expect(list).toBeHidden()
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('10:30 AM')

  await trigger.click()
  await expect(list).toBeVisible()
  await trigger.click()
  await expect(list).toBeHidden()

  // A press elsewhere closes the list and commits what was typed.
  await trigger.click()
  await input.fill('7 am')
  await page.mouse.click(5, 5)
  await expect(list).toBeHidden()
  await expect(preview.getByText('Choose a time from 8:00 AM')).toBeVisible()
  await expect(input).toHaveValue('7 am')
})

test('a form keeps booked and off-step times out @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'time-picker/appointment',
  )
  const input = preview.getByRole('combobox', {
    name: 'Appointment on Tuesday',
  })
  const book = preview.getByRole('button', { name: 'Book appointment' })
  const error = preview.locator('[data-part="error"]')

  await book.click()
  await expect(error).toHaveText('Choose a time.')
  await expect(input).toBeFocused()

  for (const [text, message] of [
    ['9:07', 'Choose a time in steps of 15 minutes, like 9:15 AM.'],
    ['2:30', 'This time is booked. Choose another one.'],
  ] as const) {
    await input.fill(text)
    await book.focus()
    await expect(error).toHaveText(message)
    await page.keyboard.press('Enter')
    await expect(error).toHaveText(message)
    await expect(preview.getByRole('status')).toHaveCount(0)
  }
  await expectNoAxeViolations(page, scope)

  await preview.getByRole('button', { name: 'Show appointment times' }).click()
  const booked = page.getByRole('option', { name: '2:30 PM Booked' })
  await expect(booked).toBeInViewport()
  await expect(booked).toBeDisabled()
  await page.keyboard.press('ArrowDown')
  await expectHighlighted(page, input, '2:45 PM')
  await page.keyboard.press('Enter')
  await expect(error).toBeEmpty()
  await page.keyboard.press('Enter')
  await expect(preview.getByRole('status')).toHaveText('Booked for 14:45.')
})

test.describe('fixture', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    await page.goto(`${playgroundUrl}/time-pickers.html`)
  })

  test('an empty field keeps typed text and submits with the second Enter @cross-browser', async ({
    page,
  }) => {
    const input = page.getByRole('combobox', { name: 'Empty' })
    const list = page.getByRole('listbox')
    await input.focus()
    await page.keyboard.press('ArrowDown')
    await expect(list).toBeVisible()
    await page.keyboard.type('9:07 am')
    await page.keyboard.press('Enter')
    await expect(input).toHaveValue('9:07 AM')
    await expect(page.locator('output')).toHaveText('0')
    await page.keyboard.press('Enter')
    await expect(page.locator('output')).toHaveText('1')

    // The browser stops a submit that would send the earlier time.
    await page.keyboard.type('x')
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.locator('output')).toHaveText('1')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
  })

  test('Escape closes one layer at a time in a dialog @cross-browser', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Open dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'Reminder' })
    const input = page.getByRole('combobox', { name: 'In a dialog' })
    const list = page.getByRole('listbox')
    await input.fill('10')
    await page.getByRole('button', { name: 'Show times', exact: true }).click()
    await expect(list).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(list).toBeHidden()
    await expect(input).toHaveValue('10')
    await page.keyboard.press('Escape')
    await expect(input).toHaveValue('9:00 AM')
    await expect(dialog).toBeVisible()

    // The list is above the dialog and takes the pointer.
    await page.keyboard.press('ArrowDown')
    await page.getByRole('option', { name: '10:00 AM' }).click()
    await expect(input).toHaveValue('10:00 AM')
    await expect(input).toBeFocused()
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('the list fits the side with more room @cross-browser', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 300 })
    const input = page.getByRole('combobox', { name: 'At the end' })
    await input.focus()
    await page.keyboard.press('ArrowDown')
    await expectHighlighted(page, input, '12:00 PM')
    const list = page.locator('.ghost-time-picker-content')
    await expect(list).toHaveAttribute('data-placement', 'top-start')
    await expect(list).toBeInViewport({ ratio: 1 })
  })

  test('disabled and highlighted times stay apart in forced colors', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const input = page.getByRole('combobox', { name: 'At the end' })
    await input.focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    const highlighted = page.locator('[data-highlighted]')
    await expect(highlighted).toHaveText('12:30 PM')
    await expect(highlighted).toHaveCSS('outline-style', 'solid')
    const color = (locator: Locator) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor)
    expect(await color(page.locator('[aria-selected="true"]'))).not.toBe(
      await color(highlighted),
    )
  })
})

test('turning the alarm of the headless example off moves focus to its field', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'time-picker/headless',
  )
  await preview.getByRole('button', { name: 'Turn the alarm off' }).click()
  const field = preview.getByRole('combobox', { name: 'Wake me at' })
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
})
