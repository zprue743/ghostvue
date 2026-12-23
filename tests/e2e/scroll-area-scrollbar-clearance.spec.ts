import { resolve } from 'node:path'

import {
  expect,
  test,
  type BrowserType,
  type Locator,
  type Page,
} from '@playwright/test'

import { startStaticServer } from './static-server'

/*
 * Themed GhostScrollArea keeps content out from under the scrollbar (#556).
 * The guarantee is geometric: with the region scrolled to its far end, the
 * content stops at least --ghost-space-inset-scrollbar short of the edge
 * where each enabled axis's scrollbar draws.
 *
 * Both scrollbar kinds run in Chromium:
 * - overlay: Playwright's default `--hide-scrollbars` gives zero-width
 *   scrollbars that take no layout space, like macOS or mobile overlay bars.
 *   An overlay bar draws just inside the border, so the edge is the padding
 *   box edge. (With `scrollbar-gutter: stable` this mode still reserves a
 *   classic-width gutter, which real overlay platforms do not; measuring from
 *   the padding box keeps the check honest either way.)
 * - classic: dropping that flag restores classic scrollbars, which sit
 *   outside the scrollport, so the edge is the scrollport edge.
 */

const orientations = ['vertical', 'horizontal', 'both'] as const
const types = ['auto', 'scroll'] as const
const directions = ['ltr', 'rtl'] as const

type Orientation = (typeof orientations)[number]
type Scrollbars = 'overlay' | 'classic'

interface Clearance {
  /** Gap between content and the inline-end scrollbar edge. */
  inlineEnd: number
  /** Gap between content and the block-end scrollbar edge. */
  blockEnd: number
  paddingInlineEnd: number
  paddingBlockEnd: number
  token: number
}

/**
 * Scrolls `region` to its far end on both axes and measures how far `content`
 * stays from the scrollport edges a scrollbar would cover. Horizontal writing
 * mode only: inline-end is right in LTR and left in RTL.
 */
async function measureClearance(
  region: Locator,
  contentSelector: string,
  scrollbars: Scrollbars,
): Promise<Clearance> {
  return region.evaluate(
    (root, [selector, kind]) => {
      const inner = root.querySelector(selector)
      if (!(inner instanceof HTMLElement)) {
        throw new Error(`missing content ${selector}`)
      }
      const style = getComputedStyle(root)
      const rtl = style.direction === 'rtl'
      // Chromium uses negative scrollLeft in RTL; oversized values clamp.
      root.scrollLeft = rtl ? -1e6 : 1e6
      root.scrollTop = 1e6

      const box = root.getBoundingClientRect()
      let left: number
      let right: number
      let bottom: number
      if (kind === 'classic') {
        // clientLeft includes a classic scrollbar drawn on the left in RTL, so
        // these are the scrollport edges beside the classic tracks.
        left = box.left + root.clientLeft
        right = left + root.clientWidth
        bottom = box.top + root.clientTop + root.clientHeight
      } else {
        left = box.left + Number.parseFloat(style.borderLeftWidth)
        right = box.right - Number.parseFloat(style.borderRightWidth)
        bottom = box.bottom - Number.parseFloat(style.borderBottomWidth)
      }
      const rect = inner.getBoundingClientRect()

      const probe = document.createElement('div')
      probe.style.inlineSize = 'var(--ghost-space-inset-scrollbar)'
      root.append(probe)
      const token = probe.getBoundingClientRect().width
      probe.remove()

      return {
        inlineEnd: rtl ? rect.left - left : right - rect.right,
        blockEnd: bottom - rect.bottom,
        paddingInlineEnd: Number.parseFloat(style.paddingInlineEnd),
        paddingBlockEnd: Number.parseFloat(style.paddingBlockEnd),
        token,
      }
    },
    [contentSelector, scrollbars] as const,
  )
}

function expectClear(orientation: Orientation, clearance: Clearance) {
  // The token resolves to a real length (16px at every density today).
  expect(clearance.token).toBeGreaterThan(0)
  if (orientation !== 'horizontal') {
    expect(clearance.paddingInlineEnd).toBeCloseTo(clearance.token, 1)
    expect(clearance.inlineEnd).toBeGreaterThanOrEqual(clearance.token - 0.5)
  }
  if (orientation !== 'vertical') {
    expect(clearance.paddingBlockEnd).toBeCloseTo(clearance.token, 1)
    expect(clearance.blockEnd).toBeGreaterThanOrEqual(clearance.token - 0.5)
  }
}

/** The inline overflow styles the headless composable applies per orientation. */
function overflowStyle(orientation: Orientation, type: 'auto' | 'scroll') {
  const x = orientation === 'vertical' ? 'hidden' : type
  const y = orientation === 'horizontal' ? 'hidden' : type
  return `overflow-x: ${x}; overflow-y: ${y};`
}

async function mountRecipeFixture(page: Page, overflowing: boolean) {
  const cells = orientations.flatMap((orientation) =>
    types.flatMap((type) =>
      directions.map((dir) => {
        const id = `${orientation}-${type}-${dir}`
        const wide = overflowing && orientation !== 'vertical'
        const tall = overflowing && orientation !== 'horizontal'
        return `
          <div
            class="ghost-scroll-area"
            data-themed
            data-part="root"
            data-orientation="${orientation}"
            data-type="${type}"
            data-overflow="none"
            data-testid="${id}"
            dir="${dir}"
            style="${overflowStyle(orientation, type)} inline-size: 12rem; max-block-size: 6rem; border: 1px solid;"
          >
            <div
              id="content-${id}"
              style="inline-size: ${wide ? '30rem' : 'auto'}; block-size: ${tall ? '20rem' : '2rem'}; background: currentColor;"
            ></div>
          </div>`
      }),
    ),
  )
  await page.setContent(
    `<!doctype html><html><body><div class="ghost-theme">${cells.join('')}</div></body></html>`,
  )
  // The generated default theme hosts the tokens; the recipe is the source
  // stylesheet the themed wrapper ships.
  await page.addStyleTag({
    path: resolve(process.cwd(), 'packages/themes/src/generated/tokens.css'),
  })
  await page.addStyleTag({
    path: resolve(process.cwd(), 'packages/themes/src/ghost-scroll-area.css'),
  })
}

/**
 * Runs `check` on a page with the requested scrollbar kind. Classic
 * scrollbars need their own browser because `--hide-scrollbars` is a launch
 * flag, and a worker-scoped `launchOptions` override cannot be scoped to one
 * describe block.
 */
async function withScrollbars(
  scrollbars: Scrollbars,
  browserType: BrowserType,
  page: Page,
  check: (page: Page) => Promise<void>,
) {
  if (scrollbars === 'overlay') {
    await check(page)
    return
  }
  const browser = await browserType.launch({
    ignoreDefaultArgs: ['--hide-scrollbars'],
  })
  try {
    await check(await browser.newPage())
  } finally {
    await browser.close()
  }
}

test.describe('themed GhostScrollArea scrollbar clearance', () => {
  for (const scrollbars of ['overlay', 'classic'] as const) {
    for (const orientation of orientations) {
      for (const type of types) {
        for (const dir of directions) {
          test(`${scrollbars} ${orientation} type=${type} ${dir}: content stays clear of the scrollbar edge`, async ({
            playwright,
            page: defaultPage,
          }) => {
            await withScrollbars(
              scrollbars,
              playwright.chromium,
              defaultPage,
              async (page) => {
                await mountRecipeFixture(page, true)
                const id = `${orientation}-${type}-${dir}`
                const region = page.getByTestId(id)
                // The fixture really overflows on each enabled axis.
                const overflow = await region.evaluate((root) => {
                  if (!(root instanceof HTMLElement)) {
                    throw new Error('Expected an HTML scroll region')
                  }
                  return {
                    x: root.scrollWidth > root.clientWidth,
                    y: root.scrollHeight > root.clientHeight,
                    // Track space beyond the 1px borders on each axis.
                    track: {
                      x: root.offsetHeight - root.clientHeight > 2,
                      y: root.offsetWidth - root.clientWidth > 2,
                    },
                  }
                })
                expect(overflow).toMatchObject({
                  x: orientation !== 'vertical',
                  y: orientation !== 'horizontal',
                })
                if (scrollbars === 'classic') {
                  // The classic run really lays out a track per enabled axis.
                  if (orientation !== 'vertical') {
                    expect(overflow.track.x).toBe(true)
                  }
                  if (orientation !== 'horizontal') {
                    expect(overflow.track.y).toBe(true)
                  }
                }
                expectClear(
                  orientation,
                  await measureClearance(region, `#content-${id}`, scrollbars),
                )
              },
            )
          })
        }
      }
    }
  }

  test('reserves the same space before content overflows, so nothing shifts', async ({
    page,
  }) => {
    await mountRecipeFixture(page, false)
    for (const orientation of orientations) {
      for (const dir of directions) {
        const region = page.getByTestId(`${orientation}-auto-${dir}`)
        const padding = await region.evaluate((root) => {
          const style = getComputedStyle(root)
          const probe = document.createElement('div')
          probe.style.inlineSize = 'var(--ghost-space-inset-scrollbar)'
          root.append(probe)
          const token = probe.getBoundingClientRect().width
          probe.remove()
          return {
            token,
            inlineEnd: Number.parseFloat(style.paddingInlineEnd),
            blockEnd: Number.parseFloat(style.paddingBlockEnd),
            right: Number.parseFloat(style.paddingRight),
            left: Number.parseFloat(style.paddingLeft),
          }
        })
        expect(padding.token).toBeGreaterThan(0)
        const expected = orientation === 'horizontal' ? 0 : padding.token
        expect(padding.inlineEnd).toBe(expected)
        expect(padding.blockEnd).toBe(
          orientation === 'vertical' ? 0 : padding.token,
        )
        // Logical padding lands on the physical side the scrollbar uses.
        expect(dir === 'rtl' ? padding.left : padding.right).toBe(expected)
        expect(dir === 'rtl' ? padding.right : padding.left).toBe(0)
      }
    }
  })

  for (const scrollbars of ['overlay', 'classic'] as const) {
    for (const dir of directions) {
      test(`${scrollbars} scrollbars: docs examples keep timestamps and tile borders clear in ${dir}`, async ({
        playwright,
        page: defaultPage,
      }) => {
        const docs = await startStaticServer('apps/docs/.vitepress/dist')
        try {
          await withScrollbars(
            scrollbars,
            playwright.chromium,
            defaultPage,
            async (page) => {
              await page.setViewportSize({ width: 1280, height: 900 })
              await page.goto(`${docs.url}/components/scroll-area.html`)
              const preview = page.getByTestId('ghost-example-preview')

              const feed = preview.getByRole('region', {
                name: 'Recent workspace events',
              })
              const strip = preview.getByRole('region', {
                name: 'Deployment environments',
              })
              await expect(feed).toHaveAttribute('data-overflow', 'vertical')
              await expect(strip).toHaveAttribute('data-overflow', 'horizontal')

              for (const region of [feed, strip]) {
                await region.evaluate((root, direction) => {
                  root.setAttribute('dir', direction)
                }, dir)
              }

              // The list is the content edge; timestamps sit inside it.
              expectClear(
                'vertical',
                await measureClearance(feed, ':scope > ul', scrollbars),
              )
              const time = await measureClearance(
                feed,
                'li:last-child .activity-feed__time',
                scrollbars,
              )
              expect(time.inlineEnd).toBeGreaterThanOrEqual(time.token - 0.5)

              // The last tile's border box, borders included, clears the bar.
              expectClear(
                'horizontal',
                await measureClearance(strip, 'li:last-child', scrollbars),
              )
            },
          )
        } finally {
          await docs.close()
        }
      })
    }
  }
})
