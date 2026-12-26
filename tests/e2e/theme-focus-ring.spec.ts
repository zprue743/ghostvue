import type { Locator } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Recipes must paint the theme's focus ring and only that one. A part that
 * leaves `outline` alone shows the browser's ring, which ignores the ring
 * tokens. A control that paints its ring on a child or `::before` shows both.
 */
interface RingCase {
  name: string
  id: GhostExampleId
  control: string
  /** Where the recipe paints the ring, when that is not the control. */
  ring?: { part?: string; pseudo?: '::before' }
}

const cases: readonly RingCase[] = [
  {
    name: 'checkbox',
    id: 'checkbox-group/at-least-one',
    control: '.ghost-checkbox',
    ring: { pseudo: '::before' },
  },
  {
    name: 'radio group item',
    id: 'field/short-form',
    control: '.ghost-radio-group-item',
    ring: { pseudo: '::before' },
  },
  {
    name: 'switch',
    id: 'breadcrumb/narrow-trail',
    control: '.ghost-switch',
    ring: { part: '[data-part="track"]' },
  },
  {
    name: 'pagination page',
    id: 'data-table/themed-invoices',
    control: '.ghost-pagination [data-part="page"]',
  },
  {
    name: 'pagination button at the end of the range',
    id: 'data-table/themed-invoices',
    control: '.ghost-pagination [data-part="previous"]',
  },
]

const outlineOf = (target: Locator, pseudo?: string) =>
  target.evaluate((element, name) => {
    const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(
      element,
      name,
    )
    return { outlineStyle, outlineWidth, outlineColor }
  }, pseudo)

/** What the ring tokens resolve to where the control sits. */
const themeRingAt = (control: Locator) =>
  control.evaluate((element) => {
    const probe = document.createElement('i')
    probe.style.outline =
      'var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color)'
    element.after(probe)
    const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(probe)
    probe.remove()
    return { outlineStyle, outlineWidth, outlineColor }
  })

test.describe('Theme focus ring', () => {
  for (const { name, id, control: selector, ring } of cases) {
    test(`${name} shows the theme ring and no browser ring`, async ({
      page,
      playgroundUrl,
    }) => {
      const example = await waitForExamplePreview(page, playgroundUrl, id)
      const control = example.locator(selector).first()

      // A key press first, so focus counts as keyboard focus.
      await page.keyboard.press('Shift')
      await control.focus()
      await expect(control).toBeFocused()

      const painted = ring?.part ? control.locator(ring.part) : control
      await expect
        .poll(() => outlineOf(painted, ring?.pseudo))
        .toEqual(await themeRingAt(control))
      if (ring) expect((await outlineOf(control)).outlineStyle).toBe('none')
    })
  }

  test('the current page keeps a visible ring in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
    const example = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/themed-invoices',
    )
    const current = example.locator('.ghost-pagination [aria-current="page"]')

    await page.keyboard.press('Shift')
    await current.focus()

    // This page opts out of forced colors for its Highlight fill, so its ring
    // depends on what the ring tokens hold in this mode.
    await expect
      .poll(() =>
        current.evaluate((element) => {
          const { outlineStyle, outlineColor, backgroundColor } =
            getComputedStyle(element)
          return outlineStyle === 'solid' && outlineColor === backgroundColor
        }),
      )
      .toBe(true)
  })
})
