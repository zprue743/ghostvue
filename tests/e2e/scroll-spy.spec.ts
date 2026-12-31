import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'
import { waitForExamplePreview } from '../support/examples'
import { playgroundTest } from '../support/playground'

test.describe('GhostScrollSpy', () => {
  test('tracks aria-current while scrolling and supports keyboard activation', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const playgroundSection = page.getByTestId('scroll-spy-playground')
      await expect(playgroundSection).toBeVisible()

      const nav = page.getByTestId('scroll-spy-playground-nav')
      await expect(nav).toHaveAttribute('data-part', 'root')
      await expect(nav).toHaveClass(/ghost-scroll-spy/)

      const intro = page.getByTestId('scroll-spy-link-intro')
      const details = page.getByTestId('scroll-spy-link-details')

      await expect(intro).toHaveAttribute('href', '#scroll-spy-play-intro')
      await expect(intro).toHaveAttribute('aria-current', 'location')

      await page.locator('#scroll-spy-play-details').scrollIntoViewIfNeeded()
      await expect
        .poll(async () => details.getAttribute('aria-current'))
        .toBe('location')

      await intro.focus()
      await expect(intro).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(details).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(intro).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.locator('#scroll-spy-play-intro')).toBeFocused()
      await expect(intro).toHaveAttribute('aria-current', 'location')

      const results = await new AxeBuilder({ page })
        .include('[data-testid="scroll-spy-playground"]')
        .analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('jumps immediately under reduced motion even when the viewport uses CSS smooth scrolling', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(playground.url)

      const details = page.getByTestId('scroll-spy-link-details')
      const position = await details.evaluate((link) => {
        const target = document.getElementById('scroll-spy-play-details')
        if (!(link instanceof HTMLAnchorElement) || !target) {
          throw new Error('Missing scroll-spy link or target')
        }
        document.documentElement.style.scrollBehavior = 'smooth'
        window.scrollTo({ top: 0, behavior: 'instant' })
        const before = target.getBoundingClientRect().top
        link.click()
        return {
          before,
          after: target.getBoundingClientRect().top,
          behavior: getComputedStyle(document.documentElement).scrollBehavior,
        }
      })

      expect(position.behavior).toBe('smooth')
      expect(position.before).toBeGreaterThan(0)
      expect(Math.abs(position.after)).toBeLessThan(1)
      await expect(page.locator('#scroll-spy-play-details')).toBeFocused()
    } finally {
      await playground.close()
    }
  })
})

const guide = [
  ['backup-schedule', 'Choose a schedule'],
  ['backup-keep', 'Decide how long to keep them'],
  ['backup-region', 'Copy to a second region'],
  ['backup-restore', 'Practise a restore'],
  ['backup-alerts', 'Hear about a failure'],
] as const

/*
 * "Sticky headers and headings amendment" of docs/components/scroll-spy-spec.md.
 * Two sections are far shorter than 40% of the panel, and the last ones cannot
 * reach the reading line.
 */
for (const fontSize of [undefined, '24px']) {
  playgroundTest(
    `marks the linked section under a sticky header, font size ${fontSize ?? 'default'} @cross-browser`,
    async ({ page, playgroundUrl }) => {
      if (fontSize) {
        // Chromium runs this before the page has an `<html>` element.
        await page.addInitScript((size) => {
          new MutationObserver((_, observer) => {
            const root = document.querySelector('html')
            if (!root) return
            root.style.fontSize = size
            observer.disconnect()
          }).observe(document, { childList: true, subtree: true })
        }, fontSize)
      }
      const rail = page.getByRole('navigation', { name: 'On this page' })
      const panel = page.getByRole('region', { name: 'Backups' })
      const active = rail.locator('[aria-current="location"]')

      /**
       * Between the header and the end of the panel. Repeated, because the link
       * is marked at once while the panel still scrolls to the section.
       */
      const expectVisibleHeading = (title: string) =>
        expect(async () => {
          const heading = panel.getByRole('heading', { name: title })
          const [box, header, frame] = await Promise.all([
            heading.boundingBox(),
            panel.locator('.guide__header').boundingBox(),
            panel.boundingBox(),
          ])
          expect(box?.y).toBeGreaterThanOrEqual(
            (header?.y ?? 0) + (header?.height ?? 0),
          )
          expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(
            (frame?.y ?? 0) + (frame?.height ?? 0),
          )
        }).toPass({ timeout: 5000 })

      const isAtEnd = () =>
        panel.evaluate(
          ({ scrollTop, clientHeight, scrollHeight }) =>
            scrollTop + clientHeight >= scrollHeight - 1,
        )

      await page.goto(
        `${playgroundUrl}/examples.html?id=scroll-spy/sticky-header`,
      )
      for (const [id, title] of guide) {
        await rail.getByRole('link', { name: title }).click()
        await expect(active).toHaveText([title])
        await expect(page).toHaveURL(new RegExp(`#${id}$`))
        await expectVisibleHeading(title)
      }

      for (const [id, title] of guide) {
        await page.goto('about:blank')
        await page.goto(`${playgroundUrl}/scroll-spy-hash.html#${id}`)
        if (fontSize)
          await expect(page.locator('html')).toHaveCSS('font-size', fontSize)
        // This one is near the end of the panel. Whether it can stop under the
        // header depends on the size of the text. If it cannot, the end rule
        // marks the last section, as on any page.
        await expect(async () => {
          const marked =
            id === 'backup-restore' && (await isAtEnd()) ? guide[4][1] : title
          await expect(active).toHaveText([marked], { timeout: 500 })
        }).toPass({ timeout: 5000 })
        await expectVisibleHeading(title)
      }
    },
  )
}

for (const forcedColors of ['none', 'active'] as const) {
  playgroundTest(
    `a mark on the line shows the current section and no link changes width, forced colors ${forcedColors}`,
    async ({ page, playgroundUrl }) => {
      await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'scroll-spy/themed',
      )
      const rail = preview.getByRole('navigation', { name: 'Article sections' })
      const measure = () =>
        rail.evaluate((root) => {
          const line = getComputedStyle(root)
          return [...root.querySelectorAll('a')].map((link) => {
            const mark = getComputedStyle(link, '::before')
            const marked = mark.content !== 'none'
            return {
              width: link.getBoundingClientRect().width,
              // From the outer edge of the line to that of the mark.
              gap: marked
                ? link.getBoundingClientRect().left +
                  Number.parseFloat(mark.left) -
                  root.getBoundingClientRect().left
                : null,
              visible:
                marked &&
                mark.backgroundColor !== line.borderInlineStartColor &&
                Number.parseFloat(mark.width) >
                  Number.parseFloat(line.borderInlineStartWidth),
              current: link.getAttribute('aria-current') === 'location',
            }
          })
        })

      const widths = (await measure()).map(({ width }) => width)
      for (const name of ['Ramp up traffic', 'Clean up the flag']) {
        const link = rail.getByRole('link', { name })
        await link.click()
        await expect(link).toHaveAttribute('aria-current', 'location')
        const links = await measure()
        expect(links.map(({ width }) => width)).toEqual(widths)
        expect(links.filter(({ current }) => current)).toHaveLength(1)
        for (const { current, visible, gap } of links) {
          expect(visible).toBe(current)
          expect(gap).toBe(current ? 0 : null)
        }
      }
    },
  )
}

playgroundTest(
  'in a horizontal rail the mark is below its own link',
  async ({ page, playgroundUrl }) => {
    for (const forcedColors of ['none', 'active'] as const) {
      await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'scroll-spy/themed',
      )
      const link = preview.locator('.ghost-scroll-spy-link[aria-current]')
      await expect(link).toHaveCount(1)
      const mark = await link.evaluate((element) => {
        element
          .closest('.ghost-scroll-spy')
          ?.setAttribute('data-orientation', 'horizontal')
        const { left, right, bottom, height, width } = getComputedStyle(
          element,
          '::before',
        )
        const { width: linkWidth } = element.getBoundingClientRect()
        return {
          edges: [left, right, bottom],
          thin: Number.parseFloat(height) < 5,
          full: Math.abs(Number.parseFloat(width) - linkWidth) < 1,
        }
      })
      expect(mark).toEqual({
        edges: ['0px', '0px', '0px'],
        thin: true,
        full: true,
      })
    }
  },
)
