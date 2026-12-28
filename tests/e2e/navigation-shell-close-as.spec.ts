import type { Locator } from '@playwright/test'

import { expect, playgroundTest as test } from '../support'

/*
 * `closeAs` of GhostNavigationShellPanel (docs/components/navigation-shell-spec.md,
 * "Own close button"): the app's button works like the built-in one and keeps
 * the look it has outside the shell.
 */

/** The properties the shell recipe would otherwise put on the close button. */
const look = (button: Locator) =>
  button.evaluate((element) => {
    const style = getComputedStyle(element)
    return [
      'background-color',
      'border-top-color',
      'border-top-width',
      'border-radius',
      'color',
      'font-size',
      'font-weight',
      'min-height',
      'min-width',
      'padding-top',
      'padding-left',
    ].map((name) => {
      const value = style.getPropertyValue(name)
      // A flex item reports an unset minimum as `auto`, a grid item as 0px.
      return `${name}: ${value === 'auto' ? '0px' : value}`
    })
  })

for (const kind of ['button', 'wrapper'] as const) {
  test(`closes the drawer from the app's ${kind} and returns focus @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 })
    await page.goto(`${playgroundUrl}/navigation-shell.html?close-as=${kind}`)
    const trigger = page.getByRole('button', { name: 'Menu', exact: true })
    const drawer = page.getByRole('dialog', { name: 'Main navigation' })
    const close = drawer.getByRole('button', { name: 'Close' })
    const beside = page.getByTestId('beside-shell')

    for (const key of ['Enter', 'Space']) {
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(close).toBeFocused()
      await page.keyboard.press(key)
      await expect(drawer).toHaveCount(0)
      await expect(trigger).toBeFocused()
    }

    await trigger.click()
    await expect(close).toHaveAttribute('data-custom', '')
    // Away from the pointer and the ring, so both show their resting look.
    await drawer.getByRole('link', { name: 'Pricing' }).focus()
    await page.mouse.move(0, 0)
    const inShell = await look(close)
    await close.click()
    await expect(drawer).toHaveCount(0)
    await expect.poll(() => look(beside)).toEqual(inShell)
  })
}
