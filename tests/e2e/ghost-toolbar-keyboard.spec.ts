import { expect } from '@playwright/test'

import {
  addFocusSentinels,
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostToolbar` root manifest. RTL arrow mirroring
 * is pressed in `rtl-roving.spec.ts`. The toolbar only moves focus; Enter and
 * Space belong to each item, so they are not part of this contract.
 */
playgroundTest.describe('GhostToolbar keyboard', () => {
  playgroundTest(
    'horizontal arrows wrap and skip disabled items; Home and End jump to the enabled ends @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toolbar/basic')
      const toolbar = page.getByRole('toolbar', { name: 'Row actions' })
      const edit = toolbar.getByRole('button', { name: 'Edit' })
      const share = toolbar.getByRole('button', { name: 'Share' })
      const archive = toolbar.getByRole('button', { name: 'Archive' })

      await expect(archive).toBeDisabled()
      await edit.focus()

      await page.keyboard.press('ArrowRight')
      await expect(share).toBeFocused()
      // Vertical keys do nothing in a horizontal toolbar.
      await page.keyboard.press('ArrowDown')
      await expect(share).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(share).toBeFocused()

      // The disabled Archive button is skipped, so ArrowRight wraps to Edit.
      await page.keyboard.press('ArrowRight')
      await expect(edit).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(share).toBeFocused()

      await page.keyboard.press('Home')
      await expect(edit).toBeFocused()
      await page.keyboard.press('End')
      await expect(share).toBeFocused()
      await expectNoAxeViolations(page)
    },
  )

  playgroundTest(
    'Tab enters at the last focused item and leaves the toolbar in one press @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toolbar/basic')
      const { before, after } = await addFocusSentinels(page)
      const toolbar = page.getByRole('toolbar', { name: 'Row actions' })
      const edit = toolbar.getByRole('button', { name: 'Edit' })
      const share = toolbar.getByRole('button', { name: 'Share' })

      await before.focus()
      await page.keyboard.press('Tab')
      await expect(edit).toBeFocused()

      await page.keyboard.press('ArrowRight')
      await expect(share).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()

      // Unlike tabs and toggle groups, the toolbar has no selection, so the
      // Tab stop stays on the item that last had focus.
      await page.keyboard.press('Shift+Tab')
      await expect(share).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(before).toBeFocused()
    },
  )

  playgroundTest(
    'vertical toolbar moves with ArrowDown and ArrowUp and ignores horizontal arrows @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'toolbar/vertical')
      const toolbar = page.getByRole('toolbar', { name: 'Annotation tools' })
      const pointer = toolbar.getByRole('button', { name: 'Pointer' })
      const text = toolbar.getByRole('button', { name: 'Text' })
      const shape = toolbar.getByRole('button', { name: 'Shape' })

      await expect(toolbar).toHaveAttribute('aria-orientation', 'vertical')
      await pointer.focus()

      await page.keyboard.press('ArrowDown')
      await expect(text).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(text).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(text).toBeFocused()

      await page.keyboard.press('ArrowDown')
      await expect(shape).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(pointer).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(shape).toBeFocused()

      await page.keyboard.press('Home')
      await expect(pointer).toBeFocused()
      await page.keyboard.press('End')
      await expect(shape).toBeFocused()
    },
  )
})
