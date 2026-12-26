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

  playgroundTest(
    `a long ${overlay} that starts at a far field shows it without scrolling the page @cross-browser`,
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 800, height: 500 })
      await page.goto(`${playgroundUrl}/long-overlay-focus.html?start=30`)
      const trigger = page.getByRole('button', { name: `Open long ${overlay}` })
      await trigger.scrollIntoViewIfNeeded()
      await page.evaluate(() => {
        window.scrollTo(0, 120)
      })

      await trigger.focus()
      await page.keyboard.press('Enter')
      const surface = page.getByRole('dialog', { name: `Long ${overlay}` })
      const field = surface.getByRole('textbox', { name: 'Field 30' })
      await expect(field).toBeFocused()
      await expect(field).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => window.scrollY)).toBe(120)
    },
  )

  playgroundTest(
    `a long ${overlay} that starts at a visible field stays at its start`,
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 800, height: 500 })
      await page.goto(`${playgroundUrl}/long-overlay-focus.html?start=2`)
      await page.getByRole('button', { name: `Open long ${overlay}` }).focus()
      await page.keyboard.press('Enter')
      const surface = page.getByRole('dialog', { name: `Long ${overlay}` })
      await expect(
        surface.getByRole('textbox', { name: 'Field 2', exact: true }),
      ).toBeFocused()
      expect(await surface.evaluate((element) => element.scrollTop)).toBe(0)
    },
  )
}

playgroundTest(
  'a drawer that deletes the row it was opened from returns focus to the list heading @cross-browser',
  async ({ page, playgroundUrl }) => {
    await page.goto(`${playgroundUrl}/long-overlay-focus.html`)
    const row = page.getByRole('button', { name: 'Order 1' })
    const drawer = page.getByRole('dialog', { name: 'Order 1' })

    // While the row is there, focus goes back to it.
    await row.focus()
    await page.keyboard.press('Enter')
    await expect(drawer.getByRole('button', { name: 'Close' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(row).toBeFocused()

    await page.keyboard.press('Enter')
    await drawer.getByRole('button', { name: 'Delete order' }).focus()
    await page.keyboard.press('Enter')
    await expect(row).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('heading', { name: 'Orders' })).toBeFocused()
  },
)

playgroundTest(
  'a drawer whose content loads late takes focus when it is ready @cross-browser',
  async ({ page, playgroundUrl }) => {
    await page.goto(`${playgroundUrl}/long-overlay-focus.html`)
    await page.getByRole('button', { name: 'Open late drawer' }).focus()
    await page.keyboard.press('Enter')
    const drawer = page.getByRole('dialog', { name: 'Late drawer' })
    const skeleton = drawer.getByRole('button', { name: 'Skeleton' })
    await expect(skeleton).toBeVisible()
    await expect(skeleton).not.toBeFocused()
    await expect(page.locator('#app')).toHaveAttribute('inert', '')

    // Loading finishes without the user touching the drawer. Playwright's
    // `dispatchEvent` crashes Firefox when the element goes away in its handler.
    await skeleton.evaluate((element) => {
      ;(element as HTMLElement).click()
    })
    await expect(drawer.getByRole('button', { name: 'Edit' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(drawer.getByRole('button', { name: 'Close' })).toBeFocused()
  },
)
