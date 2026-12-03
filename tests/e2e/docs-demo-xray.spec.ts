import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/*
 * X-ray (`DemoXrayLayer.vue`): the docs toggle that fades a demo and outlines
 * its `[data-part]` structure. The overlay must match the parts it describes,
 * stay out of the accessibility tree and layout, keep the demo usable from
 * the keyboard, and drop its fade transition under reduced motion.
 */

const TABS_DEMO = 'tabs/workspace'

async function openDemo(page: Page, docsUrl: string): Promise<Locator> {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`${docsUrl}/components/tabs.html`)
  const frame = page.locator(`[data-example-id="${TABS_DEMO}"]`)
  await frame.scrollIntoViewIfNeeded()
  // Hydrated once the demo's tabs respond; X-ray is client-only.
  await expect(frame.getByRole('tab').first()).toBeVisible()
  return frame
}

/** Visible parts in document order, as the overlay should draw them. */
async function visibleParts(stage: Locator) {
  return stage.evaluate((element) =>
    [...element.querySelectorAll('[data-part]')]
      .map((part) => part.getBoundingClientRect())
      .filter((rect) => rect.width > 1 || rect.height > 1)
      .map(({ x, y, width, height }) => ({ x, y, width, height })),
  )
}

/**
 * Parts the reader can see: as `visibleParts`, minus any part that a clipping
 * ancestor inside the stage scrolls fully out of view, such as invoice rows
 * below the fold of the billing app's fixed-height frame.
 */
async function partsInView(stage: Locator) {
  return stage.evaluate(
    (element) =>
      [...element.querySelectorAll('[data-part]')].filter((part) => {
        const rect = part.getBoundingClientRect()
        if (rect.width <= 1 && rect.height <= 1) return false
        for (
          let ancestor = part.parentElement;
          ancestor && ancestor !== element;
          ancestor = ancestor.parentElement
        ) {
          const style = getComputedStyle(ancestor)
          if (style.overflowX === 'visible' && style.overflowY === 'visible')
            continue
          const box = ancestor.getBoundingClientRect()
          if (
            rect.bottom <= box.top ||
            rect.top >= box.bottom ||
            rect.right <= box.left ||
            rect.left >= box.right
          )
            return false
        }
        return true
      }).length,
  )
}

async function outlinedParts(frame: Locator) {
  return frame
    .getByTestId('ghost-xray')
    .locator('.ghost-xray__part')
    .evaluateAll((boxes) =>
      boxes.map((box) => {
        const rect = box.getBoundingClientRect()
        const style = getComputedStyle(box)
        return {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          outline: `${style.outlineStyle} ${style.outlineWidth}`,
        }
      }),
    )
}

test.describe('docs X-ray toggle', () => {
  test('outlines every visible part, hides the overlay from assistive tech, and keeps the demo keyboard-operable', async ({
    page,
    docsUrl,
  }) => {
    const frame = await openDemo(page, docsUrl)
    const toggle = frame.getByRole('button', {
      name: 'Workspace sections X-ray',
    })
    const stage = frame.locator('.ghost-example__stage')
    const stageBefore = await stage.boundingBox()

    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(frame.getByTestId('ghost-xray')).toHaveCount(0)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')

    const overlay = frame.getByTestId('ghost-xray')
    await expect(overlay).toHaveAttribute('aria-hidden', 'true')
    await expect
      .poll(() => stage.evaluate((el) => getComputedStyle(el).opacity))
      .toBe('0.15')
    // The overlay sits beside the demo; nothing inside the canvas moved.
    expect(await stage.boundingBox()).toEqual(stageBefore)

    // One dashed 1px outline per visible part, on the part's own box.
    const parts = await visibleParts(stage)
    expect(parts.length).toBeGreaterThan(3)
    await expect
      .poll(async () => (await outlinedParts(frame)).length)
      .toBe(parts.length)
    const boxes = await outlinedParts(frame)
    boxes.forEach((box, index) => {
      const part = parts[index]
      expect(part).toBeDefined()
      if (!part) return
      expect(box.outline).toBe('dashed 1px')
      expect(Math.abs(box.x - part.x)).toBeLessThan(1)
      expect(Math.abs(box.y - part.y)).toBeLessThan(1)
      expect(Math.abs(box.width - part.width)).toBeLessThan(1)
      expect(Math.abs(box.height - part.height)).toBeLessThan(1)
    })
    // Labels name each part, but none of them reach the accessibility tree.
    await expect(
      overlay.locator('.ghost-xray__label', { hasText: 'tabs · trigger' }),
    ).not.toHaveCount(0)
    expect(await frame.ariaSnapshot()).not.toContain('·')

    // The faded demo still takes keyboard input, and focus stays visible.
    const tabs = frame.getByRole('tab')
    await tabs.first().focus()
    await page.keyboard.press('ArrowRight')
    await expect(tabs.nth(1)).toBeFocused()
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
    const focused = overlay.locator('.ghost-xray__part[data-focused]')
    await expect(focused).toHaveCount(1)
    const focusedBox = await focused.boundingBox()
    const tabBox = await tabs.nth(1).boundingBox()
    expect(focusedBox && tabBox).toBeTruthy()
    if (focusedBox && tabBox) {
      expect(Math.abs(focusedBox.x - tabBox.x)).toBeLessThan(1)
      expect(Math.abs(focusedBox.width - tabBox.width)).toBeLessThan(1)
    }

    await expectNoAxeViolations(page, {
      include: `[data-example-id="${TABS_DEMO}"]`,
    })

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(overlay).toHaveCount(0)
  })

  test('fades without a transition under reduced motion', async ({
    page,
    docsUrl,
  }) => {
    const frame = await openDemo(page, docsUrl)
    const stage = frame.locator('.ghost-example__stage')
    const duration = () =>
      stage.evaluate((el) => getComputedStyle(el).transitionDuration)

    expect(await duration()).not.toBe('0s')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await duration()).toBe('0s')
    await frame
      .getByRole('button', { name: 'Workspace sections X-ray' })
      .click()
    // No transition: the very next frame is already at the faded opacity.
    expect(
      await stage.evaluate(
        (el) =>
          new Promise<string>((resolve) =>
            requestAnimationFrame(() => {
              resolve(getComputedStyle(el).opacity)
            }),
          ),
      ),
    ).toBe('0.15')
  })

  test('outlines the example page app from its toolbar', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${docsUrl}/examples/billing`)
    const table = page.getByRole('table', { name: 'Invoices', exact: true })
    await expect(table).toBeVisible()
    const toolbar = page.getByRole('group', { name: 'Example preview' })
    const toggle = toolbar.getByRole('button', { name: 'X-ray' })

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    const app = page.locator('.ghost-example-page__app')
    await expect
      .poll(() => app.evaluate((el) => getComputedStyle(el).opacity))
      .toBe('0.15')
    const overlay = page.getByTestId('ghost-xray')
    await expect(overlay).toHaveAttribute('aria-hidden', 'true')
    // Rows below the fold scroll inside the app frame and are not outlined.
    await expect(overlay.locator('.ghost-xray__part')).toHaveCount(
      await partsInView(app),
    )

    // Sorting re-renders rows; the overlay follows without another toggle.
    await table
      .getByRole('button', { name: /Invoice/ })
      .first()
      .click()
    await expect
      .poll(async () => {
        const drawn = await overlay.locator('.ghost-xray__part').count()
        return drawn === (await partsInView(app))
      })
      .toBe(true)
  })
})
