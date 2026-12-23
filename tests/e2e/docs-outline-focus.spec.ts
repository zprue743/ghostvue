import { expect, test, type Locator, type Page } from '@playwright/test'

import { measureFocusChange } from './focus-appearance'
import { startStaticServer } from './static-server'

const RING_WIDTH = 2
/** Clear space required between the ring's inner edge and the link text. */
const MIN_TEXT_GAP = 4

interface FocusedLink {
  text: string
  box: { left: number; right: number; top: number; bottom: number }
  textBox: { left: number; right: number; top: number; bottom: number }
  outlineWidth: number
  outlineOffset: number
  truncated: boolean
}

/** Geometry of the outline link that currently has keyboard focus. */
async function focusedLink(page: Page): Promise<FocusedLink> {
  return page.evaluate(() => {
    const link = document.activeElement
    if (!link?.matches('.outline-link:focus-visible')) {
      throw new Error(`focus is on ${link?.outerHTML.slice(0, 120) ?? 'null'}`)
    }
    const edges = ({ left, right, top, bottom }: DOMRect) => ({
      left,
      right,
      top,
      bottom,
    })
    const range = document.createRange()
    range.selectNodeContents(link)
    const style = getComputedStyle(link)
    return {
      text: link.textContent,
      box: edges(link.getBoundingClientRect()),
      textBox: edges(range.getBoundingClientRect()),
      outlineWidth: Number.parseFloat(style.outlineWidth),
      outlineOffset: Number.parseFloat(style.outlineOffset),
      truncated: link.scrollWidth > link.clientWidth,
    }
  })
}

/** The whole ring sits inside `bounds`, clear of the text it surrounds. */
function expectRingClear(link: FocusedLink, bounds: FocusedLink['box']): void {
  const { box, textBox, outlineOffset, outlineWidth, text } = link
  expect(outlineWidth, text).toBe(RING_WIDTH)
  const outer = outlineOffset + outlineWidth
  expect(box.left - outer, text).toBeGreaterThanOrEqual(bounds.left)
  expect(box.right + outer, text).toBeLessThanOrEqual(bounds.right)
  expect(box.top - outer, text).toBeGreaterThanOrEqual(bounds.top)
  expect(box.bottom + outer, text).toBeLessThanOrEqual(bounds.bottom)
  const gap = MIN_TEXT_GAP - outlineOffset
  expect(textBox.left - box.left, text).toBeGreaterThanOrEqual(gap)
  expect(box.right - textBox.right, text).toBeGreaterThanOrEqual(gap)
  expect(link.truncated, text).toBe(false)
}

/** Put keyboard focus on the first outline link, arriving with Tab. */
async function tabIntoOutline(page: Page, links: Locator): Promise<void> {
  await links.first().focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(links.first()).toBeFocused()
}

/** Visible part of the aside: under the nav bar, above the bottom fade. */
async function visibleAside(page: Page): Promise<FocusedLink['box']> {
  return page.evaluate(() => {
    const rect = (selector: string): DOMRect => {
      const element = document.querySelector(selector)
      if (!element) throw new Error(`${selector} is missing`)
      return element.getBoundingClientRect()
    }
    const aside = rect('.aside-container')
    return {
      left: aside.left,
      right: aside.right,
      top: rect('.VPNav').bottom,
      bottom: rect('.aside-curtain').top,
    }
  })
}

test.describe('docs "On this page" outline focus', () => {
  test('every link shows a whole ring while tabbing both ways', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      // Short enough that this page's outline has to scroll inside the aside.
      await page.setViewportSize({ width: 1440, height: 600 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`${docs.url}/themes/tokens.html`)
      const outline = page.locator('.VPDocAsideOutline')
      const links = outline.locator('a.outline-link')
      await expect(
        outline.locator('.VPDocOutlineItem.nested a.outline-link').first(),
      ).toBeVisible()
      const count = await links.count()

      await tabIntoOutline(page, links)
      const bounds = await visibleAside(page)
      expectRingClear(await focusedLink(page), bounds)
      for (let index = 1; index < count; index += 1) {
        await page.keyboard.press('Tab')
        await expect(links.nth(index)).toBeFocused()
        expectRingClear(await focusedLink(page), bounds)
      }
      for (let index = count - 2; index >= 0; index -= 1) {
        await page.keyboard.press('Shift+Tab')
        await expect(links.nth(index)).toBeFocused()
        expectRingClear(await focusedLink(page), bounds)
      }
    } finally {
      await docs.close()
    }
  })

  test('long titles wrap inside the column', async ({ page }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(`${docs.url}/components/button.html`)
      const links = page.locator('.VPDocAsideOutline a.outline-link')
      const long = links.filter({
        hasText: 'Accessibility and environment behavior',
      })
      await expect(long).toBeVisible()
      const heights = await links.evaluateAll((elements) =>
        elements.map((element) => element.getBoundingClientRect().height),
      )
      // One-line rows keep VitePress's 32px rhythm; a wrapped row adds a line.
      expect(new Set(heights)).toEqual(new Set([32, 52]))
      expect((await long.boundingBox())?.height).toBe(52)
    } finally {
      await docs.close()
    }
  })

  test('the narrow-screen dropdown shows the same ring', async ({ page }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`${docs.url}/components/button.html`)
      const dropdown = page.locator('.VPLocalNavOutlineDropdown')
      const links = dropdown.locator('a.outline-link')
      await expect(async () => {
        await dropdown.getByRole('button').click()
        await expect(links.first()).toBeVisible({ timeout: 500 })
      }).toPass()
      const items = dropdown.locator('.items')
      await items.evaluate(async (element) => {
        await Promise.all(
          element.getAnimations().map((animation) => animation.finished),
        )
      })
      const bounds = await items.evaluate((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect()
        return { left, right, top, bottom }
      })

      await tabIntoOutline(page, links)
      expectRingClear(await focusedLink(page), bounds)
      const count = await links.count()
      for (let index = 1; index < count; index += 1) {
        await page.keyboard.press('Tab')
        expectRingClear(await focusedLink(page), bounds)
      }
    } finally {
      await docs.close()
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`the ring uses each flagship theme's focus color in ${mode} mode`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
        await page.goto(`${docs.url}/themes/tokens.html`)
        const outline = page.locator('.VPDocAsideOutline')
        for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
          await page.getByTestId(`docs-theme-${theme}`).first().click()
          await expect(page.locator('html')).toHaveAttribute(
            'data-ghost-theme',
            theme,
          )
          await expect(page.locator('html')).toHaveAttribute(
            'data-ghost-mode',
            mode,
          )
          const links = outline.locator('a.outline-link')
          await tabIntoOutline(page, links)
          // First link is top level, the next one is nested under it.
          for (const index of [0, 1]) {
            const link = links.nth(index)
            if (index > 0) await page.keyboard.press('Tab')
            await expect(link).toBeFocused()
            const colors = await link.evaluate((element) => {
              const probe = document.createElement('span')
              probe.style.color = 'var(--ghost-focus-ring-color)'
              element.append(probe)
              const token = getComputedStyle(probe).color
              probe.remove()
              return { ring: getComputedStyle(element).outlineColor, token }
            })
            expect(colors.ring, theme).toBe(colors.token)

            const change = await measureFocusChange(page, link, {
              inflate: 0,
              baselines: [
                {
                  away: () => link.blur(),
                  back: () => link.focus(),
                },
              ],
            })
            expect(change.shifted, theme).toBe(false)
            for (const [side, covered] of Object.entries(change.sides)) {
              expect(covered, `${theme} ${side}`).toBeGreaterThan(0.9)
            }
          }
        }
      } finally {
        await docs.close()
      }
    })
  }

  test('the ring uses the system highlight in forced colors', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.emulateMedia({ forcedColors: 'active' })
      await page.goto(`${docs.url}/components/button.html`)
      const links = page.locator('.VPDocAsideOutline a.outline-link')
      await tabIntoOutline(page, links)
      const colors = await links.first().evaluate((element) => {
        const probe = document.createElement('span')
        probe.style.color = 'Highlight'
        element.append(probe)
        const highlight = getComputedStyle(probe).color
        probe.remove()
        return { ring: getComputedStyle(element).outlineColor, highlight }
      })
      expect(colors.ring).toBe(colors.highlight)
    } finally {
      await docs.close()
    }
  })
})
