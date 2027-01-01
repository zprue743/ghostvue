import type { Locator } from '@playwright/test'

import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

const scope = { include: '[data-testid="ghost-example-preview"]' }

/** Whether the element draws an outline of its own. */
function hasRing(target: Locator): Promise<boolean> {
  return target.evaluate((element) => {
    const { outlineStyle, outlineWidth } = getComputedStyle(element)
    return outlineStyle !== 'none' && Number.parseFloat(outlineWidth) > 0
  })
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`the label is the only name and the prefix a description in ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'input-group/address',
    )
    await preview.evaluate((element, value) => {
      element.setAttribute('dir', value)
    }, dir)
    const input = preview.getByRole('textbox', {
      name: 'Status page',
      exact: true,
    })
    const prefix = preview.getByText('https://', { exact: true })
    const copy = preview.getByRole('button', { name: 'Copy address' })

    await expect(input).toHaveAccessibleDescription(
      'https:// Use a domain that points to your account.',
    )

    const [prefixBox, inputBox, copyBox] = await Promise.all(
      [prefix, input, copy].map((part) => part.boundingBox()),
    )
    if (!prefixBox || !inputBox || !copyBox) {
      throw new Error('Expected every part to render')
    }
    const starts = [prefixBox.x, inputBox.x, copyBox.x]
    expect([...starts].sort((a, b) => a - b)).toEqual(
      dir === 'ltr' ? starts : [...starts].reverse(),
    )
    await expectNoAxeViolations(page, scope)
  })
}

test('a press on the text focuses the input and a press on the button does not @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input-group/address',
  )
  const input = preview.getByRole('textbox', { name: 'Status page' })
  const prefix = preview.getByText('https://', { exact: true })
  const copy = preview.getByRole('button', { name: 'Copy address' })
  await input.evaluate((element) => {
    element.dataset['blurs'] = '0'
    element.addEventListener('blur', () => {
      element.dataset['blurs'] = String(Number(element.dataset['blurs']) + 1)
    })
  })

  await prefix.click()
  await expect(input).toBeFocused()

  // Typing continues after a second press, because focus never left.
  await prefix.click()
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute('data-blurs', '0')

  await copy.click()
  await expect(input).not.toBeFocused()
  await expect(preview.getByRole('status')).not.toBeEmpty()
})

test('Tab reaches the input and then the button, and each shows one ring @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input-group/address',
  )
  const group = preview.locator('.ghost-input-group')
  const input = preview.getByRole('textbox', { name: 'Status page' })
  const copy = preview.getByRole('button', { name: 'Copy address' })

  for (const forcedColors of ['none', 'active'] as const) {
    await page.emulateMedia({ forcedColors })
    await input.focus()
    await expect(input).toBeFocused()
    expect(await hasRing(group)).toBe(true)
    expect(await hasRing(input)).toBe(false)
    expect(await hasRing(copy)).toBe(false)

    await copy.focus()
    // A key press makes the focus visible, as Tab would. Safari leaves buttons
    // out of the Tab order by default, so Tab alone can't be used here.
    await page.keyboard.press('Shift')
    await expect(copy).toBeFocused()
    expect(await hasRing(group)).toBe(false)
    expect(await hasRing(copy)).toBe(true)
  }
})

test('Enter in the input submits the value once without the unit @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input-group/unit',
  )
  const input = preview.getByRole('textbox', { name: 'Request timeout' })
  await expect(input).toHaveAccessibleDescription('seconds Between 1 and 120.')

  await input.fill('200')
  await expect(input).toHaveAccessibleDescription(
    'seconds Between 1 and 120. Enter a whole number from 1 to 120.',
  )
  await expect(input).toHaveAttribute('aria-invalid', 'true')

  await input.fill('45')
  await input.press('Enter')
  await expect(preview.getByLabel('Submitted entries')).toHaveText(
    'timeoutSeconds=45',
  )
})

test('the frame matches a plain input of the same size and holds long text at 320px', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const heights = async (targets: Locator): Promise<(number | undefined)[]> =>
    Promise.all(
      (await targets.all()).map(
        async (target) => (await target.boundingBox())?.height,
      ),
    )
  const plain = await waitForExamplePreview(page, playgroundUrl, 'input/themed')
  const plainHeights = await heights(plain.locator('.ghost-input'))

  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input-group/states',
  )
  const frames = preview.locator('.ghost-input-group')
  expect((await heights(frames)).slice(0, 3)).toEqual(plainHeights.slice(0, 3))

  const frame = frames.nth(1)
  await frame.getByText('per seat').evaluate((element) => {
    element.textContent =
      'per seat and month, billed yearly with a volume discount'
  })
  const frameWidth = (await frame.boundingBox())?.width ?? 0
  const inputWidth =
    (await frame.locator('.ghost-input').boundingBox())?.width ?? 0
  expect(inputWidth).toBeGreaterThanOrEqual((frameWidth - 2) / 2)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test("an input in an addon's inline popover keeps its own frame and ring", async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input-group/address',
  )
  const frame = preview.locator('.ghost-input-group')
  // The markup of an open GhostPopoverContent with `portal` off.
  await frame.evaluate((element) => {
    element.insertAdjacentHTML(
      'beforeend',
      `<span class="ghost-themed-scope"><div data-part="content">
        <span class="ghost-themed-scope"><input class="ghost-input" aria-label="Nested" aria-invalid="true"></span>
      </div></span>`,
    )
  })
  const nested = frame.getByRole('textbox', { name: 'Nested' })

  await expect(nested).toHaveCSS('border-top-width', '1px')
  await nested.focus()
  expect(await hasRing(nested)).toBe(true)
  expect(await hasRing(frame)).toBe(false)
  await expect(frame).not.toHaveCSS(
    'border-top-color',
    await nested.evaluate(
      (element) => getComputedStyle(element).borderTopColor,
    ),
  )
})

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('a tap on the text focuses the input and the frame fits a larger button', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'input-group/address',
    )
    const input = preview.getByRole('textbox', { name: 'Status page' })
    await preview.getByText('https://', { exact: true }).tap()
    await expect(input).toBeFocused()

    const [frame, button] = await Promise.all([
      preview.locator('.ghost-input-group').boundingBox(),
      preview.getByRole('button', { name: 'Copy address' }).boundingBox(),
    ])
    expect(button?.height).toBeGreaterThanOrEqual(44)
    expect(frame?.height).toBeGreaterThanOrEqual(button?.height ?? 0)
  })
})

test('the headless group works around a native input @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input-group/headless',
  )
  const input = preview.getByRole('textbox', {
    name: 'Parcel weight',
    exact: true,
  })
  await expect(input).toHaveAccessibleDescription('kg')
  await preview.getByText('kg', { exact: true }).click()
  await expect(input).toBeFocused()
  await expectNoAxeViolations(page, scope)
})

/** Boxes of the three parts of the address field, and the lines of its text. */
async function addressAt(group: Locator, width: number, text: string) {
  return group.evaluate(
    (element, { width, text }) => {
      element.style.inlineSize = `${String(width)}px`
      const prefix = element.querySelector('.ghost-input-group-text')
      const input = element.querySelector('input')
      const button = element.querySelector('button')
      if (!prefix || !input || !button) throw new Error('Not rendered')
      prefix.textContent = text
      const range = document.createRange()
      range.selectNodeContents(prefix)
      const tops = Array.from(range.getClientRects(), ({ top }) =>
        Math.round(top),
      )
      return {
        lines: new Set(tops).size,
        input: input.getBoundingClientRect().width,
        button: button.getBoundingClientRect().width,
        overflow: element.scrollWidth - element.clientWidth,
      }
    },
    { width, text },
  )
}

test('a short text stays on one line, and the input gives way @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input-group/address',
  )
  const group = preview.locator('.ghost-input-group')
  const wide = await addressAt(group, 360, 'https://')
  expect(wide.lines).toBe(1)

  for (const size of ['sm', 'md', 'lg']) {
    await group.evaluate((element, value) => {
      element.dataset['size'] = value
    }, size)
    for (const width of [200, 250]) {
      const label = `${size} ${String(width)}px`
      const narrow = await addressAt(group, width, 'https://')
      expect(narrow.lines, label).toBe(1)
      expect(narrow.button, label).toBe(wide.button)
      expect(narrow.overflow, label).toBeLessThanOrEqual(0)
      // Room for a few characters is left to type in.
      expect(narrow.input, label).toBeGreaterThanOrEqual(64)
    }
  }
})

test('several words wrap beside half the field, and a word too long breaks @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input-group/address',
  )
  const group = preview.locator('.ghost-input-group')

  const words = await addressAt(group, 250, 'for each seat and month')
  expect(words.lines).toBeGreaterThan(1)
  expect(words.input).toBeGreaterThanOrEqual(250 / 2 - 2)
  expect(words.overflow).toBeLessThanOrEqual(0)

  for (const width of [150, 200]) {
    const long = await addressAt(
      group,
      width,
      'https://status.accounts.example.com/',
    )
    expect(long.lines, String(width)).toBeGreaterThan(1)
    expect(long.overflow, String(width)).toBeLessThanOrEqual(0)
    expect(long.input, String(width)).toBeGreaterThanOrEqual(63)
  }
})
