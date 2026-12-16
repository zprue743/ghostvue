import { expect } from '@playwright/test'

import {
  addFocusSentinels,
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for the `GhostTabs` root and `GhostTabsList` /
 * `GhostTabsTrigger` part manifests. RTL arrow mirroring is pressed in
 * `rtl-roving.spec.ts`; this file covers LTR horizontal and vertical roving,
 * manual activation, and the single Tab stop with real focus and
 * `aria-selected`, never `tabindex` alone.
 */
playgroundTest.describe('GhostTabs keyboard', () => {
  playgroundTest(
    'automatic tabs: arrows wrap, Home and End jump, and focus selects @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'tabs/basic')
      const profile = page.getByRole('tab', { name: 'Profile' })
      const billing = page.getByRole('tab', { name: 'Billing' })
      const security = page.getByRole('tab', { name: 'Security' })

      await expect(profile).toHaveAttribute('aria-selected', 'true')
      await profile.focus()

      await page.keyboard.press('ArrowRight')
      await expect(billing).toBeFocused()
      await expect(billing).toHaveAttribute('aria-selected', 'true')
      await expect(
        page.getByRole('tabpanel', { name: 'Billing' }),
      ).toBeVisible()

      // Vertical keys do nothing in a horizontal list.
      await page.keyboard.press('ArrowDown')
      await expect(billing).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(billing).toBeFocused()

      await page.keyboard.press('End')
      await expect(security).toBeFocused()
      await expect(security).toHaveAttribute('aria-selected', 'true')

      // Arrows wrap at both ends.
      await page.keyboard.press('ArrowRight')
      await expect(profile).toBeFocused()
      await expect(profile).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('ArrowLeft')
      await expect(security).toBeFocused()
      await expect(security).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('Home')
      await expect(profile).toBeFocused()
      await expect(profile).toHaveAttribute('aria-selected', 'true')
      await expect(billing).toHaveAttribute('aria-selected', 'false')
      await expectNoAxeViolations(page)
    },
  )

  playgroundTest(
    'vertical tabs move with ArrowDown and ArrowUp and ignore horizontal arrows @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'tabs/vertical')
      const list = page.getByRole('tablist', { name: 'Record' })
      const overview = page.getByRole('tab', { name: 'Overview' })
      const details = page.getByRole('tab', { name: 'Details' })
      const history = page.getByRole('tab', { name: 'History' })

      await expect(list).toHaveAttribute('aria-orientation', 'vertical')
      await overview.focus()

      await page.keyboard.press('ArrowDown')
      await expect(details).toBeFocused()
      await expect(details).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('ArrowRight')
      await expect(details).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(details).toBeFocused()

      await page.keyboard.press('ArrowDown')
      await expect(history).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(overview).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(history).toBeFocused()
      await expect(history).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('Home')
      await expect(overview).toBeFocused()
      await page.keyboard.press('End')
      await expect(history).toBeFocused()
      await expect(
        page.getByRole('tabpanel', { name: 'History' }),
      ).toBeVisible()
    },
  )

  playgroundTest(
    'manual tabs: arrows only move focus, Enter and Space select, and Tab enters at the selected tab @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'tabs/manual')
      const { before, after } = await addFocusSentinels(page)
      const inbox = page.getByRole('tab', { name: 'Inbox' })
      const drafts = page.getByRole('tab', { name: 'Drafts' })
      const sent = page.getByRole('tab', { name: 'Sent' })
      const draftsPanel = page.getByRole('tabpanel', { name: 'Drafts' })

      // Tab enters the list at the selected tab, not the first one.
      await before.focus()
      await page.keyboard.press('Tab')
      await expect(drafts).toBeFocused()
      await expect(drafts).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('ArrowRight')
      await expect(sent).toBeFocused()
      await expect(sent).toHaveAttribute('aria-selected', 'false')
      await expect(draftsPanel).toBeVisible()

      // The list is one Tab stop: Tab leaves it for the visible panel, and
      // Shift+Tab returns to the selected tab rather than the last focused.
      await page.keyboard.press('Tab')
      await expect(draftsPanel).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(drafts).toBeFocused()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()

      await drafts.focus()
      await page.keyboard.press('ArrowRight')
      await expect(sent).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(sent).toHaveAttribute('aria-selected', 'true')
      await expect(drafts).toHaveAttribute('aria-selected', 'false')
      await expect(page.getByRole('tabpanel', { name: 'Sent' })).toBeVisible()
      await expect(sent).toBeFocused()

      await page.keyboard.press('Home')
      await expect(inbox).toBeFocused()
      await expect(inbox).toHaveAttribute('aria-selected', 'false')
      await page.keyboard.press('Space')
      await expect(inbox).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('tabpanel', { name: 'Inbox' })).toBeVisible()
      await expect(inbox).toBeFocused()

      await page.keyboard.press('End')
      await expect(sent).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(drafts).toBeFocused()
      await expect(inbox).toHaveAttribute('aria-selected', 'true')
      await expectNoAxeViolations(page)
    },
  )
})
