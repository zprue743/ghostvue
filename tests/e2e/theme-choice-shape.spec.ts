import type { Locator } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * People tell a radio button from a checkbox by its shape, so neither may take
 * the other's when a theme has no rounding or a density has a lot of it.
 */
const hosts = [
  { palette: 'mono', density: 'comfortable' },
  { palette: 'default', density: 'spacious' },
] as const

/**
 * Corner radius as a share of the painted size. 0.5 and more is a circle. The
 * radius can hold a percentage of the box, so a box of that size resolves it.
 */
const rounding = (control: Locator, pseudo: '::before' | '::after') =>
  control.evaluate((element, name) => {
    const { borderTopLeftRadius, width } = getComputedStyle(element, name)
    const box = document.createElement('div')
    const radius = document.createElement('div')
    box.style.width = width
    radius.style.width = borderTopLeftRadius
    box.append(radius)
    document.body.append(box)
    const share =
      radius.getBoundingClientRect().width / box.getBoundingClientRect().width
    box.remove()
    return share
  }, pseudo)

test.describe('Theme choice control shapes', () => {
  for (const { palette, density } of hosts) {
    test(`radio buttons are round and checkboxes are not in ${palette}, ${density}`, async ({
      page,
      playgroundUrl,
    }) => {
      const useHost = () =>
        page.locator('html').evaluate(
          (element, [theme, size]) => {
            element.setAttribute('data-ghost-theme', theme)
            element.setAttribute('data-ghost-density', size)
          },
          [palette, density] as const,
        )

      const form = await waitForExamplePreview(
        page,
        playgroundUrl,
        'field/short-form',
      )
      await useHost()
      const radio = form.locator(
        '.ghost-radio-group-item[data-state="checked"]',
      )
      expect(await rounding(radio, '::before')).toBeGreaterThanOrEqual(0.5)
      expect(await rounding(radio, '::after')).toBeGreaterThanOrEqual(0.5)

      const group = await waitForExamplePreview(
        page,
        playgroundUrl,
        'checkbox-group/at-least-one',
      )
      await useHost()
      const checkbox = group.locator('.ghost-checkbox').first()
      expect(await rounding(checkbox, '::before')).toBeLessThan(1 / 3)
    })
  }
})
