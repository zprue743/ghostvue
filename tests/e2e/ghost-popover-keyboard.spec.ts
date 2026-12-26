import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  gotoPlaygroundSection,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostPopover` root manifest: every documented key
 * is pressed and asserted through real focus and ARIA state.
 */
playgroundTest.describe('GhostPopover keyboard', () => {
  playgroundTest(
    'toggles from Enter and Space, closes from Escape and Close, and restores focus @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'popover/basic')
      const trigger = page.getByRole('button', { name: 'Toggle details' })
      const content = page.getByRole('dialog', { name: 'Toggle details' })
      const close = content.getByRole('button', { name: 'Close' })

      await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')

      // Enter opens the non-modal panel and focuses its first tabbable.
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(content).toBeVisible()
      await expect(content).not.toHaveAttribute('aria-modal', /.*/)
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(trigger).toHaveAttribute(
        'aria-controls',
        (await content.getAttribute('id')) ?? '',
      )
      await expect(close).toBeFocused()
      await expectNoAxeViolations(page)

      await page.keyboard.press('Escape')
      await expect(content).toHaveCount(0)
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toBeFocused()

      // Space opens, and Enter on the trigger again toggles it closed.
      await page.keyboard.press('Space')
      await expect(content).toBeVisible()
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(content).toHaveCount(0)
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')

      // Enter and Space on Close each close and restore focus.
      await page.keyboard.press('Enter')
      await expect(close).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(content).toHaveCount(0)
      await expect(trigger).toBeFocused()

      await page.keyboard.press('Space')
      await expect(close).toBeFocused()
      await page.keyboard.press('Space')
      await expect(content).toHaveCount(0)
      await expect(trigger).toBeFocused()
    },
  )

  playgroundTest(
    'Escape closes nested popovers one layer at a time from the keyboard @cross-browser',
    async ({ page, playgroundUrl }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'Popover')
      const outerTrigger = page.getByTestId('popover-nested-outer-trigger')
      const outerContent = page.getByTestId('popover-nested-outer-content')
      const innerTrigger = page.getByTestId('popover-nested-inner-trigger')
      const innerContent = page.getByTestId('popover-nested-inner-content')

      await outerTrigger.scrollIntoViewIfNeeded()
      await outerTrigger.focus()
      await page.keyboard.press('Enter')
      await expect(outerContent).toBeVisible()

      await innerTrigger.focus()
      await page.keyboard.press('Enter')
      await expect(innerContent).toBeVisible()
      await expect(innerTrigger).toHaveAttribute('aria-expanded', 'true')

      await page.keyboard.press('Escape')
      await expect(innerContent).toHaveCount(0)
      await expect(outerContent).toBeVisible()
      await expect(innerTrigger).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(outerContent).toHaveCount(0)
      await expect(outerTrigger).toBeFocused()
    },
  )
})
