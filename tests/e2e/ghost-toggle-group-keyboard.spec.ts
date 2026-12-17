import { expect } from '@playwright/test'

import {
  addFocusSentinels,
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostToggleGroup` root manifest. RTL arrow
 * mirroring is pressed in `rtl-roving.spec.ts`. Focus movement never changes
 * pressed state; only Enter, Space, or a click toggles, and the assertions
 * check real focus and `aria-pressed`, never `tabindex` alone.
 *
 * The vertical case presses ArrowDown and ArrowUp on the registered
 * `toggle-group/vertical` example, which the example axe scan also covers. Its
 * root renders `data-orientation` and no `aria-orientation`, which ARIA does
 * not allow on `role="group"`.
 */
playgroundTest.describe('GhostToggleGroup keyboard', () => {
  playgroundTest(
    'single mode: arrows, Home, and End move focus; Enter and Space toggle and can clear @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toggle-group/basic')
      const compact = page.getByRole('button', { name: 'Compact' })
      const comfortable = page.getByRole('button', { name: 'Comfortable' })
      const spacious = page.getByRole('button', { name: 'Spacious' })

      await expect(comfortable).toHaveAttribute('aria-pressed', 'true')
      await comfortable.focus()

      await page.keyboard.press('ArrowRight')
      await expect(spacious).toBeFocused()
      await expect(spacious).toHaveAttribute('aria-pressed', 'false')
      await expect(comfortable).toHaveAttribute('aria-pressed', 'true')

      // Vertical keys do nothing in a horizontal group.
      await page.keyboard.press('ArrowDown')
      await expect(spacious).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(spacious).toBeFocused()

      // Arrows wrap at both ends.
      await page.keyboard.press('ArrowRight')
      await expect(compact).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(spacious).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(spacious).toHaveAttribute('aria-pressed', 'true')
      await expect(comfortable).toHaveAttribute('aria-pressed', 'false')
      await expect(spacious).toBeFocused()

      // Single mode lets the pressed item be toggled off.
      await page.keyboard.press('Space')
      await expect(spacious).toHaveAttribute('aria-pressed', 'false')
      await expect(compact).toHaveAttribute('aria-pressed', 'false')
      await expect(comfortable).toHaveAttribute('aria-pressed', 'false')

      await page.keyboard.press('Home')
      await expect(compact).toBeFocused()
      await page.keyboard.press('Space')
      await expect(compact).toHaveAttribute('aria-pressed', 'true')
      await page.keyboard.press('End')
      await expect(spacious).toBeFocused()
      await expect(compact).toHaveAttribute('aria-pressed', 'true')
      await expectNoAxeViolations(page)
    },
  )

  playgroundTest(
    'multiple mode: Enter and Space toggle items independently @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toggle-group/multiple')
      const bold = page.getByRole('button', { name: 'Bold' })
      const italic = page.getByRole('button', { name: 'Italic' })
      const underline = page.getByRole('button', { name: 'Underline' })

      await expect(bold).toHaveAttribute('aria-pressed', 'true')
      await bold.focus()
      await page.keyboard.press('ArrowRight')
      await expect(italic).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(italic).toHaveAttribute('aria-pressed', 'true')
      await expect(bold).toHaveAttribute('aria-pressed', 'true')

      await page.keyboard.press('End')
      await expect(underline).toBeFocused()
      await page.keyboard.press('Space')
      await expect(underline).toHaveAttribute('aria-pressed', 'true')

      await page.keyboard.press('Home')
      await expect(bold).toBeFocused()
      await page.keyboard.press('Space')
      await expect(bold).toHaveAttribute('aria-pressed', 'false')
      await expect(italic).toHaveAttribute('aria-pressed', 'true')
      await expect(underline).toHaveAttribute('aria-pressed', 'true')
    },
  )

  playgroundTest(
    'Tab enters at the pressed item and leaves the group in one press @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toggle-group/basic')
      const { before, after } = await addFocusSentinels(page)
      const compact = page.getByRole('button', { name: 'Compact' })
      const comfortable = page.getByRole('button', { name: 'Comfortable' })
      const spacious = page.getByRole('button', { name: 'Spacious' })

      await before.focus()
      await page.keyboard.press('Tab')
      await expect(comfortable).toBeFocused()

      // Leaving after arrowing away resets the stop to the pressed item.
      await page.keyboard.press('ArrowRight')
      await expect(spacious).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(comfortable).toBeFocused()
      await expect(compact).not.toBeFocused()
    },
  )

  playgroundTest(
    'vertical group moves focus with ArrowDown and ArrowUp without toggling @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toggle-group/vertical')
      const group = page.getByRole('group', { name: 'Vertical alignment' })
      const top = group.getByRole('button', { name: 'Top' })
      const middle = group.getByRole('button', { name: 'Middle' })
      const bottom = group.getByRole('button', { name: 'Bottom' })
      const pressedState = async (): Promise<(string | null)[]> =>
        Promise.all(
          [top, middle, bottom].map((item) =>
            item.getAttribute('aria-pressed'),
          ),
        )

      await expect(group).toHaveAttribute('data-orientation', 'vertical')
      await expect(group).not.toHaveAttribute('aria-orientation')
      await expect(top).toHaveAttribute('aria-pressed', 'true')
      const initial = await pressedState()
      await top.focus()

      await page.keyboard.press('ArrowDown')
      await expect(middle).toBeFocused()
      // Horizontal arrows are ignored by a vertical root.
      await page.keyboard.press('ArrowRight')
      await expect(middle).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(middle).toBeFocused()

      await page.keyboard.press('ArrowDown')
      await expect(bottom).toBeFocused()
      // ArrowDown wraps from the last item to the first, ArrowUp back again.
      await page.keyboard.press('ArrowDown')
      await expect(top).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(bottom).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(middle).toBeFocused()

      // Moving focus never changes pressed state.
      expect(await pressedState()).toEqual(initial)
      await expect(top).toHaveAttribute('aria-pressed', 'true')
      await expectNoAxeViolations(page)
    },
  )
})
