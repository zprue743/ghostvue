import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Reaction to the mouse (docs/standards/public-api.md#convention-hover): what
 * each control changes while the pointer is over it. Add a control here when
 * its recipe gets a hover.
 */
interface HoverControl {
  /** The element that reacts, in the sections of the fixture. */
  readonly selector: string
  /** The property that changes. */
  readonly property: string
}

const controls: Readonly<Record<string, HoverControl>> = {
  input: { selector: '[data-field=input]', property: 'border-top-color' },
  textarea: { selector: '[data-field=textarea]', property: 'border-top-color' },
  mention: { selector: '[data-field=mention]', property: 'border-top-color' },
  'tags input': { selector: '.ghost-tags-input', property: 'border-top-color' },
  'prompt composer': {
    selector: '[data-field=composer]',
    property: 'border-top-color',
  },
}

/** The control in the section of a state: `rest`, `disabled` and so on. */
function find(page: Page, { selector }: HoverControl, state = 'rest'): Locator {
  return page.getByTestId(state).locator(selector)
}

const palettes = ['default', 'calm', 'vibrant', 'mono'] as const
const modes = ['light', 'dark'] as const

async function open(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${playgroundUrl}/field-states.html${query}`)
  await expect(page.locator('.tags-draft')).toBeVisible()
}

function read(locator: Locator, property: string): Promise<string> {
  return locator.evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property,
  )
}

/** A token as the color that the browser computes from it. */
function token(page: Page, name: string): Promise<string> {
  return page.locator('.ghost-theme').evaluate((theme, value) => {
    const probe = document.createElement('i')
    probe.style.color = `var(${value})`
    theme.append(probe)
    const { color } = getComputedStyle(probe)
    probe.remove()
    return color
  }, name)
}

for (const palette of palettes) {
  for (const mode of modes) {
    test(`fields react to the mouse as an input does, ${palette} ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, `?theme=${palette}&mode=${mode}`)
      const strong = await token(page, '--ghost-border-strong')
      for (const [name, control] of Object.entries(controls)) {
        const target = find(page, control)
        const size = await target.boundingBox()
        expect(await read(target, control.property), name).not.toBe(strong)
        await target.hover()
        expect(await read(target, control.property), name).toBe(strong)
        expect(await target.boundingBox(), name).toEqual(size)

        const disabled = find(page, control, 'disabled')
        const resting = await read(disabled, control.property)
        await disabled.hover()
        expect(await read(disabled, control.property), name).toBe(resting)
      }
    })
  }
}

test('hover keeps a danger border and the focus ring', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl)
  const strong = await token(page, '--ghost-border-strong')
  const danger = await token(page, '--ghost-border-danger')
  for (const selector of [
    '[data-field=input]',
    '[data-field=textarea]',
    '[data-field=mention]',
    '.ghost-tags-input',
  ]) {
    const invalid = page.locator(`[data-testid=invalid] ${selector}`)
    await invalid.hover()
    expect(await read(invalid, 'border-top-color'), selector).toBe(danger)
    // Read-only fields react, as a read-only input does.
    const readonly = page.locator(`[data-testid=readonly] ${selector}`)
    await readonly.hover()
    expect(await read(readonly, 'border-top-color'), selector).toBe(strong)
  }
  for (const [name, definition] of Object.entries(controls)) {
    const control = find(page, definition)
    // The field itself, or the text box inside a frame.
    await control
      .and(page.getByRole('textbox'))
      .or(control.getByRole('textbox'))
      .focus()
    const focused = await read(control, 'outline')
    expect(await read(control, 'outline-style'), name).toBe('solid')
    await control.hover()
    expect(await read(control, 'outline'), name).toBe(focused)
  }
})

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('no control stays colored after a tap', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    for (const [name, control] of Object.entries(controls)) {
      // The recipe of the input itself still reacts to a tap.
      if (name === 'input') continue
      const target = find(page, control)
      const resting = await read(target, control.property)
      await target.tap()
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur()
        }
      })
      expect(
        await target.evaluate((element) => element.matches(':hover')),
        name,
      ).toBe(true)
      expect(await read(target, control.property), name).toBe(resting)
    }
  })
})
