import type { Locator } from '@playwright/test'

import { paintedColor } from '../support/painted-color'
import { expect, playgroundTest as test } from '../support/playground'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * The hint of an empty field: `::placeholder` in the text controls, and the
 * text in place of a value elsewhere. Every control paints the same color, so
 * fields side by side match. It reads at 4.5:1 on the fill behind it and still
 * looks different from a value. The fixture shows one form per palette and mode.
 */
const palettes = ['default', 'calm', 'vibrant', 'mono'] as const
const modes = ['light', 'dark'] as const

const placeholders = {
  input: '[data-control="input"]',
  'invalid input': '[data-control="invalid-input"]',
  textarea: '[data-control="textarea"]',
  'password input': '.ghost-password-input input',
  'number input': '.ghost-number-input__input',
  'tags input': '.tags-input input',
  combobox: '[data-control="combobox"]',
  'date picker': '[data-control="date-picker"]',
  'time picker': '[data-control="time-picker"]',
  'command palette': '[data-control="command-palette"]',
  'editable field': '.editing input',
} as const

const emptyValues = {
  select: '[data-control="select"] [data-part="value"]',
  'tree select': '[data-control="tree-select"] [data-part="value"]',
  'color picker': '[data-control="color-picker"] [data-part="value"]',
  editable: '.editable [data-part="display"]',
} as const

/** The same controls with a choice, which must not look like a hint. */
const chosenValues = {
  select: '[data-control="chosen-select"] [data-part="value"]',
  'tree select': '[data-control="chosen-tree-select"] [data-part="value"]',
  'color picker': '[data-control="chosen-color-picker"] [data-part="value"]',
  editable: '.chosen-editable [data-part="display"]',
} as const

/** The painted hint, a value's text in its place, and the fill behind both. */
async function hintColors(control: Locator, pseudo: '::placeholder' | null) {
  const style = await control.evaluate((element, pseudoElement) => {
    const hint = getComputedStyle(element, pseudoElement)
    // Every fill from the page inwards; some controls have none of their own.
    const fills = [getComputedStyle(element).backgroundColor]
    let part = element.parentElement
    while (part) {
      fills.unshift(getComputedStyle(part).backgroundColor)
      part = part.parentElement
    }
    return {
      color: hint.color,
      opacity: pseudoElement ? Number(hint.opacity) : 1,
      value: getComputedStyle(element).getPropertyValue('--ghost-text-default'),
      fills: fills.map((color) => ({ color })),
    }
  }, pseudo)
  return {
    hint: await paintedColor(control, [
      ...style.fills,
      { color: style.color, opacity: style.opacity },
    ]),
    value: await paintedColor(control, [{ color: style.value }]),
    fill: await paintedColor(control, style.fills),
  }
}

for (const palette of palettes) {
  for (const mode of modes) {
    test(`empty fields share one readable hint color in ${palette} ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.goto(`${playgroundUrl}/placeholder-text.html`)
      const form = page.getByTestId(`${palette}-${mode}`)
      await expect(form).toBeVisible()

      const hints: Record<string, string> = {}
      const measure = async (
        name: string,
        selector: string,
        pseudo: '::placeholder' | null,
      ) => {
        const control = form.locator(selector)
        if (pseudo) await expect(control).toHaveAttribute('placeholder', /\S/)
        else await expect(control).toHaveText(/\S/)
        const { hint, value, fill } = await hintColors(control, pseudo)
        expect
          .soft(wcagContrastRatio(hint, fill), `${name} on its fill`)
          .toBeGreaterThanOrEqual(4.5)
        expect
          .soft(wcagContrastRatio(value, hint), `${name} beside a value`)
          .toBeGreaterThanOrEqual(2)
        hints[name] = hint
      }
      for (const [name, selector] of Object.entries(placeholders)) {
        await measure(name, selector, '::placeholder')
      }
      for (const [name, selector] of Object.entries(emptyValues)) {
        await measure(name, selector, null)
      }

      expect(hints).toEqual(
        Object.fromEntries(
          Object.keys(hints).map((name) => [name, hints['input']]),
        ),
      )
      for (const [name, selector] of Object.entries(chosenValues)) {
        const control = form.locator(selector)
        await expect(control).toHaveText(/\S/)
        const { hint: painted, value } = await hintColors(control, null)
        expect.soft(painted, `chosen ${name}`).toBe(value)
      }
    })
  }
}

test('empty fields show the system gray in forced colors', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(`${playgroundUrl}/placeholder-text.html`)
  const form = page.getByTestId('default-light')
  await expect(form).toBeVisible()
  const gray = await paintedColor(form, [{ color: 'GrayText' }])

  for (const [name, selector] of Object.entries(placeholders)) {
    const { hint } = await hintColors(form.locator(selector), '::placeholder')
    expect.soft(hint, name).toBe(gray)
  }
  for (const [name, selector] of Object.entries(emptyValues)) {
    const { hint } = await hintColors(form.locator(selector), null)
    expect.soft(hint, name).toBe(gray)
  }
  for (const [name, selector] of Object.entries(chosenValues)) {
    const { hint: painted } = await hintColors(form.locator(selector), null)
    expect.soft(painted, `chosen ${name}`).not.toBe(gray)
  }
})
