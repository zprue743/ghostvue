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
 * No registered example renders `orientation="vertical"`: the vertical root
 * also renders `aria-orientation`, which ARIA does not allow on
 * `role="group"`, so such an example would fail the example axe scan. Vertical
 * ArrowUp / ArrowDown movement is covered by the unit tests; here the keys are
 * pressed on a horizontal root, where they must not move focus.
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
})
