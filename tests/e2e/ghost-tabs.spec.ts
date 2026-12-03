import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

const tag = '@component:GhostTabs'

test.describe('GhostTabs', { tag }, () => {
  test('basic example selects tabs with keyboard and pointer', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=tabs/basic`)

      const list = page.getByRole('tablist')
      await expect(list).toBeVisible()

      const profile = page.getByRole('tab', { name: 'Profile' })
      const billing = page.getByRole('tab', { name: 'Billing' })
      const profilePanel = page.getByRole('tabpanel', { name: 'Profile' })

      await expect(profile).toHaveAttribute('aria-selected', 'true')
      await expect(profilePanel).toBeVisible()

      await billing.click()
      await expect(billing).toHaveAttribute('aria-selected', 'true')
      await expect(
        page.getByRole('tabpanel', { name: 'Billing' }),
      ).toBeVisible()
      await expect(profilePanel).toBeHidden()

      await billing.focus()
      await page.keyboard.press('ArrowRight')
      const security = page.getByRole('tab', { name: 'Security' })
      await expect(security).toBeFocused()
      await expect(security).toHaveAttribute('aria-selected', 'true')

      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('manual example keeps selection when tabbing into the selected tab', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=tabs/manual`)

      const drafts = page.getByRole('tab', { name: 'Drafts' })
      const sent = page.getByRole('tab', { name: 'Sent' })
      await expect(drafts).toHaveAttribute('aria-selected', 'true')
      await expect(drafts).toHaveAttribute('tabindex', '0')
      await expect(sent).toHaveAttribute('tabindex', '-1')

      await drafts.focus()
      await expect(drafts).toHaveAttribute('aria-selected', 'true')
      await expect(sent).toHaveAttribute('aria-selected', 'false')

      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('plain variant drops the panel frame inside a card and keeps the panel focus ring', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(
        `${playground.url}/examples.html?id=tabs/install-commands`,
      )

      const pnpmTab = page.getByRole('tab', { name: 'pnpm' })
      const npmTab = page.getByRole('tab', { name: 'npm', exact: true })
      const panel = page.getByRole('tabpanel', { name: 'pnpm' })

      await expect(panel).toHaveAttribute('data-variant', 'plain')
      await expect(panel).toHaveCSS('border-top-width', '0px')
      await expect(panel).toHaveCSS('border-left-width', '0px')
      await expect(panel).toHaveCSS('border-top-left-radius', '0px')
      await expect(panel).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(panel).toHaveCSS('padding', '0px')
      // The gap between the strip and the panel is not part of the frame.
      await expect(panel).not.toHaveCSS('margin-top', '0px')

      // The plain panel is still the APG panel tab stop with a visible ring.
      await pnpmTab.focus()
      await page.keyboard.press('Tab')
      await expect(panel).toBeFocused()
      await expect(panel).toHaveCSS('outline-style', 'solid')
      await expect(panel).not.toHaveCSS('outline-width', '0px')

      await pnpmTab.focus()
      await page.keyboard.press('ArrowRight')
      await expect(npmTab).toBeFocused()
      await expect(npmTab).toHaveAttribute('aria-selected', 'true')
      const npmPanel = page.getByRole('tabpanel', { name: 'npm', exact: true })
      await expect(npmPanel).toBeVisible()
      await expect(npmPanel).toHaveAttribute('data-variant', 'plain')
      await expect(panel).toBeHidden()

      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('framed default keeps the panel frame', async ({ page }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=tabs/themed`)

      const panel = page.getByRole('tabpanel', { name: 'Overview' })
      await expect(panel).not.toHaveAttribute('data-variant')
      await expect(panel).not.toHaveCSS('border-top-width', '0px')
      await expect(panel).not.toHaveCSS('padding-left', '0px')
      await expect(panel).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    } finally {
      await playground.close()
    }
  })
})
