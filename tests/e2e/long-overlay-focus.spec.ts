import { expect, playgroundTest } from '../support'

/**
 * Focus that wraps at the ends of a modal trap must land on a control the user
 * can see. `/long-overlay-focus.html` is a test-only playground fixture with
 * 40 fields in a themed dialog and in a themed drawer.
 */
for (const overlay of ['dialog', 'drawer'] as const) {
  playgroundTest(
    `Tab and Shift+Tab that wrap in a long ${overlay} show the focused control @cross-browser`,
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 800, height: 500 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`${playgroundUrl}/long-overlay-focus.html`)

      const trigger = page.getByRole('button', { name: `Open long ${overlay}` })
      await trigger.scrollIntoViewIfNeeded()
      // Start away from the top, so a page that jumps either way is noticed.
      await page.evaluate(() => {
        window.scrollTo(0, 120)
      })
      const pageScroll = () => page.evaluate(() => window.scrollY)
      expect(await pageScroll()).toBe(120)

      await trigger.focus()
      await page.keyboard.press('Enter')
      const surface = page.getByRole('dialog', { name: `Long ${overlay}` })
      const first = surface.getByRole('textbox', {
        name: 'Field 1',
        exact: true,
      })
      const close = surface.getByRole('button', { name: 'Close' })
      await expect(first).toBeFocused()
      await expect(first).toBeInViewport({ ratio: 1 })
      await expect(close).not.toBeInViewport()
      expect(await pageScroll()).toBe(120)

      await page.keyboard.press('Shift+Tab')
      await expect(close).toBeFocused()
      await expect(close).toBeInViewport({ ratio: 1 })
      await expect(first).not.toBeInViewport()

      await page.keyboard.press('Tab')
      await expect(first).toBeFocused()
      // WebKit scrolls to the text in a field and leaves 3px of its edge out,
      // the same as for a Tab that does not wrap.
      await expect(first).toBeInViewport({ ratio: 0.8 })
      expect(await pageScroll()).toBe(120)
    },
  )
}
