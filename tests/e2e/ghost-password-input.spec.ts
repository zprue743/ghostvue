import type { Locator } from '@playwright/test'

import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

const scope = { include: '[data-testid="ghost-example-preview"]' }

function readInput(input: Locator) {
  return input.evaluate((element) => {
    const { type, value, selectionStart, selectionEnd } =
      element as HTMLInputElement
    return { type, value, selection: [selectionStart, selectionEnd] }
  })
}

/** Whether the element draws an outline of its own. */
function hasRing(target: Locator): Promise<boolean> {
  return target.evaluate((element) => {
    const { outlineStyle, outlineWidth } = getComputedStyle(element)
    return outlineStyle !== 'none' && Number.parseFloat(outlineWidth) > 0
  })
}

test('the button shows the text and keeps the value, caret and focus @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'password-input/sign-in',
  )
  const input = preview.getByLabel(/^Password/)
  const toggle = preview.getByRole('button', { name: 'Show password' })
  await input.fill('correct horse')
  await input.evaluate((element) => {
    ;(element as HTMLInputElement).setSelectionRange(3, 7)
    element.dataset['same'] = 'yes'
  })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expectNoAxeViolations(page, scope)

  await toggle.click()
  await expect(input).toBeFocused()
  expect(await readInput(input)).toEqual({
    type: 'text',
    value: 'correct horse',
    selection: [3, 7],
  })
  await expect(input).toHaveAttribute('data-same', 'yes')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expectNoAxeViolations(page, scope)

  await toggle.focus()
  await page.keyboard.press('Space')
  await expect(toggle).toBeFocused()
  expect(await readInput(input)).toEqual({
    type: 'password',
    value: 'correct horse',
    selection: [3, 7],
  })
  await page.keyboard.press('Enter')
  await expect(input).toHaveAttribute('type', 'text')
  await expect(preview.getByRole('status')).toBeEmpty()

  // An unfocused input stays unfocused.
  await toggle.click()
  await expect(input).not.toBeFocused()
})

test('Tab moves from the input to the button, and each shows one ring', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'password-input/sign-in',
  )
  const frame = preview.locator('.ghost-password-input')
  const input = preview.getByLabel(/^Password/)
  const toggle = preview.getByRole('button', { name: 'Show password' })

  for (const forcedColors of ['none', 'active'] as const) {
    await page.emulateMedia({ forcedColors })
    await preview.getByLabel('Work email').focus()
    await page.keyboard.press('Tab')
    await expect(input).toBeFocused()
    expect(await hasRing(frame)).toBe(true)
    expect(await hasRing(input)).toBe(false)

    await page.keyboard.press('Tab')
    await expect(toggle).toBeFocused()
    expect(await hasRing(frame)).toBe(false)
    expect(await hasRing(toggle)).toBe(true)

    await page.keyboard.press('Tab')
    await expect(preview.getByRole('button', { name: 'Sign in' })).toBeFocused()
  }
})

for (const [name, listener] of [
  ['a listener that stops the event', 'stop'],
  ['no listener of its own', 'none'],
] as const) {
  test(`a submit reads a hidden password with ${name} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'password-input/sign-in',
    )
    const input = preview.getByLabel(/^Password/)
    await preview.getByLabel('Work email').fill('dana@example.com')
    await input.fill('correct horse')
    await preview.getByRole('button', { name: 'Show password' }).click()
    await expect(input).toHaveAttribute('type', 'text')

    const typeAtSubmit = await preview
      .locator('form')
      .evaluate((form, mode) => {
        const field = form.querySelector<HTMLInputElement>(
          'input[name="password"]',
        )
        let seen: string | undefined
        if (mode === 'stop') {
          form.addEventListener('submit', (event) => {
            event.preventDefault()
            event.stopImmediatePropagation()
            seen = field?.type
          })
        }
        ;(form as HTMLFormElement).requestSubmit()
        return seen ?? field?.type
      }, listener)
    expect(typeAtSubmit).toBe('password')
    await expect(input).toHaveAttribute('type', 'password')
    await expect(input).toHaveValue('correct horse')
  })
}

test('Enter in the input submits once and each field names its button @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'password-input/new-password',
  )
  const password = preview.getByLabel(/^New password/)
  await expect(
    preview.getByRole('button', { name: 'Show new password' }),
  ).toHaveCount(1)
  await expect(
    preview.getByRole('button', { name: 'Show repeated password' }),
  ).toHaveCount(1)

  await password.fill('short')
  await password.press('Enter')
  await expect(password).toHaveAccessibleDescription(
    'Use 12 characters or more. This password has 5 characters. Add 7 more.',
  )

  await password.fill('correct horse battery')
  await preview.getByLabel(/^Repeat new password/).fill('correct horse battery')
  await password.press('Enter')
  await expect(preview.getByRole('status')).toHaveText('Password changed.')
})

test('the frame matches a plain input and fits 320px', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 320, height: 900 })
  const heights = async (targets: Locator): Promise<(number | undefined)[]> =>
    Promise.all(
      (await targets.all())
        .slice(0, 3)
        .map(async (target) => (await target.boundingBox())?.height),
    )
  const plain = await waitForExamplePreview(page, playgroundUrl, 'input/themed')
  const plainHeights = await heights(plain.locator('.ghost-input'))
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'password-input/states',
  )
  expect(await heights(preview.locator('.ghost-password-input'))).toEqual(
    plainHeights,
  )
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  await expectNoAxeViolations(page, scope)
})

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('the button is a 44px target that keeps the input focused', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'password-input/sign-in',
    )
    const input = preview.getByLabel(/^Password/)
    const toggle = preview.getByRole('button', { name: 'Show password' })
    await input.tap()
    await toggle.tap()
    await expect(input).toBeFocused()
    await expect(input).toHaveAttribute('type', 'text')
    const box = await toggle.boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(44)
    expect(box?.height).toBeGreaterThanOrEqual(44)
  })
})
