import { expect, test, type Locator, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The Breadcrumb, Link, Kbd and InteractiveSurface guides lead with themed
 * examples that do the ordinary job (#459): a trail whose links navigate, a
 * resource card whose in-app and external links behave as labelled, a shortcut
 * sheet whose modifier labels switch platform and stay legible when narrow,
 * and feature tiles whose action is a focusable link. Headless samples sit
 * under "Advanced: headless composition" and old anchors still resolve. Each
 * walk runs in the built guide at phone and desktop widths in both color
 * modes, and again in the standalone playground host.
 */

const TRAIL_ID = 'breadcrumb/workspace-trail'
const LINKS_ID = 'link/documentation-footer'
const ROUTER_ID = 'link/router'
const SHORTCUTS_ID = 'kbd/command-shortcuts'
const TILES_ID = 'interactive-surface/feature-tiles'

interface Guide {
  slug: string
  id: string
  order: [string, 'themed' | 'headless'][]
  headless: string[]
  anchors: string[]
  walk: (
    page: Page,
    root: Locator,
    host: 'docs' | 'playground',
  ) => Promise<void>
}

function previewOf(page: Page, id: string): Locator {
  return page.locator(
    `[data-example-id="${id}"] [data-testid="ghost-example-preview"]`,
  )
}

async function waitForHydration(page: Page) {
  // Static pages hydrate after load; key presses before that are lost.
  await page.waitForFunction(() =>
    Boolean(
      (document.querySelector('#app') as { __vue_app__?: unknown } | null)
        ?.__vue_app__,
    ),
  )
}

/** Focuses the element by keyboard so :focus-visible applies. */
async function tabTo(page: Page, target: Locator) {
  await target.evaluate((element) => {
    // Start just before the target so one Tab lands on it.
    const marker = document.createElement('span')
    marker.tabIndex = 0
    marker.dataset['testFocusMarker'] = ''
    element.before(marker)
    marker.focus()
  })
  await page.keyboard.press('Tab')
  await page.locator('[data-test-focus-marker]').evaluate((marker) => {
    marker.remove()
  })
  await expect(target).toBeFocused()
}

/** The focused element paints a solid ring at least 2px wide. */
async function expectVisibleFocus(target: Locator) {
  const ring = await target.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      visible: element.matches(':focus-visible'),
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
    }
  })
  expect(ring.visible).toBe(true)
  expect(ring.style).not.toBe('none')
  expect(ring.width).toBeGreaterThanOrEqual(2)
}

/** Ancestors are real links with focus rings; the page is current, not a link. */
async function walkTrail(
  page: Page,
  root: Locator,
  host: 'docs' | 'playground',
) {
  const nav = root.getByRole('navigation', { name: 'Project location' })
  await expect(nav).toBeVisible()
  const links = nav.getByRole('link')
  await expect(links).toHaveText(['Northwind', 'Releases'])
  await expect(nav.locator('[aria-current="page"]')).toHaveText('v2.14.0')
  await expect(nav.getByRole('link', { name: 'v2.14.0' })).toHaveCount(0)

  const releases = nav.getByRole('link', { name: 'Releases' })
  await tabTo(page, releases)
  await expectVisibleFocus(releases)

  // The collapsed parents open from the keyboard and Escape returns focus.
  const ellipsis = nav.getByRole('button', { name: 'Show parent folders' })
  await ellipsis.focus()
  await expectVisibleFocus(ellipsis)
  const panel = page.locator('.ghost-breadcrumb-ellipsis-content')
  await expect(async () => {
    if (!(await panel.isVisible())) await page.keyboard.press('Enter')
    await expect(panel).toBeVisible({ timeout: 500 })
  }).toPass()
  await expect(panel.getByRole('link')).toHaveText([
    'Engineering',
    'Design Systems',
    'Tokens',
  ])
  await expect(panel.getByRole('link', { name: 'Tokens' })).toHaveAttribute(
    'href',
    '#tokens',
  )
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(ellipsis).toBeFocused()

  // Enter follows the ancestor's href.
  await releases.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#releases$/)
  if (host === 'docs') await expect(nav).toBeVisible()
}

/** In-app routes stay in the tab; outbound links say how they open. */
async function walkLinks(
  page: Page,
  root: Locator,
  host: 'docs' | 'playground',
) {
  const start = root.getByRole('link', { name: 'Getting started' })
  await expect(start).toHaveAttribute('href', '/getting-started')
  await expect(start).not.toHaveAttribute('target')
  await expect(
    root.getByRole('link', { name: 'Theme token reference' }),
  ).toHaveAttribute('href', '/themes/tokens')
  await expect(
    root.getByRole('link', { name: 'accessibility contract' }),
  ).toHaveAttribute('href', '/specs/link#accessibility-contract')

  const newTab = root.getByRole('link', {
    name: 'WAI-ARIA Authoring Practices (Opens in new tab)',
  })
  await expect(newTab).toHaveAttribute('target', '_blank')
  await expect(newTab).toHaveAttribute('rel', 'noopener noreferrer')
  const sameTab = root.getByRole('link', { name: 'Vue.js documentation' })
  await expect(sameTab).toHaveAttribute('href', 'https://vuejs.org/')
  await expect(sameTab).not.toHaveAttribute('target')
  await expect(sameTab.locator('[data-part="external-icon"]')).toHaveCount(1)

  const archived = root.getByText('Legacy v1 migration (archived)')
  await expect(archived).toHaveAttribute('aria-disabled', 'true')
  await expect(archived).not.toHaveAttribute('href')
  await expect(archived).toHaveAttribute('tabindex', '-1')

  await tabTo(page, start)
  await expectVisibleFocus(start)
  await tabTo(page, newTab)
  await expectVisibleFocus(newTab)

  // The new-tab link opens a separate page and leaves this one in place.
  await page
    .context()
    .route('https://www.w3.org/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<title>APG</title>' }),
    )
  const popupPromise = page.waitForEvent('popup')
  await page.keyboard.press('Enter')
  const popup = await popupPromise
  await expect(popup).toHaveURL('https://www.w3.org/WAI/ARIA/apg/')
  await popup.close()
  await expect(start).toBeVisible()

  // The in-app route navigates in the same tab.
  if (host === 'docs') {
    await start.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/getting-started$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Getting started',
    )
  }
}

/** Platform labels switch in place and each combination stays on one line. */
async function walkShortcuts(page: Page, root: Locator) {
  const platform = root.getByRole('group', { name: 'Keycap platform' })
  const rows = root.getByRole('listitem')
  await expect(rows).toHaveCount(4)
  const sidebar = rows
    .filter({ hasText: 'Toggle sidebar' })
    .locator('kbd.ghost-kbd')

  await expect(sidebar).toHaveText('⌘+⇧+B')
  await expect(sidebar.locator('abbr[title="Command"]')).toHaveCount(1)
  await expect(sidebar.locator('abbr[title="Shift"]')).toHaveCount(1)

  const pc = platform.getByRole('button', { name: 'PC' })
  await pc.focus()
  await expectVisibleFocus(pc)
  await page.keyboard.press('Enter')
  await expect(pc).toHaveAttribute('aria-pressed', 'true')
  await expect(sidebar).toHaveText('Ctrl+Shift+B')
  await expect(
    rows.filter({ hasText: 'Command palette' }).locator('kbd.ghost-kbd'),
  ).toHaveText('Ctrl+K')
  await expect(
    rows.filter({ hasText: 'Close dialog' }).locator('kbd.ghost-kbd'),
  ).toHaveText('Esc')

  // Each combination fits its row on one line, even at phone width.
  for (const row of await rows.all()) {
    const fit = await row.evaluate((element) => {
      const combo = element.querySelector('kbd.ghost-kbd')
      const key = combo?.querySelector('[data-part="key"]')
      if (!combo || !key) throw new Error('row is missing its keycaps')
      const rowBox = element.getBoundingClientRect()
      const comboBox = combo.getBoundingClientRect()
      return {
        inside:
          comboBox.left >= rowBox.left - 0.5 &&
          comboBox.right <= rowBox.right + 0.5,
        oneLine: comboBox.height < key.getBoundingClientRect().height * 1.5,
      }
    })
    expect(fit).toEqual({ inside: true, oneLine: true })
  }
}

/** The surface tracks the pointer; its action is a focusable link. */
async function walkTiles(
  page: Page,
  root: Locator,
  host: 'docs' | 'playground',
) {
  const surfaces = root.locator('[data-interactive~="spotlight"]')
  await expect(surfaces).toHaveCount(2)
  for (const surface of await surfaces.all()) {
    await expect(surface).not.toHaveAttribute('tabindex')
  }
  const styling = root.getByRole('link', { name: 'Read the styling hooks' })
  await expect(styling).toHaveAttribute(
    'href',
    '/components/interactive-surface#styling',
  )
  const accessibility = root.getByRole('link', {
    name: 'Review accessibility behavior',
  })
  await expect(accessibility).toHaveAttribute(
    'href',
    '/components/interactive-surface#accessibility-and-environment-behavior',
  )

  const first = surfaces.first()
  await expect(first).toHaveAttribute('data-state', 'idle')
  const box = await first.boundingBox()
  if (!box) throw new Error('tile has no box')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await expect(first).toHaveAttribute('data-state', 'tracking')
  await page.mouse.move(0, 0)

  await tabTo(page, accessibility)
  await expectVisibleFocus(accessibility)
  if (host === 'docs') {
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#accessibility-and-environment-behavior$/)
  }
}

const guides: Guide[] = [
  {
    slug: 'breadcrumb',
    id: TRAIL_ID,
    order: [
      [TRAIL_ID, 'themed'],
      ['breadcrumb/collapsed', 'themed'],
      ['breadcrumb/narrow-trail', 'themed'],
      ['breadcrumb/basic', 'headless'],
    ],
    headless: ['breadcrumb/basic'],
    anchors: [
      'workspace-breadcrumb-trail',
      'basic-trail',
      'collapsed-middle-segments',
      'narrow-trail',
      'router-links',
      'custom-separators',
      'api',
      'accessibility',
      'advanced-headless-composition',
    ],
    walk: walkTrail,
  },
  {
    slug: 'link',
    id: LINKS_ID,
    order: [
      [LINKS_ID, 'themed'],
      ['link/external', 'themed'],
      ['link/disabled', 'themed'],
      [ROUTER_ID, 'themed'],
      ['link/themed', 'themed'],
      ['link/button', 'themed'],
      ['link/basic', 'headless'],
      ['link/composable', 'headless'],
    ],
    headless: ['link/basic', 'link/composable'],
    anchors: [
      'documentation-resource-links',
      'basic-use',
      'api',
      'external-and-new-tab-links',
      'disabled-links',
      'router-composition',
      'themed-use',
      'button-styled-links',
      'accessibility',
      'advanced-headless-composition',
    ],
    walk: walkLinks,
  },
  {
    slug: 'kbd',
    id: SHORTCUTS_ID,
    order: [
      [SHORTCUTS_ID, 'themed'],
      ['kbd/themed', 'themed'],
      ['kbd/basic', 'headless'],
      ['kbd/composable', 'headless'],
      ['kbd/combination', 'headless'],
      ['kbd/platform', 'headless'],
    ],
    headless: [
      'kbd/basic',
      'kbd/composable',
      'kbd/combination',
      'kbd/platform',
    ],
    anchors: [
      'command-shortcut-sheet',
      'basic-use',
      'api',
      'combinations',
      'platform-aware-labels',
      'themed-use',
      'when-not-to-use-it',
      'styling',
      'accessibility-and-environment-behavior',
      'advanced-headless-composition',
    ],
    walk: (page, root) => walkShortcuts(page, root),
  },
  {
    slug: 'interactive-surface',
    id: TILES_ID,
    order: [
      [TILES_ID, 'themed'],
      ['interactive-surface/basic', 'themed'],
      ['interactive-surface/button', 'themed'],
      ['interactive-surface/tilt', 'themed'],
      ['interactive-surface/composable', 'headless'],
    ],
    headless: ['interactive-surface/composable'],
    anchors: [
      'feature-tiles',
      'basic-use',
      'api',
      'themed-ghostbutton-opt-in',
      'theme-knob',
      'styling',
      'accessibility-and-environment-behavior',
      'advanced-headless-composition',
    ],
    walk: walkTiles,
  },
]

test.describe('docs Breadcrumb, Link, Kbd and InteractiveSurface guides', () => {
  for (const guide of guides) {
    test(`${guide.slug} leads with themed examples, moves headless samples to Advanced, and keeps anchors`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.goto(`${docs.url}/components/${guide.slug}.html`)
        const ids = await page
          .locator('.vp-doc [data-example-id]')
          .evaluateAll((elements) =>
            elements.map((element) => [
              element.getAttribute('data-example-id'),
              element.getAttribute('data-example-layer'),
            ]),
          )
        expect(ids).toEqual(guide.order)

        const afterAdvanced = await page.evaluate((headless) => {
          const advanced = document.getElementById(
            'advanced-headless-composition',
          )
          return headless.map((id) => {
            const example = document.querySelector(`[data-example-id="${id}"]`)
            return Boolean(
              advanced &&
              example &&
              advanced.compareDocumentPosition(example) &
                Node.DOCUMENT_POSITION_FOLLOWING,
            )
          })
        }, guide.headless)
        expect(afterAdvanced).toEqual(guide.headless.map(() => true))

        for (const anchor of guide.anchors) {
          await expect(
            page.locator(`.vp-doc [id="${anchor}"]`),
            anchor,
          ).toHaveCount(1)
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
        test(`${guide.id} works in ${mode} mode at ${String(width)}px`, async ({
          page,
        }) => {
          const docs = await startStaticServer('apps/docs/.vitepress/dist')
          try {
            await page.setViewportSize({ width, height })
            await page.addInitScript((appearance) => {
              localStorage.setItem('vitepress-theme-appearance', appearance)
            }, mode)
            await page.goto(`${docs.url}/components/${guide.slug}.html`)
            await expect(page.locator('html')).toHaveAttribute(
              'data-ghost-mode',
              mode,
            )
            const preview = previewOf(page, guide.id)
            await preview.scrollIntoViewIfNeeded()
            await waitForHydration(page)

            const results = await new AxeBuilder({ page })
              .include(
                `[data-example-id="${guide.id}"] [data-testid="ghost-example-preview"]`,
              )
              .analyze()
            expect(results.violations).toEqual([])

            const pageOverflow = await page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            )
            expect(pageOverflow).toBeLessThanOrEqual(1)

            await guide.walk(page, preview, 'docs')
          } finally {
            await docs.close()
          }
        })
      }
    }

    test(`the standalone playground host runs ${guide.id}`, async ({
      page,
    }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await page.setViewportSize({ width: 320, height: 800 })
        await page.goto(
          `${playground.url}/examples.html?id=${encodeURIComponent(guide.id)}`,
        )
        await guide.walk(
          page,
          page.getByTestId('ghost-example-preview'),
          'playground',
        )
      } finally {
        await playground.close()
      }
    })
  }

  test('the themed router link styles the anchor its router component renders', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(ROUTER_ID)}`,
      )
      const root = page.getByTestId('ghost-example-preview')
      const link = root.getByRole('link', { name: 'In-app route' })
      await expect(link).toHaveAttribute('href', '/components/button')
      await expect(link).toHaveClass(/ghost-link/)
      await expect(link.locator('xpath=..')).toHaveClass(/ghost-themed-scope/)
      await tabTo(page, link)
      await expectVisibleFocus(link)
    } finally {
      await playground.close()
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`shortcut labels and keycaps stay legible at 320px in ${mode} mode`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.setViewportSize({ width: 320, height: 800 })
        await page.addInitScript((appearance) => {
          localStorage.setItem('vitepress-theme-appearance', appearance)
        }, mode)
        await page.goto(`${docs.url}/components/kbd.html`)
        await expect(page.locator('html')).toHaveAttribute(
          'data-ghost-mode',
          mode,
        )
        const preview = previewOf(page, SHORTCUTS_ID)
        await preview.scrollIntoViewIfNeeded()
        const text = preview.locator(
          '.kbd-showcase__label, kbd[data-part="key"]',
        )
        await expect(text).toHaveCount(4 + 8)
        const ratios = await textContrast(text)
        for (const ratio of ratios) {
          expect(ratio).toBeGreaterThanOrEqual(4.5)
        }
        const sizes = await text.evaluateAll((elements) =>
          elements.map((element) =>
            Number.parseFloat(getComputedStyle(element).fontSize),
          ),
        )
        for (const size of sizes) expect(size).toBeGreaterThanOrEqual(12)
      } finally {
        await docs.close()
      }
    })
  }

  test('the source disclosures teach the themed patterns they render', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      const expectations = [
        {
          slug: 'breadcrumb',
          id: TRAIL_ID,
          text: ['<GhostBreadcrumbPage>', 'label="Show parent folders"'],
        },
        {
          slug: 'link',
          id: LINKS_ID,
          text: ['href="/getting-started"', 'target="_blank"', 'external'],
        },
        { slug: 'link', id: ROUTER_ID, text: [':as="AppRouterLink"'] },
        {
          slug: 'kbd',
          id: SHORTCUTS_ID,
          text: [':keys="item.keys"', ':platform="platform"'],
        },
        {
          slug: 'interactive-surface',
          id: TILES_ID,
          text: ['<GhostInteractiveSurface', '<GhostLink :href="item.href">'],
        },
      ]
      for (const { slug, id, text } of expectations) {
        await page.goto(`${docs.url}/components/${slug}.html`)
        await openExampleSource(page, id)
        const source = exampleSourceBlock(page, id)
        await expect(source).toBeVisible()
        await expect(source).toContainText("from '@ghostvue/themes'")
        await expect(source).not.toContainText("from '@ghostvue/vue'")
        for (const snippet of text) await expect(source).toContainText(snippet)
      }
    } finally {
      await docs.close()
    }
  })
})

/**
 * WCAG contrast of each element's text against the first opaque background
 * behind it. Canvas resolves oklch()/color-mix() values to sRGB.
 */
async function textContrast(locator: Locator): Promise<number[]> {
  return locator.evaluateAll((elements) => {
    const toRgba = (css: string): number[] => {
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const context = canvas.getContext('2d')
      if (!context) throw new Error('2D canvas context is required')
      context.fillStyle = css
      context.fillRect(0, 0, 1, 1)
      return Array.from(context.getImageData(0, 0, 1, 1).data)
    }
    const luminance = ([r = 0, g = 0, b = 0]: number[]) => {
      const linear = (channel: number) => {
        const srgb = channel / 255
        return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
    }
    return elements.map((element) => {
      let background: number[] = [255, 255, 255, 255]
      for (
        let node: Element | null = element;
        node;
        node = node.parentElement
      ) {
        const rgba = toRgba(getComputedStyle(node).backgroundColor)
        if (rgba[3] === 255) {
          background = rgba
          break
        }
      }
      const fg = luminance(toRgba(getComputedStyle(element).color))
      const bg = luminance(background)
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
    })
  })
}
