import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

const scope = { include: '[data-testid="ghost-example-preview"]' }

/** Text of the cells, with the active one in brackets and `_` when empty. */
async function readCells(preview: Locator): Promise<string> {
  const cells = await preview
    .locator('.ghost-pin-input')
    .first()
    .locator('[data-part="cell"]')
    .evaluateAll((elements) =>
      elements.map((element) => {
        const text = element.textContent.trim() || '_'
        return element.hasAttribute('data-active') ? `[${text}]` : text
      }),
    )
  return cells.join('')
}

async function paste(page: Page, text: string): Promise<void> {
  await page.evaluate((value) => navigator.clipboard.writeText(value), text)
  await page.keyboard.press('ControlOrMeta+V')
}

test('typing fills the cells once and sends the form @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/sign-in-code',
  )
  const input = preview.getByRole('textbox', { name: /^Sign-in code/ })
  await expect(preview.getByRole('textbox')).toHaveCount(1)
  await expect(input).toHaveAccessibleDescription(/6-digit code/)
  await expectNoAxeViolations(page, scope)

  await preview.getByText('Sign-in code').click()
  await expect(input).toBeFocused()
  await expect.poll(() => readCells(preview)).toBe('[_]_____')
  await page.keyboard.type('01x2-34')
  await expect.poll(() => readCells(preview)).toBe('01234[_]')
  await expect(preview.getByRole('status')).toBeEmpty()
  await page.keyboard.type('5')
  await expect(preview.getByRole('status')).toHaveText('Signed in.')
  await expect.poll(() => readCells(preview)).toBe('01234[5]')

  // A stray digit changes nothing.
  await page.keyboard.type('6')
  await expect(input).toHaveValue('012345')
  await expect(input).toBeFocused()
  await expectNoAxeViolations(page, scope)
})

test('every documented key moves or edits the active cell @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/headless',
  )
  const input = preview.getByRole('textbox', { name: 'Pairing code' })
  // With nothing else to focus, Tab leaves the page and Firefox does not bring
  // the focus back.
  await preview.evaluate((element) => {
    const button = document.createElement('button')
    button.textContent = 'Next'
    element.append(button)
  })
  const next = preview.getByRole('button', { name: 'Next' })
  await input.focus()
  await page.keyboard.type('1234')

  const steps: [string, string][] = [
    ['ArrowRight', '1234[_]_'],
    ['ArrowLeft', '123[4]__'],
    ['ArrowLeft', '12[3]4__'],
    ['9', '129[4]__'],
    ['Home', '[1]294__'],
    ['ArrowLeft', '[1]294__'],
    ['Delete', '[2]94___'],
    ['End', '294[_]__'],
    ['Backspace', '29[_]___'],
    ['8', '298[_]__'],
    ['7', '2987[_]_'],
    ['6', '29876[_]'],
    ['5', '29876[5]'],
    ['4', '29876[5]'],
    ['Delete', '29876[_]'],
    ['5', '29876[5]'],
    ['Backspace', '29876[_]'],
    ['5', '29876[5]'],
    ['ArrowLeft', '2987[6]5'],
    ['Shift+ArrowLeft', '298[7]65'],
    ['1', '2981[5]_'],
    ['Home', '[2]9815_'],
    ['Shift+End', '[2]9815_'],
    ['Backspace', '[_]_____'],
  ]
  for (const [key, expected] of steps) {
    await page.keyboard.press(key)
    await expect.poll(() => readCells(preview), { message: key }).toBe(expected)
  }

  await page.keyboard.type('12')
  await page.keyboard.press('Tab')
  await expect(next).toBeFocused()
  expect(await readCells(preview)).toBe('12____')
  await page.keyboard.press('Shift+Tab')
  await expect(input).toBeFocused()
  await expect.poll(() => readCells(preview)).toBe('12[_]___')
  await page.keyboard.type('3456')
  await page.keyboard.press('Tab')
  await expect(next).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(input).toBeFocused()
  await expect.poll(() => readCells(preview)).toBe('12345[6]')
  await page.keyboard.type('9')
  await expect(input).toHaveValue('123456')
})

test('letters fill the cells where they are allowed, and Enter submits the form', async ({
  page,
  playgroundUrl,
}) => {
  const states = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/states',
  )
  const letters = states.getByRole('textbox', { name: 'Letters and digits' })
  await letters.focus()
  await page.keyboard.press('End')
  await page.keyboard.type('k-7')
  await expect(letters).toHaveValue('gH42k7')
  const digits = states.getByRole('textbox', { name: 'Small' })
  await digits.focus()
  await page.keyboard.press('End')
  await page.keyboard.type('k7')
  await expect(digits).toHaveValue('1237')

  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/sign-in-code',
  )
  await preview.getByRole('textbox', { name: /^Sign-in code/ }).focus()
  await page.keyboard.type('12')
  await expect(preview.getByText('Enter all 6 digits.')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(preview.getByText('Enter all 6 digits.')).toBeVisible()
})

test('a press picks a filled cell or the first empty one @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/headless',
  )
  // The code stays left to right on a right-to-left page.
  await preview.evaluate((element) => {
    element.setAttribute('dir', 'rtl')
  })
  const input = preview.getByRole('textbox', { name: 'Pairing code' })
  const cells = preview.locator('[data-part="cell"]')
  const lefts = await cells.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().left),
  )
  expect(lefts).toEqual([...lefts].sort((a, b) => a - b))

  const press = async (index: number) => {
    const box = await cells.nth(index).boundingBox()
    if (!box) throw new Error('The cell has no box.')
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  }
  await press(4)
  await expect(input).toBeFocused()
  await expect.poll(() => readCells(preview)).toBe('[_]_____')
  await page.keyboard.type('123')
  await press(1)
  await expect.poll(() => readCells(preview)).toBe('1[2]3___')
  await page.keyboard.type('9')
  await expect.poll(() => readCells(preview)).toBe('19[3]___')
  await press(5)
  await expect.poll(() => readCells(preview)).toBe('193[_]__')
})

test('a pasted code loses its separators and completes once', async ({
  context,
  page,
  playgroundUrl,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/wrong-code',
  )
  const input = preview.getByRole('textbox', { name: 'Code from your app' })
  await input.focus()
  await page.keyboard.type('98')
  await paste(page, '12-34')
  await expect(input).toHaveValue('981234')
  await expect(preview.getByRole('status')).toHaveText('Checking the code…')

  // The wrong code is cleared and the field takes the next one.
  await expect(preview.getByText('That code is wrong.')).toBeVisible()
  await expect(input).toHaveValue('')
  await expect(input).toBeFocused()
  await expect(input).toHaveAccessibleDescription(/That code is wrong/)
  await expectNoAxeViolations(page, scope)
  await page.keyboard.type('77')
  await paste(page, 'G-123456')
  await expect(preview.getByRole('status')).toHaveText('The code is right.')
  await expect(input).toHaveValue('123456')
})

test('a partial code fails native validation however it was entered @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/headless',
  )
  const input = preview.getByRole('textbox', { name: 'Pairing code' })
  const isValid = () =>
    input.evaluate((element) => (element as HTMLInputElement).validity.valid)
  await input.focus()
  await page.keyboard.type('1234')
  expect(await isValid()).toBe(false)
  await input.fill('12-34')
  await expect(input).toHaveValue('1234')
  expect(await isValid()).toBe(false)
  await input.fill('12-34 56')
  await expect(input).toHaveValue('123456')
  expect(await isValid()).toBe(true)
  await input.fill('')
  await expect(input).toHaveValue('')
})

test('the code is drawn once, also selected and in forced colors', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/headless',
  )
  const input = preview.getByRole('textbox', { name: 'Pairing code' })
  await input.fill('123456')
  await input.press('ControlOrMeta+A')
  // Without the cells nothing is left to see.
  await preview.evaluate((element) => {
    for (const cell of element.querySelectorAll('[data-part="cell"]')) {
      ;(cell as HTMLElement).style.visibility = 'hidden'
    }
  })
  const filled = await input.screenshot()
  await input.fill('')
  await input.blur()
  expect(filled.equals(await input.screenshot())).toBe(true)
})

test('eight cells fit 320px and show a ring and a caret', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'pin-input/states',
  )
  const input = preview.getByRole('textbox', { name: 'Letters and digits' })
  await input.focus()
  const active = preview.locator('[data-active]')
  await expect(active).toHaveCount(1)
  await expect(active).toHaveCSS('outline-style', 'solid')
  expect(
    await active.evaluate(
      (element) => getComputedStyle(element, '::after').borderInlineStartStyle,
    ),
  ).toBe('solid')
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  const widths = await input.evaluate((element) =>
    Array.from(
      element.parentElement?.querySelectorAll('[data-part="cell"]') ?? [],
      (cell) => cell.getBoundingClientRect().width,
    ),
  )
  expect(widths).toHaveLength(8)
  expect(Math.min(...widths)).toBeGreaterThan(16)
})
