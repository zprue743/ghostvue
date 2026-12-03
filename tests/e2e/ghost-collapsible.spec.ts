import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

test.describe('GhostCollapsible @component:GhostCollapsible', () => {
  test('basic example toggles disclosure state with accessible relationships', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(`${playground.url}/examples.html?id=collapsible/basic`)

      const trigger = page.getByRole('button', {
        name: 'Show fulfillment trace',
      })
      const panel = page.locator('[data-part="content"]')

      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(panel).toHaveAttribute('hidden', '')

      await trigger.click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(panel).not.toHaveAttribute('hidden', '')

      const results = await new AxeBuilder({ page })
        .include('[data-part="trigger"]')
        .include('[data-part="content"]')
        .analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('themed example defers hidden until close animation finishes', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.goto(`${playground.url}/examples.html?id=collapsible/themed`)

      const trigger = page.getByRole('button', {
        name: 'Reveal inventory adjustments',
      })
      const panel = page.locator('.ghost-collapsible-content')

      await trigger.click()
      await expect(panel).not.toHaveAttribute('hidden', '')
      await expect(panel).toHaveAttribute('data-state', 'open')

      await trigger.click()
      await expect(panel).toHaveAttribute('data-state', 'closed')
      await expect(panel).not.toHaveAttribute('hidden', '')
      await expect
        .poll(async () => panel.getAttribute('hidden'), { timeout: 2_000 })
        .toBe('')
      // GHO-222: the themed shell's `display: grid` must not override `hidden`.
      await expect(panel).toBeHidden()
      expect(await panel.boundingBox()).toBeNull()
    } finally {
      await playground.close()
    }
  })

  test('themed example renders trigger and content with theme classes', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(`${playground.url}/examples.html?id=collapsible/themed`)

      await expect(
        page.getByRole('button', { name: 'Reveal inventory adjustments' }),
      ).toHaveClass(/ghost-collapsible-trigger/)
      await expect(page.locator('.ghost-collapsible-content')).toBeAttached()
    } finally {
      await playground.close()
    }
  })

  test('themed example renders a closed panel at zero height on load', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`${playground.url}/examples.html?id=collapsible/themed`)

      const trigger = page.getByRole('button', {
        name: 'Reveal inventory adjustments',
      })
      const panel = page.locator('.ghost-collapsible-content')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(panel).toHaveAttribute('hidden', '')
      await expect(panel).toHaveCSS('display', 'none')
      expect(await panel.boundingBox()).toBeNull()

      // Reduced motion opens and closes without waiting on a transition.
      await trigger.click()
      await expect(panel).toBeVisible()
      await trigger.click()
      await expect(panel).toHaveAttribute('hidden', '')
      await expect(panel).toBeHidden()
    } finally {
      await playground.close()
    }
  })

  test('plain variant drops the panel frame inside a card and keeps motion and focus', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.goto(
        `${playground.url}/examples.html?id=collapsible/build-output`,
      )

      const trigger = page.getByRole('button', { name: 'Hide build steps' })
      const panel = page.locator('.ghost-collapsible-content')
      const inner = panel.locator('> [data-part="content-inner"]')

      await expect(panel).toHaveAttribute('data-variant', 'plain')
      await expect(panel).toBeVisible()
      await expect(panel).toHaveCSS('border-top-width', '0px')
      await expect(panel).toHaveCSS('border-bottom-width', '0px')
      await expect(panel).toHaveCSS('border-left-width', '0px')
      await expect(panel).toHaveCSS('border-bottom-left-radius', '0px')
      await expect(panel).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(panel).toHaveCSS('padding', '0px')
      await expect(inner).toHaveCSS('padding', '0px')
      // The plain panel has no inset padding, so its clip box reaches past
      // the edge by the focus ring's width and offset.
      await expect(inner).toHaveCSS('overflow', 'clip')
      await expect(inner).not.toHaveCSS('overflow-clip-margin', '0px')

      // The panel content lines up with the card header instead of sitting
      // inside a second inset.
      const card = page.locator('.ghost-card')
      const [panelBox, cardBox] = await Promise.all([
        inner.boundingBox(),
        card.locator('> [data-part="header"]').boundingBox(),
      ])
      expect(panelBox?.x).toBeCloseTo(cardBox?.x ?? Number.NaN, 0)

      // Focus reaches the link at the panel edge and draws its ring.
      const link = panel.getByRole('link', { name: 'Open the full log' })
      await trigger.focus()
      await page.keyboard.press('Tab')
      await expect(link).toBeFocused()

      const results = await new AxeBuilder({ page })
        .include('.ghost-card')
        .analyze()
      expect(results.violations).toEqual([])

      // Motion is unchanged: the row transition still runs and `hidden`
      // waits for it to finish.
      await expect(panel).toHaveCSS('transition-property', /grid-template-rows/)
      await trigger.click()
      await expect(panel).toHaveAttribute('data-state', 'closed')
      await expect(panel).not.toHaveAttribute('hidden', '')
      await expect
        .poll(async () => panel.getAttribute('hidden'), { timeout: 2_000 })
        .toBe('')
      await expect(panel).toBeHidden()

      await page.getByRole('button', { name: 'Show build steps' }).click()
      await expect(panel).toBeVisible()
      await expect(panel).toHaveAttribute('data-variant', 'plain')
    } finally {
      await playground.close()
    }
  })

  test('framed default keeps the panel border and padding', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(
        `${playground.url}/examples.html?id=collapsible/shipment-history`,
      )

      await page.getByRole('button', { name: /Show scan history/ }).click()
      const panel = page.locator('.ghost-collapsible-content')
      await expect(panel).toBeVisible()
      await expect(panel).not.toHaveAttribute('data-variant')
      await expect(panel).not.toHaveCSS('border-bottom-width', '0px')
      await expect(
        panel.locator('> [data-part="content-inner"]'),
      ).not.toHaveCSS('padding-left', '0px')
    } finally {
      await playground.close()
    }
  })
})
