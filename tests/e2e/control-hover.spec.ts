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

/** Fields, which get the strong border of an input, on `/field-states.html`. */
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

/** A control that gets a tint or another text color, on `/control-states.html`. */
interface TintedControl extends HoverControl {
  /** The color on hover, as CSS. */
  readonly hover: string
  /** Where the color is painted, if not on the element itself. */
  readonly pseudo?: '::before'
}

/** A color over the fill of the control, as strong as on a tab or checkbox. */
function tint(color: string, fill = 'transparent'): string {
  return `color-mix(in oklab, var(${color}) calc(100% * var(--ghost-state-layer-hover)), ${fill})`
}

const surface = 'var(--ghost-surface-bg)'
const background = 'background-color'

const tinted: Readonly<Record<string, TintedControl>> = {
  checkbox: {
    selector: '[data-control=checkbox]',
    property: background,
    pseudo: '::before',
    hover: tint('--ghost-action-primary-bg', surface),
  },
  radio: {
    selector: '[data-control=radio-day]',
    property: background,
    pseudo: '::before',
    hover: tint('--ghost-action-primary-bg', surface),
  },
  'checked radio': {
    selector: '[data-control=radio-week]',
    property: background,
    pseudo: '::before',
    hover: tint('--ghost-action-primary-bg', surface),
  },
  'invalid radio': {
    selector: '[data-control=invalid-radio-day]',
    property: background,
    pseudo: '::before',
    hover: tint('--ghost-border-danger', surface),
  },
  'slider thumb': {
    selector: '[data-control=slider] [data-part=thumb]',
    property: background,
    hover: tint('--ghost-action-primary-bg', surface),
  },
  'toggle item': {
    selector: '[data-control=toggle-italic]',
    property: background,
    hover: tint('--ghost-surface-fg'),
  },
  'label of a toggle item': {
    selector: '[data-control=toggle-italic]',
    property: 'color',
    hover: 'var(--ghost-surface-fg)',
  },
  'pressed toggle item': {
    selector: '[data-control=toggle-bold]',
    property: background,
    hover: tint('--ghost-surface-fg', 'var(--ghost-elevation-2-bg)'),
  },
  segment: {
    selector: '[data-control=segment-board]',
    property: background,
    hover: tint('--ghost-surface-fg'),
  },
  'label of a segment': {
    selector: '[data-control=segment-board]',
    property: 'color',
    hover: 'var(--ghost-surface-fg)',
  },
  'accordion trigger': {
    selector: '[data-control=accordion-returns]',
    property: background,
    hover: tint('--ghost-surface-fg'),
  },
  'collapsible trigger': {
    selector: '[data-control=collapsible]',
    property: background,
    hover: tint('--ghost-surface-fg'),
  },
  'link in prose': {
    selector: '[data-control=prose-link]',
    property: 'color',
    hover: 'var(--ghost-action-primary-bg-hover)',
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

async function openControls(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${playgroundUrl}/control-states.html${query}`)
  await expect(
    page.getByTestId('rest').locator('[data-control=prose-link]'),
  ).toBeVisible()
}

function read(
  locator: Locator,
  property: string,
  pseudo?: string,
): Promise<string> {
  return locator.evaluate(
    (element, [name, part]) =>
      getComputedStyle(element, part).getPropertyValue(name),
    [property, pseudo] as const,
  )
}

/** A token as the color that the browser computes from it. */
function token(page: Page, name: string): Promise<string> {
  return color(page, `var(${name})`)
}

/** A CSS color as the browser computes it inside the theme. */
function color(page: Page, css: string): Promise<string> {
  return page.locator('.ghost-theme').evaluate((theme, value) => {
    const probe = document.createElement('i')
    probe.style.color = value
    theme.append(probe)
    const { color } = getComputedStyle(probe)
    probe.remove()
    return color
  }, css)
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

for (const palette of palettes) {
  for (const mode of modes) {
    test(`controls react to the mouse in the way of their kind, ${palette} ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      await openControls(page, playgroundUrl, `?theme=${palette}&mode=${mode}`)
      for (const [name, control] of Object.entries(tinted)) {
        const { property, pseudo } = control
        const target = find(page, control)
        const expected = await color(page, control.hover)
        await target.scrollIntoViewIfNeeded()
        const size = await target.boundingBox()
        await page.mouse.move(0, 0)
        expect(await read(target, property, pseudo), name).not.toBe(expected)
        await target.hover()
        expect(await read(target, property, pseudo), name).toBe(expected)
        expect(await target.boundingBox(), name).toEqual(size)

        // A link has no disabled state.
        if (name === 'link in prose') continue
        const disabled = find(page, control, 'disabled')
        const resting = await read(disabled, property, pseudo)
        await disabled.hover({ force: true })
        expect(await read(disabled, property, pseudo), name).toBe(resting)
      }
    })
  }
}

test('nothing reacts where a click changes nothing', async ({
  page,
  playgroundUrl,
}) => {
  await openControls(page, playgroundUrl)
  for (const name of [
    'segment-list',
    // Open, in an accordion that always keeps one item open.
    'accordion-shipping',
  ]) {
    const target = page.getByTestId('rest').locator(`[data-control=${name}]`)
    const resting = [
      await read(target, background),
      await read(target, 'color'),
    ]
    await target.hover()
    expect(
      [await read(target, background), await read(target, 'color')],
      name,
    ).toEqual(resting)
  }
})

test('a disclosure trigger that is a button reacts as that button', async ({
  page,
  playgroundUrl,
}) => {
  await openControls(page, playgroundUrl)
  const look = async (name: string) => {
    const target = page.getByTestId('rest').locator(`[data-control=${name}]`)
    const styles = async () => {
      // A button fades to its next color.
      await target.evaluate((element) =>
        Promise.all(
          element
            .getAnimations({ subtree: true })
            .map(({ finished }) => finished),
        ),
      )
      return [
        await read(target, background),
        await read(target, 'color'),
        await read(target, 'border-top-color'),
        await read(target, 'opacity', '::after'),
      ]
    }
    await page.mouse.move(0, 0)
    const resting = await styles()
    await target.hover()
    return { resting, hovered: await styles() }
  }
  const trigger = await look('collapsible-button')
  expect(trigger.hovered).not.toEqual(trigger.resting)
  expect(trigger).toEqual(await look('button'))
})

test('no control takes a tint in forced colors', async ({
  page,
  playgroundUrl,
}) => {
  await openControls(page, playgroundUrl)
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  for (const [name, control] of Object.entries(tinted)) {
    const { property, pseudo } = control
    const target = find(page, control)
    await page.mouse.move(0, 0)
    const resting = await read(target, property, pseudo)
    await target.hover()
    // Above all the link: its hover token is a button color there, and the text
    // would disappear into the page.
    expect(await read(target, property, pseudo), name).toBe(resting)
  }
})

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

    await openControls(page, playgroundUrl)
    for (const [name, control] of Object.entries(tinted)) {
      // The recipe of the checkbox still reacts to a tap.
      if (name === 'checkbox') continue
      const target = find(page, control)
      await target.tap()
      expect(
        await target.evaluate((element) => element.matches(':hover')),
        name,
      ).toBe(true)
      // The tap can change the state, so the next tap is the one to compare with.
      const tapped = await read(target, control.property, control.pseudo)
      await page.getByRole('heading', { level: 1 }).tap()
      expect(
        await target.evaluate((element) => element.matches(':hover')),
        name,
      ).toBe(false)
      expect(await read(target, control.property, control.pseudo), name).toBe(
        tapped,
      )
    }
  })
})
