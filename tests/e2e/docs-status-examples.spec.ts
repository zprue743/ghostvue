import { expect, test, type Locator, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The EmptyState, InlineAlert, Spinner and Skeleton guides lead with themed
 * examples that each show a cause and its result (#457): recovering from an
 * empty search, announcing feed status in place, telling a running sync from a
 * finished one, and replacing skeleton bones with loaded content. Each walk
 * asserts the status text assistive technology hears and that the status
 * region stays mounted while its text changes, in the built guide at phone and
 * desktop widths in both color modes and in the standalone playground host.
 */

const SEARCH_ID = 'empty-state/search-results'
const FEEDS_ID = 'inline-alert/feed-status'
const BILLING_ID = 'inline-alert/billing-notices'
const SYNC_ID = 'spinner/sync-status'
const PROFILE_ID = 'skeleton/profile-loading'

interface Guide {
  slug: string
  id: string
  order: [string, 'themed' | 'headless'][]
  headless: string[]
  anchors: string[]
  walk: (page: Page, root: Locator) => Promise<void>
}

/** Fails when the live region was replaced instead of updated in place. */
async function expectSameNode(status: Locator, marker: string) {
  expect(
    await status.evaluate(
      (element, value) => element.getAttribute('data-test-node') === value,
      marker,
    ),
    'status region kept its node',
  ).toBe(true)
}

async function markNode(status: Locator, marker: string) {
  await status.evaluate((element, value) => {
    element.setAttribute('data-test-node', value)
  }, marker)
}

/** Clearing the filter restores the list, announces the count, keeps focus. */
async function walkSearch(page: Page, root: Locator) {
  const status = root.getByRole('status')
  const filter = root.getByRole('textbox', { name: 'Filter deployments' })
  await expect(status).toHaveCount(1)
  await expect(status).toHaveText('0 of 3 environments match')
  await expect(
    root.getByRole('heading', { name: 'No matching deployments' }),
  ).toBeVisible()
  await expect(root.getByRole('listitem')).toHaveCount(0)
  await markNode(status, 'search')

  const clear = root.getByRole('button', { name: 'Clear filter' })
  await clear.focus()
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Showing all 3 environments')
  await expect(root.getByRole('listitem')).toHaveCount(3)
  await expect(
    root.getByRole('region', { name: 'No matching deployments' }),
  ).toHaveCount(0)
  await expect(filter).toHaveValue('')
  // Both clear buttons unmount, so focus returns to the filter.
  await expect(filter).toBeFocused()
  await expectSameNode(status, 'search')

  await page.keyboard.type('staging')
  await expect(status).toHaveText('1 of 3 environments match')
  await expect(root.getByRole('listitem')).toHaveText(['staging-us-east'])
  await page.keyboard.type('-eu')
  await expect(status).toHaveText('0 of 3 environments match')
  await expect(
    root.getByRole('region', { name: 'No matching deployments' }),
  ).toContainText('No environment matched "staging-eu"')

  await root.getByRole('button', { name: 'Reset' }).click()
  await expect(status).toHaveText('Showing all 3 environments')
  await expect(filter).toBeFocused()
  await expectSameNode(status, 'search')
}

/** One status alert walks checking → partial → retrying → up to date. */
async function walkFeeds(page: Page, root: Locator) {
  const status = root.getByRole('status')
  const action = root.getByRole('button')
  await expect(status).toHaveCount(1)
  await expect(action).toHaveCount(1)
  await expect(status).toHaveClass(/ghost-inline-alert/)
  await expect(status).toContainText('Checking 3 feeds…')
  await expect(status).not.toHaveAttribute('data-tone')
  await expect(root.getByText('Saved readings stay on screen')).toBeVisible()
  await expect(root.getByText('1.2 m swell')).toBeVisible()
  await markNode(status, 'feeds')

  await action.focus()
  await expect(action).toHaveText('Receive responses')
  await page.keyboard.press('Enter')
  await expect(status).toContainText('Harbor buoy is unavailable')
  await expect(status).toContainText('Showing its saved reading.')
  await expect(status).toHaveAttribute('data-tone', 'danger')
  // The saved reading stays and the other feeds update beside it.
  await expect(root.getByText('1.2 m swell')).toBeVisible()
  await expect(root.getByText('Saved 18 min ago')).toBeVisible()
  await expect(root.getByText('Offline')).toBeVisible()
  await expect(root.getByText('16 kn SW')).toBeVisible()
  await expect(root.getByText('Updated just now')).toHaveCount(2)
  // Measurement age lives outside the live region, so it is not announced.
  await expect(status).not.toContainText('min ago')
  await expect(status).not.toContainText('just now')
  await expectSameNode(status, 'feeds')

  await expect(action).toHaveText('Retry harbor buoy')
  await page.keyboard.press('Enter')
  await expect(status).toContainText('Retrying harbor buoy…')
  await expect(root.getByText('1.2 m swell')).toBeVisible()
  await expectSameNode(status, 'feeds')

  await page.keyboard.press('Enter')
  await expect(status).toContainText('All 3 feeds are up to date')
  await expect(status).toHaveAttribute('data-tone', 'accent')
  await expect(root.getByText('1.4 m swell')).toBeVisible()
  await expect(root.getByText('Offline')).toHaveCount(0)
  await expect(root.getByText('Updated just now')).toHaveCount(3)
  await expectSameNode(status, 'feeds')

  await expect(action).toHaveText('Refresh feeds')
  await page.keyboard.press('Enter')
  await expect(status).toContainText('Checking 3 feeds…')
  await expect(root.getByText('Updated 10 min ago')).toHaveCount(3)
  await expect(action).toBeFocused()
  await expectSameNode(status, 'feeds')
}

/** The spinner shows only while syncing; one status line names both phases. */
async function walkSync(page: Page, root: Locator) {
  const status = root.getByRole('status')
  const action = root.getByRole('button')
  const spinner = root.locator('.ghost-spinner')
  // The decorative spinner's own status role is hidden, leaving one region.
  await expect(status).toHaveCount(1)
  await expect(status).toHaveText('Syncing registry manifests…')
  await expect(spinner).toBeVisible()
  await expect(spinner).toHaveAttribute('aria-hidden', 'true')
  await expect(root.getByText('Up to date')).toHaveCount(0)
  await markNode(status, 'sync')

  await action.focus()
  await expect(action).toHaveText('Finish sync')
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Registry manifests synced')
  await expect(spinner).toHaveCount(0)
  await expect(root.getByText('Up to date')).toBeVisible()
  await expect(root.getByText('no drift detected')).toBeVisible()
  await expect(action).toHaveText('Sync again')
  await expectSameNode(status, 'sync')

  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Syncing registry manifests…')
  await expect(spinner).toBeVisible()
  await expect(action).toBeFocused()
  await expectSameNode(status, 'sync')
}

/** Bones give way to the profile; aria-busy and status text follow. */
async function walkProfile(page: Page, root: Locator) {
  const status = root.getByRole('status')
  const action = root.getByRole('button')
  const bones = root.locator('.ghost-skeleton')
  await expect(status).toHaveCount(1)
  await expect(status).toHaveText('Loading profile…')
  await expect(root.locator('[aria-busy="true"]')).toHaveCount(1)
  await expect(bones).toHaveCount(4)
  for (const bone of await bones.all()) {
    await expect(bone).toHaveAttribute('aria-hidden', 'true')
  }
  await markNode(status, 'profile')

  await action.focus()
  await expect(action).toHaveText('Finish loading')
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Profile loaded')
  await expect(bones).toHaveCount(0)
  await expect(root.locator('[aria-busy]')).toHaveCount(0)
  await expect(root.getByText('Ada Lovelace')).toBeVisible()
  await expect(action).toHaveText('Reload profile')
  await expectSameNode(status, 'profile')

  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Loading profile…')
  await expect(bones).toHaveCount(4)
  await expect(action).toBeFocused()
  await expectSameNode(status, 'profile')
}

const guides: Guide[] = [
  {
    slug: 'empty-state',
    id: SEARCH_ID,
    order: [
      [SEARCH_ID, 'themed'],
      ['empty-state/themed', 'themed'],
      ['empty-state/basic', 'headless'],
      ['empty-state/filtered', 'headless'],
      ['empty-state/table-cell', 'headless'],
      ['empty-state/composable', 'headless'],
    ],
    headless: [
      'empty-state/basic',
      'empty-state/filtered',
      'empty-state/table-cell',
      'empty-state/composable',
    ],
    anchors: [
      'filtered-deployment-list',
      'basic-use',
      'filtered-results-with-actions',
      'table-body-cell',
      'api',
      'composable',
      'themed-use',
      'accessibility',
      'advanced-headless-composition',
    ],
    walk: walkSearch,
  },
  {
    slug: 'inline-alert',
    id: FEEDS_ID,
    order: [
      [BILLING_ID, 'themed'],
      [FEEDS_ID, 'themed'],
      ['inline-alert/themed', 'themed'],
      ['inline-alert/status-tones', 'themed'],
      ['inline-alert/icon-and-close', 'themed'],
      ['inline-alert/table-error', 'themed'],
      ['inline-alert/basic', 'headless'],
      ['inline-alert/composable', 'headless'],
      ['inline-alert/live', 'headless'],
    ],
    headless: [
      'inline-alert/basic',
      'inline-alert/composable',
      'inline-alert/live',
    ],
    anchors: [
      'basic-use',
      'live-regions',
      'api',
      'themed-use',
      'table-and-mutation-failures',
      'when-not-to-use-it',
      'styling',
      'accessibility',
      'advanced-headless-composition',
    ],
    walk: walkFeeds,
  },
  {
    slug: 'spinner',
    id: SYNC_ID,
    order: [
      [SYNC_ID, 'themed'],
      ['spinner/themed', 'themed'],
      ['spinner/table-refresh', 'themed'],
      ['spinner/basic', 'headless'],
      ['spinner/composable', 'headless'],
    ],
    headless: ['spinner/basic', 'spinner/composable'],
    anchors: [
      'registry-sync-status',
      'basic-use',
      'api',
      'themed-use',
      'table-refresh',
      'decorative-use',
      'styling-without-a-theme',
      'accessibility-and-environment-behavior',
      'advanced-headless-composition',
    ],
    walk: walkSync,
  },
  {
    slug: 'skeleton',
    id: PROFILE_ID,
    order: [
      [PROFILE_ID, 'themed'],
      ['skeleton/themed', 'themed'],
      ['skeleton/table', 'themed'],
      ['skeleton/basic', 'headless'],
      ['skeleton/composable', 'headless'],
    ],
    headless: ['skeleton/basic', 'skeleton/composable'],
    anchors: [
      'profile-loading-placeholder',
      'basic-use',
      'api',
      'themed-use',
      'table-loading-rows',
      'when-to-use-skeleton-spinner-or-status-text',
      'styling',
      'accessibility-and-environment-behavior',
      'advanced-headless-composition',
    ],
    walk: walkProfile,
  },
]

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

test.describe('docs EmptyState, InlineAlert, Spinner and Skeleton guides', () => {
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
        test(`${guide.id} walks its result transitions in ${mode} mode at ${String(width)}px`, async ({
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

            await guide.walk(page, preview)

            const pageOverflow = await page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            )
            expect(pageOverflow).toBeLessThanOrEqual(1)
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
        await guide.walk(page, page.getByTestId('ghost-example-preview'))
      } finally {
        await playground.close()
      }
    })
  }

  for (const mode of ['light', 'dark'] as const) {
    test(`status text and loading indicators stay legible and honor reduced motion in ${mode} mode`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.addInitScript((appearance) => {
          localStorage.setItem('vitepress-theme-appearance', appearance)
        }, mode)
        const cases = [
          {
            slug: 'empty-state',
            id: SEARCH_ID,
            text: '[role="status"], [data-part="title"], [data-part="description"]',
          },
          {
            slug: 'inline-alert',
            id: FEEDS_ID,
            text: '[data-part="title"], [data-part="message"]',
          },
          {
            slug: 'spinner',
            id: SYNC_ID,
            text: '[role="status"], .spinner-showcase__meta',
          },
          { slug: 'skeleton', id: PROFILE_ID, text: '[role="status"]' },
        ]
        for (const { slug, id, text } of cases) {
          await page.emulateMedia({ reducedMotion: 'no-preference' })
          await page.goto(`${docs.url}/components/${slug}.html`)
          await expect(page.locator('html')).toHaveAttribute(
            'data-ghost-mode',
            mode,
          )
          const preview = previewOf(page, id)
          await preview.scrollIntoViewIfNeeded()
          const ratios = await textContrast(preview.locator(text))
          expect(ratios.length, `${id} text`).toBeGreaterThan(0)
          for (const ratio of ratios) {
            expect(ratio, `${id} text contrast`).toBeGreaterThanOrEqual(4.5)
          }
        }

        // Spinner: rotation becomes an opacity pulse under reduced motion.
        await page.goto(`${docs.url}/components/spinner.html`)
        const ring = previewOf(page, SYNC_ID).locator('.ghost-spinner')
        const ringAnimation = () =>
          ring.evaluate(
            (element) => getComputedStyle(element, '::before').animationName,
          )
        expect(await ringAnimation()).toBe('ghost-spinner-spin')
        await page.emulateMedia({ reducedMotion: 'reduce' })
        expect(await ringAnimation()).toBe('ghost-spinner-pulse')

        // Skeleton: the shimmer stops and the static muted fill remains.
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await page.goto(`${docs.url}/components/skeleton.html`)
        const bone = previewOf(page, PROFILE_ID)
          .locator('.ghost-skeleton')
          .first()
        const shimmer = () =>
          bone.evaluate((element) => ({
            animation: getComputedStyle(element, '::after').animationName,
            content: getComputedStyle(element, '::after').content,
            fill: getComputedStyle(element).backgroundColor,
          }))
        const moving = await shimmer()
        expect(moving.animation).toBe('ghost-skeleton-shimmer')
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const still = await shimmer()
        expect(still.animation).toBe('none')
        expect(still.content).toBe('none')
        expect(still.fill).toBe(moving.fill)
      } finally {
        await docs.close()
      }
    })
  }

  test('billing notices stay static and keep focus on the replacing action', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(BILLING_ID)}`,
      )
      const root = page.getByTestId('ghost-example-preview')
      // Present on first paint, so no alert role announces on every visit.
      await expect(root.getByRole('alert')).toHaveCount(0)
      const status = root.getByRole('status')
      await expect(status).toHaveText('')

      await root.getByRole('button', { name: 'Retry charge' }).click()
      await expect(status).toHaveText('Payment retry queued.')

      await root.getByRole('button', { name: 'Dismiss' }).focus()
      await page.keyboard.press('Enter')
      await expect(status).toHaveText('Usage notice dismissed.')
      await expect(
        root.getByRole('button', { name: 'Restore dismissed' }),
      ).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(status).toHaveText('Notices restored.')
      await expect(root.getByRole('button', { name: 'Dismiss' })).toBeFocused()
    } finally {
      await playground.close()
    }
  })

  test('the source disclosures teach the themed status patterns they render', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      const expectations = [
        {
          slug: 'empty-state',
          id: SEARCH_ID,
          text: ['role="status"', 'filterInput.value?.focus()', '#actions'],
        },
        {
          slug: 'inline-alert',
          id: FEEDS_ID,
          text: ['announce="status"', ':tone="current.tone"'],
        },
        {
          slug: 'spinner',
          id: SYNC_ID,
          text: ['aria-hidden="true"', 'role="status"'],
        },
        {
          slug: 'skeleton',
          id: PROFILE_ID,
          text: [':aria-busy="loading', 'role="status"', 'shape="circle"'],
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
