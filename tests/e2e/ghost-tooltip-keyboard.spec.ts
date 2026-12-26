import { expect } from '@playwright/test'

import {
  gotoPlaygroundSection,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostTooltip` root manifest. A tooltip handles
 * only `Escape`; it opens from keyboard focus, never takes focus itself, and
 * joins the shared layer stack so one `Escape` closes only the topmost layer.
 */
playgroundTest.describe('GhostTooltip keyboard', () => {
  playgroundTest(
    'opens on keyboard focus and Escape hides it without moving focus @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'tooltip/basic')
      const trigger = page.getByRole('button', { name: 'Archive row' })
      const tooltip = page.getByRole('tooltip')

      await trigger.focus()
      await expect(tooltip).toBeVisible()
      await expect(tooltip).toHaveText(
        'Move this dataset to long-term archive storage.',
      )
      await expect(trigger).toHaveAttribute(
        'aria-describedby',
        (await tooltip.getAttribute('id')) ?? '',
      )

      await page.keyboard.press('Escape')
      await expect(tooltip).toHaveCount(0)
      await expect(trigger).not.toHaveAttribute('aria-describedby', /.+/)
      await expect(trigger).toBeFocused()
    },
  )

  playgroundTest(
    'Escape closes a tooltip above a popover before the popover @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'TooltipLayers')
      const popoverTrigger = page.getByTestId('tooltip-layers-popover-trigger')
      const popover = page.getByTestId('tooltip-layers-popover-content')
      const tipTrigger = page.getByTestId('tooltip-layers-popover-tip-trigger')
      const tip = page.getByTestId('tooltip-layers-popover-tip-content')

      await popoverTrigger.scrollIntoViewIfNeeded()
      await popoverTrigger.focus()
      await page.keyboard.press('Enter')
      await expect(popover).toBeVisible()

      // Opening moves focus to the popover's first tabbable, the tooltip
      // trigger, so its zero-delay tooltip opens on that focus.
      await expect(tipTrigger).toBeFocused()
      await expect(tip).toBeVisible()

      await page.keyboard.press('Escape')
      await expect(tip).toHaveCount(0)
      await expect(popover).toBeVisible()
      await expect(tipTrigger).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(popover).toHaveCount(0)
      await expect(popoverTrigger).toBeFocused()
    },
  )
})
