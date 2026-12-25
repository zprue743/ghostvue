import type { Locator } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The themed toolbar recipe lays out plain `role="group"` children. Layout
 * runs in every engine because it depends on nesting, `:has()` and flex wrap.
 */

async function box(locator: Locator) {
  const value = await locator.boundingBox()
  if (!value) throw new Error('Expected a rendered box')
  return value
}

test.describe('GhostToolbar groups @cross-browser', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=toolbar/deployment-actions`,
    )
    await expect(page.getByRole('toolbar')).toBeVisible()
  })

  test('sets groups apart and wraps a whole group on a narrow screen', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 600 })
    const release = page.getByRole('group', { name: 'Release' })
    const inspect = page.getByRole('group', { name: 'Inspect' })
    const promote = page.getByRole('button', { name: 'Promote' })
    const rollBack = page.getByRole('button', { name: 'Roll back' })

    const first = await box(promote)
    const second = await box(rollBack)
    const within = second.x - (first.x + first.width)
    const between =
      (await box(inspect)).x -
      ((await box(release)).x + (await box(release)).width)
    expect(within).toBeGreaterThan(0)
    expect(between).toBeGreaterThan(within)
    expect((await box(inspect)).y).toBeCloseTo((await box(release)).y, 0)

    // Too narrow for both groups, wide enough for either one.
    await page.setViewportSize({ width: 320, height: 600 })
    const upper = await box(release)
    const lower = await box(inspect)
    expect(lower.y).toBeGreaterThanOrEqual(upper.y + upper.height)
    expect(lower.x).toBeCloseTo(upper.x, 0)
    expect((await box(promote)).y).toBeCloseTo((await box(rollBack)).y, 0)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
    await expectNoAxeViolations(page)
  })

  test('keeps one Tab stop across groups, skips the disabled action and mirrors in RTL', async ({
    page,
  }) => {
    const promote = page.getByRole('button', { name: 'Promote' })
    const logs = page.getByRole('button', { name: 'View logs' })
    const preview = page.getByRole('button', { name: 'Open preview' })
    await expect(page.getByRole('button', { name: 'Roll back' })).toBeDisabled()

    await promote.focus()
    await page.keyboard.press('ArrowRight')
    await expect(logs).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('status')).toHaveText('Opened the build log')
    await expect(logs).toBeFocused()

    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    expect((await box(preview)).x).toBeLessThan((await box(logs)).x)
    await page.keyboard.press('ArrowLeft')
    await expect(preview).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(promote).toBeFocused()

    // The next Tab leaves the bar instead of entering the second group.
    await page.keyboard.press('Tab')
    await expect(page.getByRole('toolbar').locator(':focus')).toHaveCount(0)
  })

  test('yields to one consumer class and leaves component-owned groups alone', async ({
    page,
  }) => {
    const toolbar = page.getByRole('toolbar')
    await page.addStyleTag({
      content: '.app-bar { gap: 40px } .app-group { gap: 1px }',
    })
    const gaps = await toolbar.evaluate((root) => {
      const group = root.querySelector('[role="group"]')
      if (!group) throw new Error('Expected a group')
      const owned = document.createElement('div')
      owned.setAttribute('role', 'group')
      owned.setAttribute('data-part', 'root')
      root.append(owned)
      const ownedDisplay = getComputedStyle(owned).display
      owned.remove()
      root.classList.add('app-bar')
      group.classList.add('app-group')
      return {
        root: getComputedStyle(root).columnGap,
        group: getComputedStyle(group).columnGap,
        ownedDisplay,
      }
    })
    expect(gaps).toEqual({ root: '40px', group: '1px', ownedDisplay: 'block' })
  })
})
