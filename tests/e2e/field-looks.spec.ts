import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

const palettes = ['default', 'calm', 'vibrant', 'mono'] as const
const modes = ['light', 'dark'] as const

async function gotoLooks(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<void> {
  await page.goto(`${playgroundUrl}/field-looks.html${query}`)
  await expect(page.getByRole('spinbutton', { name: 'Seats' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

/** The frame around the number input with this name. */
function frameOf(page: Page, name: string): Locator {
  return page
    .locator('.ghost-number-input')
    .filter({ has: page.getByRole('spinbutton', { name, exact: true }) })
}

function style(locator: Locator, property: string): Promise<string> {
  return locator.evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property,
  )
}

/** Names of the parts of a number input that draw an outline now. */
function rings(frame: Locator): Promise<string[]> {
  return frame.evaluate((root) =>
    [root, ...root.querySelectorAll<HTMLElement>('button, [role=spinbutton]')]
      .filter((part) => getComputedStyle(part).outlineStyle !== 'none')
      .map((part) => part.dataset['part'] ?? ''),
  )
}

/**
 * How each button shows its sign: painted, and whether any of its text is
 * inside the button.
 */
function signs(frame: Locator) {
  return frame.evaluate((root) =>
    [...root.querySelectorAll('button')].map((button) => {
      const box = button.getBoundingClientRect()
      const range = document.createRange()
      range.selectNodeContents(button)
      const text = range.getBoundingClientRect()
      return {
        painted: !['none', 'normal'].includes(
          getComputedStyle(button, '::before').content,
        ),
        textShows:
          Boolean(button.textContent.trim()) &&
          text.left < box.right &&
          text.right > box.left,
        clipped: getComputedStyle(button).overflowX === 'clip',
      }
    }),
  )
}

const drawn = { painted: true, textShows: false, clipped: true }

test(
  'the number input is one frame that looks like an input',
  { tag: '@cross-browser' },
  async ({ page, playgroundUrl }) => {
    await gotoLooks(page, playgroundUrl)
    const input = page.getByRole('textbox', { name: 'Name' })
    const frame = frameOf(page, 'Seats')
    for (const property of [
      'background-color',
      'border-top-color',
      'border-top-width',
      'border-top-left-radius',
      'border-bottom-right-radius',
      'height',
      'font-size',
      'color',
    ]) {
      expect(await style(frame, property), property).toBe(
        await style(input, property),
      )
    }

    // The parts meet: a line, not a gap, is between them.
    const edges = await frame.evaluate((root) =>
      [...root.querySelectorAll('button, [role=spinbutton]')].map((part) => {
        const { left, right } = part.getBoundingClientRect()
        return { left, right }
      }),
    )
    expect(edges).toHaveLength(3)
    for (const [index, edge] of edges.slice(1).entries()) {
      expect(edge.left).toBeLessThanOrEqual((edges[index]?.right ?? 0) + 0.1)
    }
    const spinbutton = page.getByRole('spinbutton', { name: 'Seats' })
    for (const side of ['left', 'right']) {
      expect(await style(spinbutton, `border-${side}-color`)).toBe(
        await style(frame, 'border-top-color'),
      )
      expect(await style(spinbutton, `border-${side}-width`)).toBe(
        await style(frame, 'border-top-width'),
      )
    }
    expect(await signs(frame)).toEqual([drawn, drawn])
  },
)

test('invalid, read-only and disabled show on the whole frame', async ({
  page,
  playgroundUrl,
}) => {
  await gotoLooks(page, playgroundUrl)
  const look = async (name: string) => {
    const frame = frameOf(page, name)
    return {
      background: await style(frame, 'background-color'),
      border: await style(frame, 'border-top-color'),
      line: await style(
        page.getByRole('spinbutton', { name, exact: true }),
        'border-left-color',
      ),
    }
  }
  const plain = await look('Seats')
  const invalid = await look('Invalid')
  const readonly = await look('Read-only')
  const disabled = await look('Disabled')
  expect(invalid.border).not.toBe(plain.border)
  expect(invalid.background).toBe(plain.background)
  expect(readonly.border).toBe(plain.border)
  expect(readonly.background).not.toBe(plain.background)
  expect(disabled.border).not.toBe(plain.border)
  expect(disabled.background).not.toBe(readonly.background)
  // A fieldset disables only the native controls, and hides the error.
  expect(await look('In a disabled fieldset')).toEqual(disabled)
  for (const { border, line } of [plain, invalid, readonly, disabled]) {
    expect(line).toBe(border)
  }

  // At a limit only that button fades.
  const buttons = frameOf(page, 'At its limit').getByRole('button')
  await expect(buttons.first()).toBeDisabled()
  expect(Number(await style(buttons.first(), 'opacity'))).toBeLessThan(1)
  expect(await style(buttons.last(), 'opacity')).toBe('1')
  await expectNoAxeViolations(page)
})

for (const forcedColors of ['none', 'active'] as const) {
  test(`only one ring shows, whole, with forced colors ${forcedColors}`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors })
    await gotoLooks(page, playgroundUrl)
    const frame = frameOf(page, 'Seats')
    expect(await rings(frame)).toEqual([])

    await page.getByRole('spinbutton', { name: 'Seats' }).focus()
    expect(await rings(frame)).toEqual(['root'])

    // The buttons are not in the Tab order, so only a script focuses them.
    for (const name of ['decrement', 'increment']) {
      const button = frame.locator(`[data-part=${name}]`)
      await button.focus()
      expect(await rings(frame)).toEqual([name])
      // Inside the button, so neither the frame nor the input covers it.
      const { offset, width } = await button.evaluate((element) => {
        const { outlineOffset, outlineWidth } = getComputedStyle(element)
        return {
          offset: parseFloat(outlineOffset),
          width: parseFloat(outlineWidth),
        }
      })
      expect(width).toBeGreaterThanOrEqual(2)
      expect(offset).toBeLessThanOrEqual(-width)
    }
  })
}

test('your own order of the parts has one line between two parts', async ({
  page,
  playgroundUrl,
}) => {
  await gotoLooks(page, playgroundUrl)
  // The input, then both buttons.
  const lines = await frameOf(page, 'Own markup').evaluate((root) => {
    const color = getComputedStyle(root).borderTopColor
    return [...root.querySelectorAll('button, input:not([type=hidden])')].map(
      (part) => {
        const css = getComputedStyle(part)
        const line = (side: 'Left' | 'Right') =>
          css[`border${side}Width`] === '1px' &&
          css[`border${side}Color`] === color
        return [line('Left'), line('Right')]
      },
    )
  })
  expect(lines.slice(0, 3)).toEqual([
    [false, true],
    [false, false],
    [true, false],
  ])
})

test('content in a slot replaces the sign', async ({ page, playgroundUrl }) => {
  await gotoLooks(page, playgroundUrl)
  const icons = await signs(frameOf(page, 'Icons'))
  expect(icons.map((sign) => sign.painted)).toEqual([false, false])
  await expect(frameOf(page, 'Icons').locator('button svg')).toHaveCount(2)

  // One slot leaves the other button its sign, and text is content too.
  expect(await signs(frameOf(page, 'One word'))).toEqual([
    drawn,
    { painted: false, textShows: true, clipped: false },
  ])
  // Without the themed wrapper nothing says what the text is, so it stays.
  for (const name of ['Headless', 'Own markup']) {
    for (const sign of await signs(frameOf(page, name))) {
      expect(sign, name).toEqual({
        painted: false,
        textShows: true,
        clipped: false,
      })
    }
  }
})

test('the text sign stays hidden when an app restyles the button', async ({
  page,
  playgroundUrl,
}) => {
  await gotoLooks(page, playgroundUrl)
  await page.addStyleTag({
    content:
      '.ghost-number-input__button { font-size: 2rem; padding-inline: 12px; color: teal }',
  })
  expect(await signs(frameOf(page, 'Seats'))).toEqual([drawn, drawn])
})

for (const width of [1280, 375]) {
  test(`no formatted number is cut off at ${String(width)}px`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    const expectRoom = async (field: Locator, value: string) => {
      await expect(field).toHaveValue(value)
      const hidden = await field.evaluate(
        (input) => input.scrollWidth - input.clientWidth,
      )
      expect(hidden, value).toBeLessThanOrEqual(0)
    }
    for (const density of ['compact', 'comfortable', 'spacious']) {
      await gotoLooks(page, playgroundUrl, `?density=${density}`)
      await expectRoom(
        page.getByRole('spinbutton', { name: 'Price' }),
        '$1,250.00',
      )
    }
    for (const [id, name, typed, shown] of [
      ['themed', 'Retry delay', '300', '300 seconds'],
      ['workshop-booking', 'Session length', '180', '180 minutes'],
      ['order-limits', 'Monthly spend cap', '125000', '$125,000'],
    ] as const) {
      await page.goto(`${playgroundUrl}/examples.html?id=number-input/${id}`)
      const field = page.getByRole('spinbutton', { name })
      await field.fill(typed)
      await field.press('Enter')
      await expectRoom(field, shown)
    }
  })
}

for (const deviceScaleFactor of [1, 2]) {
  test.describe(`on a touch screen at scale ${String(deviceScaleFactor)}`, () => {
    test.use({ hasTouch: true, isMobile: true, deviceScaleFactor })

    test('each button of the number input is at least 44px by 44px', async ({
      page,
      playgroundUrl,
    }) => {
      await gotoLooks(page, playgroundUrl)
      const boxes = await page
        .locator('.ghost-number-input__button')
        .evaluateAll((buttons) =>
          buttons.map((button) => {
            const { width, height } = button.getBoundingClientRect()
            return Math.min(width, height)
          }),
        )
      expect(boxes.length).toBeGreaterThan(20)
      for (const box of boxes) expect(box).toBeGreaterThanOrEqual(44)
    })
  })
}

test('a tag on several lines keeps its text away from its border', async ({
  page,
  playgroundUrl,
}) => {
  await gotoLooks(page, playgroundUrl)
  const { lines, above, below } = await page
    .locator('.tags-long [data-part=tag]')
    .evaluate((tag) => {
      const label = tag.querySelector('span')
      if (!label) throw new Error('No label')
      const range = document.createRange()
      range.selectNodeContents(label)
      const text = range.getBoundingClientRect()
      const box = tag.getBoundingClientRect()
      return {
        lines: range.getClientRects().length,
        above: text.top - box.top,
        below: box.bottom - text.bottom,
      }
    })
  expect(lines).toBeGreaterThanOrEqual(3)
  expect(above).toBeGreaterThanOrEqual(4)
  expect(below).toBeGreaterThanOrEqual(4)
})

/** What a tag looks like, with its remove button. */
function tagLook(tag: Locator) {
  return tag.evaluate((element) => {
    const read = (target: Element, names: readonly string[], pseudo?: string) =>
      Object.fromEntries(
        names.map((name) => [
          name,
          getComputedStyle(target, pseudo).getPropertyValue(name),
        ]),
      )
    const remove = element.querySelector('[data-part=remove]')
    if (!remove) throw new Error('No remove button')
    return {
      tag: read(element, [
        'background-color',
        'border-top-color',
        'border-top-width',
        'border-top-left-radius',
        'color',
        'font-family',
        'font-size',
        'font-weight',
        'letter-spacing',
      ]),
      remove: read(remove, ['color', 'border-top-left-radius']),
      cross: read(
        remove,
        ['background-color', 'width', 'height', 'clip-path'],
        '::before',
      ),
    }
  })
}

for (const palette of palettes) {
  for (const mode of modes) {
    test(`a tag in the field looks like GhostTag in ${palette} ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      await gotoLooks(page, playgroundUrl, `?theme=${palette}&mode=${mode}`)
      for (const size of ['sm', 'md', 'lg']) {
        const field = page.locator(`.tags-${size} [data-part=tag]`).first()
        expect(await tagLook(field), size).toEqual(
          await tagLook(page.getByTestId(`tag-${size}`)),
        )
      }
    })
  }
}

test('a tag in the field looks like GhostTag in forced colors, and its focused button has a ring', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await gotoLooks(page, playgroundUrl)
  expect(
    await tagLook(page.locator('.tags-md [data-part=tag]').first()),
  ).toEqual(await tagLook(page.getByTestId('tag-md')))

  const field = page.locator('.tags-md')
  await field.getByRole('textbox').focus()
  await page.keyboard.press('Backspace')
  const remove = field.getByRole('button', { name: 'Remove urgent' })
  await expect(remove).toBeFocused()
  for (const forcedColors of ['active', 'none'] as const) {
    await page.emulateMedia({ forcedColors })
    await expect(remove).toHaveCSS('outline-style', 'solid')
    await expect(remove).toHaveCSS('outline-width', '2px')
  }
  // The character is gone from view, the name is not.
  await expect(remove.locator('span')).toBeHidden()
})
