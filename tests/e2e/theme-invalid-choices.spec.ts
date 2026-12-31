import { expect, type Locator, type Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { waitForExamplePreview } from '../support'
import { paintedColor } from '../support/painted-color'
import { playgroundTest as test } from '../support/playground'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * A checkbox, a radio and a switch show an error in the control itself, and not
 * only in the message below it. The colors are what the browser paints.
 */
type Control = 'checkbox' | 'radio' | 'switch'

/** What shows an error: the edge of the control, and what is in it. */
interface Look {
  edge: string
  width: number
  fill: string
  mark: string
}

function lookOf(control: Locator, kind: Control): Promise<Look> {
  return control.evaluate((element, of) => {
    const read = (part: Element | null, pseudo?: string) => {
      if (!part) throw new Error('The control has no such part')
      return getComputedStyle(part, pseudo)
    }
    if (of !== 'switch') {
      const box = read(element, '::before')
      return {
        edge: box.borderTopColor,
        width: Number.parseFloat(box.borderTopWidth),
        fill: box.backgroundColor,
        mark:
          of === 'radio' ? read(element, '::after').backgroundColor : box.color,
      }
    }
    const track = read(element.querySelector('[data-part="track"]'))
    const thumb = read(element.querySelector('[data-part="thumb"]'))
    // The edge is a shadow, and in forced colors a border.
    const shadow = /^(rgba?\([^)]+\)) 0px 0px 0px ([\d.]+)px inset/.exec(
      track.boxShadow,
    )
    return {
      edge: shadow?.[1] ?? track.borderTopColor,
      width: Number.parseFloat(shadow?.[2] ?? track.borderTopWidth),
      fill: track.backgroundColor,
      mark: thumb.backgroundColor,
    }
  }, kind)
}

const schemes = [
  { name: 'light', mode: 'light', forcedColors: 'none' },
  { name: 'dark', mode: 'dark', forcedColors: 'none' },
  { name: 'light forced colors', mode: 'light', forcedColors: 'active' },
  { name: 'dark forced colors', mode: 'dark', forcedColors: 'active' },
] as const
type Scheme = (typeof schemes)[number]

async function open(
  page: Page,
  url: string,
  id: GhostExampleId,
  { mode, forcedColors }: Scheme,
): Promise<Locator> {
  await page.emulateMedia({
    colorScheme: mode,
    forcedColors,
    reducedMotion: 'reduce',
  })
  return waitForExamplePreview(page, url, id, { theme: 'default', mode })
}

/** The contrast with the surface that the example is on. */
async function contrastWithSurface(
  control: Locator,
  color: string,
): Promise<number> {
  const surface = await control.evaluate((element) => {
    for (let node = element.parentElement; node; node = node.parentElement) {
      const { backgroundColor } = getComputedStyle(node)
      if (!backgroundColor.endsWith(', 0)')) return backgroundColor
    }
    return 'Canvas'
  })
  return wcagContrastRatio(
    await paintedColor(control, [{ color: surface }, { color }]),
    await paintedColor(control, [{ color: surface }]),
  )
}

const inField: readonly {
  id: GhostExampleId
  kind: Control
  /** Solves the error. */
  fix: string
}[] = [
  { id: 'checkbox/invalid', kind: 'checkbox', fix: 'A second person has' },
  { id: 'switch/invalid', kind: 'switch', fix: 'Two-step sign-in' },
  { id: 'radio-group/invalid', kind: 'radio', fix: 'Pick up in a store' },
  { id: 'checkbox-group/field', kind: 'checkbox', fix: 'Read deployments' },
]

for (const scheme of schemes) {
  for (const { id, kind, fix } of inField) {
    test(`${id} shows its error in ${scheme.name}`, async ({
      page,
      playgroundUrl,
    }) => {
      const stage = await open(page, playgroundUrl, id, scheme)
      const controls = stage.getByRole(kind)
      const count = await controls.count()
      expect(count).toBeGreaterThan(1)
      const invalid: Look[] = []
      for (let index = 0; index < count; index += 1) {
        const control = controls.nth(index)
        const look = await lookOf(control, kind)
        expect(look.width).toBe(2)
        expect(
          await contrastWithSurface(control, look.edge),
        ).toBeGreaterThanOrEqual(3)
        invalid.push(look)
      }

      await stage.getByRole(kind, { name: fix }).click()
      for (let index = 0; index < count; index += 1) {
        const look = await lookOf(controls.nth(index), kind)
        expect(look.width).toBeLessThan(2)
        expect(look).not.toEqual(invalid[index])
      }
    })
  }

  test(`aria-invalid alone shows an error in ${scheme.name}`, async ({
    page,
    playgroundUrl,
  }) => {
    for (const { id, kind } of [
      { id: 'checkbox/themed', kind: 'checkbox' },
      { id: 'switch/states', kind: 'switch' },
      { id: 'radio-group/themed', kind: 'radio' },
      { id: 'checkbox-group/row', kind: 'checkbox' },
    ] as const) {
      const stage = await open(page, playgroundUrl, id, scheme)
      // Bare markup has the attribute on the box, or on the group around it.
      const host = id.includes('group/')
        ? stage.locator('.ghost-radio-group, .ghost-checkbox-group')
        : stage.getByRole(kind)
      const setInvalid = (value: string) =>
        host.evaluateAll((elements, state) => {
          for (const element of elements)
            element.setAttribute('aria-invalid', state)
        }, value)
      const looks = async () => {
        const all = await stage.getByRole(kind).all()
        return Promise.all(
          all.map(async (control) => ({
            disabled: await control.isDisabled(),
            look: await lookOf(control, kind),
          })),
        )
      }

      const valid = await looks()
      await setInvalid('false')
      expect(await looks(), id).toEqual(valid)
      await setInvalid('true')
      const invalid = await looks()
      expect(invalid.some(({ disabled }) => !disabled)).toBe(true)
      for (const [index, { disabled, look }] of invalid.entries()) {
        // A person can't correct a disabled control, so it keeps its look.
        if (disabled) expect(look, id).toEqual(valid[index]?.look)
        else expect(look, id).not.toEqual(valid[index]?.look)
      }
    }
  })

  test(`focus and an error look different in ${scheme.name}`, async ({
    page,
    playgroundUrl,
  }) => {
    for (const { id, kind } of inField) {
      const stage = await open(page, playgroundUrl, id, scheme)
      const control = stage.getByRole(kind).first()
      const ring = () =>
        control.evaluate((element, of) => {
          const style =
            of === 'switch'
              ? getComputedStyle(
                  element.querySelector('[data-part="track"]') ?? element,
                )
              : getComputedStyle(element, '::before')
          return { color: style.outlineColor, style: style.outlineStyle }
        }, kind)
      const { edge } = await lookOf(control, kind)
      expect((await ring()).style, id).toBe('none')
      await control.focus()
      await page.keyboard.press('Shift')
      const focused = await ring()
      expect(focused.style, id).toBe('solid')
      expect(focused.color, id).not.toBe(edge)
      // The error stays visible inside the ring.
      expect((await lookOf(control, kind)).edge, id).toBe(edge)
    }
  })
}

test('choice cards show an error on the card and not in the box', async ({
  page,
  playgroundUrl,
}) => {
  const stage = await open(
    page,
    playgroundUrl,
    'checkbox-group/room-extras',
    schemes[0],
  )
  const box = stage.getByRole('checkbox').first()
  const valid = await lookOf(box, 'checkbox')
  await stage.locator('.ghost-checkbox-group').evaluate((element) => {
    element.setAttribute('aria-invalid', 'true')
  })
  expect(await lookOf(box, 'checkbox')).toEqual(valid)
})
