import { expect, test, type Locator, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The ScrollArea guide teaches both orientations with themed examples (#461):
 * the vertical activity feed leads, the horizontal environment strip follows,
 * and the headless and composable samples sit under the Advanced section.
 * These checks walk the keyboard path a user without a pointer takes in each
 * region, at phone and desktop widths, in the built guide and the standalone
 * playground host.
 */

const FEED_ID = 'scroll-area/activity-feed'
const STRIP_ID = 'scroll-area/horizontal'

async function openGuide(page: Page, url: string, mode: 'light' | 'dark') {
  await page.addInitScript((appearance) => {
    localStorage.setItem('vitepress-theme-appearance', appearance)
  }, mode)
  await page.goto(`${url}/components/scroll-area.html`)
  await expect(page.locator('html')).toHaveAttribute('data-ghost-mode', mode)
}

/** True when `inner` lies entirely inside the visible box of `outer`. */
async function isFullyInside(inner: Locator, outer: Locator) {
  const [a, b] = await Promise.all([inner.boundingBox(), outer.boundingBox()])
  if (!a || !b) return false
  return (
    a.x >= b.x - 1 &&
    a.y >= b.y - 1 &&
    a.x + a.width <= b.x + b.width + 1 &&
    a.y + a.height <= b.y + b.height + 1
  )
}

/**
 * Focus a scroll region the way a keyboard user meets it and press `key`
 * until `last` is fully visible. Asserts that the region starts with the last
 * item clipped, so the keys did the scrolling, and that focus stays visible.
 */
async function scrollToLastItem(
  page: Page,
  region: Locator,
  last: Locator,
  key: string,
) {
  // Static pages hydrate after load; the tab stop appears once the client
  // measures overflow.
  await expect(region).toHaveAttribute('tabindex', '0')
  expect(await isFullyInside(last, region)).toBe(false)

  await region.focus()
  await expect(region).toBeFocused()
  const outline = await region.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      focusVisible: element.matches(':focus-visible'),
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
    }
  })
  expect(outline.focusVisible).toBe(true)
  expect(outline.style).not.toBe('none')
  expect(outline.width).toBeGreaterThan(0)

  // Keyboard scrolling animates; a press during the animation restarts it
  // from the current offset, so wait for each scroll to settle first.
  const offset = () =>
    region.evaluate((element) => element.scrollLeft + element.scrollTop)
  for (let press = 0; press < 60; press += 1) {
    if (await isFullyInside(last, region)) break
    const before = await offset()
    await page.keyboard.press(key)
    let previous = before
    await expect
      .poll(
        async () => {
          const current = await offset()
          const settled = current > before && current === previous
          previous = current
          return settled
        },
        { intervals: [50] },
      )
      .toBe(true)
  }
  expect(await isFullyInside(last, region)).toBe(true)
  await expect(region).toBeFocused()
}

async function walkBothRegions(page: Page, root: Locator) {
  const feed = root.getByRole('region', { name: 'Recent workspace events' })
  await expect(feed).toHaveAttribute('data-orientation', 'vertical')
  await scrollToLastItem(
    page,
    feed,
    feed.getByRole('listitem').filter({ hasText: 'Barbara Liskov' }),
    'ArrowDown',
  )

  const strip = root.getByRole('region', { name: 'Deployment environments' })
  await expect(strip).toHaveAttribute('data-orientation', 'horizontal')
  await expect(strip).toHaveAttribute('data-themed', '')
  await expect(strip).toHaveAttribute('data-overflow', 'horizontal')
  await expect(strip.getByRole('listitem')).toHaveCount(6)
  await scrollToLastItem(
    page,
    strip,
    strip.getByRole('listitem').filter({ hasText: 'Preview 482' }),
    'ArrowRight',
  )
  // Horizontal-only overflow never scrolls the strip on the block axis.
  expect(await strip.evaluate((element) => element.scrollTop)).toBe(0)
}

test.describe('docs ScrollArea guide', () => {
  test('leads with themed regions, moves headless samples to Advanced, and keeps anchors', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/scroll-area.html`)

      const ids = await page
        .locator('.vp-doc [data-example-id]')
        .evaluateAll((elements) =>
          elements.map((element) => [
            element.getAttribute('data-example-id'),
            element.getAttribute('data-example-layer'),
          ]),
        )
      expect(ids).toEqual([
        [FEED_ID, 'themed'],
        [STRIP_ID, 'themed'],
        ['scroll-area/themed', 'themed'],
        ['scroll-area/stick-to-bottom', 'themed'],
        ['scroll-area/older-messages', 'themed'],
        ['scroll-area/basic', 'headless'],
        ['scroll-area/composable', 'headless'],
      ])

      // Every headless sample follows the Advanced heading.
      const afterAdvanced = await page.evaluate(() => {
        const advanced = document.getElementById(
          'advanced-headless-composition',
        )
        return ['scroll-area/basic', 'scroll-area/composable'].map((id) => {
          const example = document.querySelector(`[data-example-id="${id}"]`)
          return Boolean(
            advanced &&
            example &&
            advanced.compareDocumentPosition(example) &
              Node.DOCUMENT_POSITION_FOLLOWING,
          )
        })
      })
      expect(afterAdvanced).toEqual([true, true])

      // Deep links from before the reorder still land on a section.
      for (const anchor of [
        'workspace-activity-feed',
        'vertical-region',
        'api',
        'focus-and-naming',
        'horizontal-strip',
        'composable-path',
        'themed-use',
        'styling-hooks',
        'accessibility',
        'when-native-scrolling-is-enough',
        'advanced-headless-composition',
        'stick-to-bottom',
        'load-older',
      ]) {
        await expect(page.locator(`.vp-doc [id="${anchor}"]`)).toHaveCount(1)
      }
    } finally {
      await docs.close()
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    for (const { width, height } of [
      { width: 320, height: 800 },
      { width: 1280, height: 900 },
    ]) {
      test(`keyboard reaches the last item in both orientations in ${mode} mode at ${String(width)}px`, async ({
        page,
      }) => {
        const docs = await startStaticServer('apps/docs/.vitepress/dist')
        try {
          await page.setViewportSize({ width, height })
          await openGuide(page, docs.url, mode)

          const strip = page.locator(`[data-example-id="${STRIP_ID}"]`)
          await strip.scrollIntoViewIfNeeded()
          // Scope to the live previews: the source disclosure repeats text.
          await walkBothRegions(page, page.getByTestId('ghost-example-preview'))

          // Overflow stays inside the regions, never on the page.
          const pageOverflow = await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          )
          expect(pageOverflow).toBeLessThanOrEqual(1)

          const results = await new AxeBuilder({ page })
            .include(
              `[data-example-id="${STRIP_ID}"] [data-testid="ghost-example-preview"]`,
            )
            .analyze()
          expect(results.violations).toEqual([])
        } finally {
          await docs.close()
        }
      })
    }
  }

  test('the standalone playground host scrolls the same strip', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.setViewportSize({ width: 320, height: 800 })
      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(STRIP_ID)}`,
      )
      const preview = page.getByTestId('ghost-example-preview')
      const strip = preview.getByRole('region', {
        name: 'Deployment environments',
      })
      await expect(strip).toHaveAttribute('data-overflow', 'horizontal')
      await scrollToLastItem(
        page,
        strip,
        strip.getByRole('listitem').filter({ hasText: 'Preview 482' }),
        'ArrowRight',
      )
    } finally {
      await playground.close()
    }
  })

  test('the source disclosure teaches the themed horizontal strip', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/scroll-area.html`)
      await openExampleSource(page, STRIP_ID)
      const source = exampleSourceBlock(page, STRIP_ID)
      await expect(source).toBeVisible()
      await expect(source).toContainText(
        "import { GhostBadge, GhostCard, GhostScrollArea } from '@ghostvue/themes'",
      )
      await expect(source).toContainText('orientation="horizontal"')
      await expect(source).toContainText('label="Deployment environments"')
      await expect(source).not.toContainText('@ghostvue/vue')
    } finally {
      await docs.close()
    }
  })
})
