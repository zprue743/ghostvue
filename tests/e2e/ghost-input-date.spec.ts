import { expect, type Locator, type Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support'
import { playgroundTest as test } from '../support/playground'

/**
 * Uses `/input-date.html`, a test-only playground fixture. A date field has a
 * part each for month, day and year. The tests move between them with the arrow
 * keys, because WebKit does not go on by itself after two digits, and press keys
 * on the page, because `locator.press()` focuses the first part again.
 */
test.use({ locale: 'en-US' })

test.beforeEach(async ({ page, playgroundUrl }) => {
  await page.goto(`${playgroundUrl}/input-date.html`)
})

function field(page: Page, name: string): Locator {
  return page.getByLabel(name, { exact: true })
}

/** Puts the caret in the month: a click lands in a different part per browser. */
async function enterMonth(input: Locator): Promise<void> {
  await input.evaluate((element: HTMLInputElement) => {
    element.blur()
    const before = document.createElement('button')
    before.dataset['before'] = ''
    element.closest('label, [data-ghost-field], [role="group"]')?.before(before)
    before.focus()
  })
  await input.page().keyboard.press('Tab')
  await expect(input).toBeFocused()
  await input.evaluate(() => {
    document.querySelector('[data-before]')?.remove()
  })
}

async function deleteDay(input: Locator): Promise<void> {
  const page = input.page()
  await enterMonth(input)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Backspace')
}

function isHalfTyped(input: Locator): Promise<boolean> {
  return input.evaluate(
    (element: HTMLInputElement) => element.validity.badInput,
  )
}

test('typing, clearing and setting a controlled date @cross-browser', async ({
  page,
}) => {
  const start = field(page, 'Start')
  const value = page.getByLabel('Start value')
  await expect(start).toHaveValue('2026-03-15')

  await enterMonth(start)
  await page.keyboard.type('04')
  await expect(value).toHaveText('2026-04-15')

  // Without the day there is no date, and the month and year stay.
  await deleteDay(start)
  await expect(value).toHaveText('')
  expect(await isHalfTyped(start)).toBe(true)
  await page.keyboard.type('07')
  await expect(value).toHaveText('2026-04-07')

  // Also when the parent renders the field again and focus moves away.
  await deleteDay(start)
  await page.getByRole('button', { name: 'Mark' }).click()
  await expect(start).toHaveAttribute('aria-invalid', 'true')
  expect(await isHalfTyped(start)).toBe(true)
  await enterMonth(start)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.type('09')
  await expect(value).toHaveText('2026-04-09')

  await deleteDay(start)
  await page.getByRole('button', { name: 'Set', exact: true }).click()
  await expect(start).toHaveValue('2027-11-05')
  await page.getByRole('button', { name: 'Empty' }).click()
  await expect(start).toHaveValue('')
  expect(await isHalfTyped(start)).toBe(false)
})

test('an uncontrolled date keeps its other parts and resets @cross-browser', async ({
  page,
}) => {
  const due = field(page, 'Due')
  await deleteDay(due)
  await expect(due).toHaveValue('')
  await page.keyboard.type('07')
  await expect(due).toHaveValue('2026-03-07')

  await deleteDay(due)
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(due).toHaveValue('2026-03-15')
  expect(await isHalfTyped(due)).toBe(false)
})

test('a refused or read-only date stays @cross-browser', async ({
  page,
  browserName,
}) => {
  // Firefox gives no focus to a plain read-only `<input type="date">` either.
  const names = browserName === 'firefox' ? ['Locked'] : ['Locked', 'Read-only']
  for (const name of names) {
    const input = field(page, name)
    await enterMonth(input)
    await page.keyboard.press('ArrowUp')
    await expect(input).toHaveValue('2026-03-15')
    await deleteDay(input)
    await expect(input).toHaveValue('2026-03-15')
  }
})

for (const [form, name, submit, output] of [
  ['native form', 'Arrival', 'Send', 'Sent'],
  ['GhostForm', 'Day', 'Book', 'Saved'],
] as const) {
  test(`a date out of range or half typed blocks a ${form} @cross-browser`, async ({
    page,
  }) => {
    const input = field(page, name)
    const count = page.getByLabel(output)
    const send = page.getByRole('button', { name: submit })

    await input.fill('2026-03-25')
    await send.click()
    expect(
      await input.evaluate(
        (element: HTMLInputElement) => element.validity.rangeOverflow,
      ),
    ).toBe(true)
    // The browser moves focus to the field that it reports.
    await expect(input).toBeFocused()

    await input.fill('2026-03-15')
    await deleteDay(input)
    await send.click()
    expect(await isHalfTyped(input)).toBe(true)
    await expect(input).toBeFocused()
    await expect(count).toHaveText('0')

    await input.fill('2026-03-15')
    await send.click()
    await expect(count).toHaveText('1')
  })
}

test('a date has the height of a text field in each size @cross-browser', async ({
  page,
}) => {
  for (const density of ['compact', 'comfortable', 'spacious']) {
    await page.locator('.fixture').evaluate((element: HTMLElement, value) => {
      element.dataset['ghostDensity'] = value
    }, density)
    for (const size of ['sm', 'md', 'lg']) {
      const height = (kind: string): Promise<number> =>
        field(page, `${kind} ${size}`).evaluate(
          (element) => element.getBoundingClientRect().height,
        )
      const text = await height('Text')
      expect(await height('Date'), `${density} ${size}`).toBeCloseTo(text, 1)
      expect(await height('Empty'), `${density} ${size}`).toBeCloseTo(text, 1)
    }
  }
})

test('the date filter example skips dates on the way and clears a half-typed one', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/examples.html?id=input/date-filter`)
  const from = page.getByLabel('Issued from')
  const status = page.getByRole('status')
  await expect(status).toHaveText('3 of 4 invoices')

  const to = page.getByLabel('Issued to')
  await enterMonth(to)
  await page.keyboard.type('0315')
  await expect(status).toHaveText('3 of 4 invoices')
  await page.keyboard.type('202')
  await expect(to).toHaveValue('0202-03-15')
  await expect(status).toHaveText('3 of 4 invoices')
  await page.keyboard.type('6')
  await expect(status).toHaveText('2 of 4 invoices')

  await deleteDay(from)
  await page.getByRole('button', { name: 'Clear dates' }).click()
  await expect(status).toHaveText('4 of 4 invoices')
  expect(await isHalfTyped(from)).toBe(false)
  await expect(to).toHaveValue('')

  await expectNoAxeViolations(page, {
    include: '[data-testid="ghost-example-preview"]',
  })
})
