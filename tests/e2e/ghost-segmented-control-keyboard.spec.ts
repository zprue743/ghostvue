import { expect } from '@playwright/test'

import {
  addFocusSentinels,
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostSegmentedControl` root manifest. RTL arrow
 * mirroring is pressed in `ghost-segmented-control.spec.ts`. Focus movement
 * never changes the selection; only Enter, Space, or a click does, and the
 * assertions check real focus and `aria-pressed`, never `tabindex` alone.
 *
 * The vertical case presses ArrowDown and ArrowUp on the registered
 * `segmented-control/vertical` example, which the example axe scan also covers. Its
 * root renders `data-orientation` and no `aria-orientation`, which ARIA does
 * not allow on `role="group"`.
 */
playgroundTest.describe('GhostSegmentedControl keyboard', () => {
  playgroundTest(
    'horizontal arrows, Home, and End move focus without selecting; Enter and Space select @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(
        page,
        playgroundUrl,
        'segmented-control/basic',
      )
      const list = page.getByRole('button', { name: 'List' })
      const grid = page.getByRole('button', { name: 'Grid' })
      const board = page.getByRole('button', { name: 'Board' })

      await expect(list).toHaveAttribute('aria-pressed', 'true')
      await list.focus()

      await page.keyboard.press('ArrowRight')
      await expect(grid).toBeFocused()
      await expect(grid).toHaveAttribute('aria-pressed', 'false')
      await expect(list).toHaveAttribute('aria-pressed', 'true')

      // Vertical keys do nothing in a horizontal control.
      await page.keyboard.press('ArrowDown')
      await expect(grid).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(grid).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(grid).toHaveAttribute('aria-pressed', 'true')
      await expect(list).toHaveAttribute('aria-pressed', 'false')
      await expect(grid).toBeFocused()

      await page.keyboard.press('End')
      await expect(board).toBeFocused()
      // Arrows wrap at both ends.
      await page.keyboard.press('ArrowRight')
      await expect(list).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(board).toBeFocused()

      await page.keyboard.press('Space')
      await expect(board).toHaveAttribute('aria-pressed', 'true')
      await expect(grid).toHaveAttribute('aria-pressed', 'false')

      // Without `deselectable`, Space on the selected segment keeps it.
      await page.keyboard.press('Space')
      await expect(board).toHaveAttribute('aria-pressed', 'true')

      await page.keyboard.press('Home')
      await expect(list).toBeFocused()
      await expect(list).toHaveAttribute('aria-pressed', 'false')
      await expectNoAxeViolations(page)
    },
  )

  playgroundTest(
    'Tab enters at the selected segment and leaves the control in one press @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(
        page,
        playgroundUrl,
        'segmented-control/basic',
      )
      const { before, after } = await addFocusSentinels(page)
      const list = page.getByRole('button', { name: 'List' })
      const grid = page.getByRole('button', { name: 'Grid' })
      const board = page.getByRole('button', { name: 'Board' })

      await grid.click()
      await expect(grid).toHaveAttribute('aria-pressed', 'true')

      await before.focus()
      await page.keyboard.press('Tab')
      await expect(grid).toBeFocused()

      // Leaving after arrowing away resets the stop to the selected segment.
      await page.keyboard.press('ArrowRight')
      await expect(board).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(grid).toBeFocused()
      await expect(list).not.toBeFocused()
    },
  )

  playgroundTest(
    'vertical control moves focus with ArrowDown and ArrowUp without selecting @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(
        page,
        playgroundUrl,
        'segmented-control/vertical',
      )
      const group = page.getByRole('group', { name: 'Side panel' })
      const layers = group.getByRole('button', { name: 'Layers' })
      const assets = group.getByRole('button', { name: 'Assets' })
      const comments = group.getByRole('button', { name: 'Comments' })
      const pressedState = async (): Promise<(string | null)[]> =>
        Promise.all(
          [layers, assets, comments].map((item) =>
            item.getAttribute('aria-pressed'),
          ),
        )

      await expect(group).toHaveAttribute('data-orientation', 'vertical')
      await expect(group).not.toHaveAttribute('aria-orientation')
      await expect(layers).toHaveAttribute('aria-pressed', 'true')
      const initial = await pressedState()
      await layers.focus()

      await page.keyboard.press('ArrowDown')
      await expect(assets).toBeFocused()
      // Horizontal arrows are ignored by a vertical root.
      await page.keyboard.press('ArrowRight')
      await expect(assets).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(assets).toBeFocused()

      await page.keyboard.press('ArrowDown')
      await expect(comments).toBeFocused()
      // ArrowDown wraps from the last item to the first, ArrowUp back again.
      await page.keyboard.press('ArrowDown')
      await expect(layers).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(comments).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(assets).toBeFocused()

      // Moving focus never changes the selection.
      expect(await pressedState()).toEqual(initial)
      await expect(layers).toHaveAttribute('aria-pressed', 'true')
      await expectNoAxeViolations(page)
    },
  )
})
