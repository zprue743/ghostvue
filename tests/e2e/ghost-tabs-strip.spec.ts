import type { Locator, Page } from '@playwright/test'

import {
  AxeBuilder,
  expect,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * The baseline, the marker and the one row of a themed tab strip: the table in
 * docs/components/tabs-spec.md#tabs-baseline-amendment.
 */

async function openStrip(
  page: Page,
  playgroundUrl: string,
  dir: 'ltr' | 'rtl' = 'ltr',
): Promise<Locator> {
  await page.goto(new URL(`/tabs-strip.html?dir=${dir}`, playgroundUrl).href)
  const strip = page.getByTestId('months')
  await expect(strip).toBeAttached()
  return strip
}

/** Whether a tab lies inside the visible part of its strip. */
function isInStrip(tab: Locator): Promise<boolean> {
  return tab.evaluate((element) => {
    const strip = element.closest('[role="tablist"]')
    if (!strip) throw new Error('No strip')
    const box = strip.getBoundingClientRect()
    const own = element.getBoundingClientRect()
    // Browsers round the scroll offset to whole pixels.
    return own.left > box.left - 1 && own.right < box.right + 1
  })
}

function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
}

test.describe('Themed tab strip @component:GhostTabs', () => {
  for (const width of [320, 375]) {
    for (const dir of ['ltr', 'rtl'] as const) {
      test(
        `${String(width)}px, ${dir}: one row, and the arrow keys bring hidden tabs into view`,
        { tag: '@cross-browser' },
        async ({ page, playgroundUrl }) => {
          await page.setViewportSize({ width, height: 700 })
          const strip = await openStrip(page, playgroundUrl, dir)
          const tabs = strip.getByRole('tab')
          const tops = await tabs.evaluateAll((all) =>
            all.map((tab) => Math.round(tab.getBoundingClientRect().top)),
          )
          expect(new Set(tops).size).toBe(1)
          // The strip is as tall as its tabs, without room for a scrollbar.
          const heights = await strip.evaluate((element) => [
            element.getBoundingClientRect().height,
            element.firstElementChild?.getBoundingClientRect().height ?? 0,
          ])
          expect(heights[0]).toBeCloseTo(heights[1] ?? 0, 1)
          expect(await pageOverflow(page)).toBeLessThanOrEqual(0)

          const first = tabs.first()
          const last = tabs.last()
          await last.focus()
          await page.keyboard.press('Home')
          await expect(first).toBeFocused()
          await expect.poll(() => isInStrip(first)).toBe(true)
          expect(await isInStrip(last)).toBe(false)

          await page.keyboard.press('End')
          await expect(last).toBeFocused()
          await expect.poll(() => isInStrip(last)).toBe(true)

          for (const name of ['September', 'August', 'July', 'June']) {
            await page.keyboard.press(
              dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft',
            )
            const tab = strip.getByRole('tab', { name })
            await expect(tab).toBeFocused()
            await expect.poll(() => isInStrip(tab)).toBe(true)
          }
          expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
        },
      )
    }
  }

  test(
    'the last of ten tabs is in view after loading, and the page is still at the top',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      const strip = await openStrip(page, playgroundUrl)
      const last = strip.getByRole('tab', { name: 'October' })
      await expect(last).toHaveAttribute('aria-selected', 'true')
      await expect.poll(() => isInStrip(last)).toBe(true)
      expect(await page.evaluate(() => scrollY)).toBe(0)

      // A change from outside, with the strip still off screen.
      await page
        .getByRole('button', { name: 'Show January' })
        .evaluate((button: HTMLElement) => {
          button.click()
        })
      const first = strip.getByRole('tab', { name: 'January' })
      await expect(first).toHaveAttribute('aria-selected', 'true')
      await expect.poll(() => isInStrip(first)).toBe(true)
      expect(await page.evaluate(() => scrollY)).toBe(0)

      // A strip that gets narrower keeps its active tab.
      await page.setViewportSize({ width: 1000, height: 700 })
      const may = strip.getByRole('tab', { name: 'May' })
      await may.click()
      await page.setViewportSize({ width: 320, height: 700 })
      await expect.poll(() => isInStrip(may)).toBe(true)
    },
  )

  test(
    'the strip that scrolls is one Tab stop',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl, browserName }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      const strip = await openStrip(page, playgroundUrl)
      // WebKit leaves buttons out of the Tab order unless Alt is held.
      const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
      await page.getByRole('button', { name: 'Show January' }).focus()
      await page.keyboard.press(tab)
      await expect(strip.getByRole('tab', { name: 'October' })).toBeFocused()
      await page.keyboard.press(tab)
      await expect(
        page.getByRole('tabpanel', { name: 'October' }),
      ).toBeFocused()
    },
  )

  test(
    'other tabs keep their place when the active one changes',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      await page.goto(new URL('/tabs-strip.html', playgroundUrl).href)
      for (const orientation of ['horizontal', 'vertical']) {
        const strip = page.getByTestId(orientation)
        const boxes = () =>
          strip.getByRole('tab').evaluateAll((tabs) =>
            tabs.map((tab) => {
              const { x, y, width, height } = tab.getBoundingClientRect()
              return { x, y, width, height }
            }),
          )
        const before = await boxes()
        for (const name of ['Members', 'Audit log', 'Overview']) {
          const tab = strip.getByRole('tab', { name })
          await tab.click()
          await expect(tab).toHaveAttribute('aria-selected', 'true')
          expect(await boxes()).toEqual(before)
        }
      }
    },
  )

  test('vertical labels start at one edge in both directions', async ({
    page,
    playgroundUrl,
  }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStrip(page, playgroundUrl, dir)
      const edges = await page
        .getByTestId('vertical')
        .getByRole('tab')
        .evaluateAll((tabs, rtl) => {
          return tabs.map((tab) => {
            const range = document.createRange()
            range.selectNodeContents(tab)
            const box = range.getBoundingClientRect()
            return Math.round(rtl ? box.right : box.left)
          })
        }, dir === 'rtl')
      expect(new Set(edges).size).toBe(1)
    }
  })

  test('a list that may wrap does so with one property', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    const strip = await openStrip(page, playgroundUrl)
    await strip.evaluate((element: HTMLElement) => {
      element.style.flexWrap = 'wrap'
    })
    for (const tab of await strip.getByRole('tab').all()) {
      expect(await isInStrip(tab)).toBe(true)
    }
  })

  test('a tab wider than a strip that wraps breaks its label', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    const strip = await openStrip(page, playgroundUrl)
    const tab = strip.getByRole('tab', { name: 'May' })
    await tab.evaluate((element) => {
      element.textContent = 'May, with all reports of the first five months'
    })
    expect(
      await tab.evaluate(
        (element) =>
          element.getBoundingClientRect().width <=
          (element.parentElement?.clientWidth ?? 0) + 0.5,
      ),
    ).toBe(true)
  })

  test(
    'the active tab stays in view when tabs before it grow, unless the user scrolled away',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      const strip = await openStrip(page, playgroundUrl)
      const active = strip.getByRole('tab', { name: 'October' })
      const grow = () =>
        strip
          .getByRole('tab')
          .first()
          .evaluate((element: HTMLElement) => {
            element.style.inlineSize = `${String(element.offsetWidth + 120)}px`
          })
      await expect.poll(() => isInStrip(active)).toBe(true)
      await grow()
      await expect.poll(() => isInStrip(active)).toBe(true)

      const offset = () => strip.evaluate((element) => element.scrollLeft)
      await strip.evaluate(async (element) => {
        await new Promise((resolve) => {
          element.addEventListener('scroll', resolve, { once: true })
          element.scrollLeft = 0
        })
      })
      await grow()
      // Two frames, in which the observer would have moved the strip.
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(resolve))
          }),
      )
      expect(await offset()).toBe(0)
    },
  )

  for (const dir of ['ltr', 'rtl'] as const) {
    test(
      `${dir}: a long strip fades out where more tabs follow`,
      { tag: '@cross-browser' },
      async ({ page, playgroundUrl }) => {
        await page.setViewportSize({ width: 375, height: 700 })
        const strip = await openStrip(page, playgroundUrl, dir)
        /** The widths of the fade, from left to right, or `none`. */
        const fade = (list: Locator) =>
          list.evaluate((element) => {
            const { maskImage } = getComputedStyle(element)
            if (maskImage === 'none') return 'none'
            const full = parseFloat(getComputedStyle(element).scrollPaddingLeft)
            // `32px` or `calc(100% - 32px)`, and `100%` without a fade.
            const stops = maskImage.matchAll(
              /rgb\(0, 0, 0\) (?:calc\()?(?:100%(?: - )?)?(?:([\d.]+)px)?/g,
            )
            return Array.from(stops, ([, width = '0']) =>
              // Browsers round the scroll offset to whole pixels.
              Number(width) <= 1
                ? 'no'
                : Number(width) < full
                  ? 'part'
                  : 'full',
            ).join(' ')
          })
        await strip.getByRole('tab', { name: 'October' }).focus()
        await page.keyboard.press('Home')
        await expect
          .poll(() => fade(strip))
          .toBe(dir === 'ltr' ? 'no full' : 'full no')
        await strip.evaluate(
          (element, toEnd) => {
            element.scrollLeft = toEnd * 100
          },
          dir === 'ltr' ? 1 : -1,
        )
        await expect.poll(() => fade(strip)).toBe('full full')
        await page.keyboard.press('End')
        await expect
          .poll(() => fade(strip))
          .toBe(dir === 'ltr' ? 'full no' : 'no full')

        // An animation that follows the scroll position would never finish.
        expect(
          await strip.evaluate((element) => element.getAnimations().length),
        ).toBe(0)

        // A vertical list that scrolls down, and a strip without hidden tabs.
        const vertical = page.getByTestId('vertical')
        await vertical.evaluate((element: HTMLElement) => {
          element.style.blockSize = '5rem'
          element.style.overflowY = 'auto'
        })
        expect(await fade(vertical)).toBe('none')
        await strip.evaluate((element: HTMLElement) => {
          element.style.flexWrap = 'wrap'
        })
        await expect.poll(() => fade(strip)).toBe('none')
      },
    )
  }

  test('the strip passes axe', async ({ page, playgroundUrl }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await waitForExamplePreview(page, playgroundUrl, 'tabs/themed')
    const results = await new AxeBuilder({ page })
      .include('[data-testid="ghost-example-preview"]')
      .analyze()
    expect(results.violations).toEqual([])
  })
})

test.describe('Themed tab strip pictures', { tag: '@visual' }, () => {
  for (const look of ['light', 'dark', 'forced'] as const) {
    test(`${look}: active, hover, focus and disabled`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({
        reducedMotion: 'reduce',
        forcedColors: look === 'forced' ? 'active' : 'none',
      })
      await page.setViewportSize({ width: 480, height: 700 })
      await openStrip(page, playgroundUrl)
      await page.evaluate(
        (mode) => {
          document.documentElement.dataset['ghostMode'] = mode
        },
        look === 'dark' ? 'dark' : 'light',
      )
      const states = page.getByTestId('states')
      // "Audit log" has focus and "Members" the pointer, "Overview" is active.
      for (const orientation of ['vertical', 'horizontal']) {
        const strip = page.getByTestId(orientation)
        await strip.getByRole('tab', { name: 'Overview' }).focus()
        await page.keyboard.press('End')
        await expect(
          strip.getByRole('tab', { name: 'Audit log' }),
        ).toBeFocused()
        await strip.getByRole('tab', { name: 'Members' }).hover()
        await expect(states).toHaveScreenshot(
          `tabs-strip-states-${orientation}-${look}.png`,
        )
      }
    })
  }

  for (const [end, key] of [
    ['first', 'Home'],
    ['last', 'End'],
  ] as const) {
    test(`the focus ring of the ${end} tab is whole`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 375, height: 700 })
      const strip = await openStrip(page, playgroundUrl)
      await strip.getByRole('tab', { name: 'October' }).focus()
      await page.keyboard.press('Home')
      await page.keyboard.press(key)
      await expect(strip).toHaveScreenshot(`tabs-strip-focus-${end}.png`)
    })
  }
})
