import { expect, type Locator, type Page } from '@playwright/test'

import { playgroundTest as test } from '../support/playground'

/*
 * Regression for #505. In the themed "Production edge" example, Copy SHA and
 * Rebuild share a GhostTooltipProvider. Moving the pointer from one trigger to
 * the other opens the next tip without delay while the previous tip is still
 * inside its close delay. The provider must hide the previous tip at once so
 * the two messages are never on screen together, in either direction.
 */

const COPY_TIP = 'Copy deployment commit 8c41f2a'
const REBUILD_TIP = 'Re-run build with cached dependencies'

/**
 * Records the largest number of tooltip surfaces present at the same time,
 * sampled on every DOM mutation, so a brief overlap cannot slip between two
 * Playwright assertions.
 */
async function startOverlapProbe(page: Page): Promise<void> {
  await page.evaluate(() => {
    const target = window as unknown as { __maxTooltips: number }
    target.__maxTooltips = 0
    const sample = () => {
      const count = document.querySelectorAll('[role="tooltip"]').length
      target.__maxTooltips = Math.max(target.__maxTooltips, count)
    }
    new MutationObserver(sample).observe(document.body, {
      childList: true,
      subtree: true,
    })
    sample()
  })
}

async function readMaxTooltips(page: Page): Promise<number> {
  return page.evaluate(
    () => (window as unknown as { __maxTooltips: number }).__maxTooltips,
  )
}

async function hoverUntilTip(trigger: Locator, tip: Locator): Promise<void> {
  // Static pages hydrate after load: re-hover until the first tip opens.
  await expect(async () => {
    await trigger.page().mouse.move(0, 0)
    await trigger.hover()
    await expect(tip).toBeVisible({ timeout: 1000 })
  }).toPass()
}

test.describe('GhostTooltipProvider handoff', () => {
  for (const direction of ['Copy SHA to Rebuild', 'Rebuild to Copy SHA']) {
    test(`shows only one tooltip when moving from ${direction}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.goto(
        `${playgroundUrl}/examples.html?id=${encodeURIComponent('tooltip/themed')}`,
      )
      const root = page.getByTestId('ghost-example-preview')
      const copy = root.getByRole('button', { name: 'Copy SHA' })
      const rebuild = root.getByRole('button', { name: 'Rebuild' })
      const tip = (text: string): Locator =>
        page.getByRole('tooltip').filter({ hasText: text })

      const [from, to, fromTip, toTip] =
        direction === 'Copy SHA to Rebuild'
          ? [copy, rebuild, tip(COPY_TIP), tip(REBUILD_TIP)]
          : [rebuild, copy, tip(REBUILD_TIP), tip(COPY_TIP)]

      await hoverUntilTip(from, fromTip)
      await expect(page.getByRole('tooltip')).toHaveCount(1)

      await startOverlapProbe(page)
      // Move directly to the adjacent trigger without clicking.
      await to.hover()

      await expect(toTip).toBeVisible()
      await expect(fromTip).toHaveCount(0)
      await expect(page.getByRole('tooltip')).toHaveCount(1)
      await expect(from).toHaveAttribute('data-state', 'closed')
      await expect(to).toHaveAttribute('data-state', 'open')
      expect(await readMaxTooltips(page)).toBe(1)
    })
  }
})
