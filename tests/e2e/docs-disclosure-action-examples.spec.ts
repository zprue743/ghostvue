import { expect, test, type Locator, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The Button, Accordion and Collapsible guides teach their ordinary states with
 * themed examples (#460): a refresh that fails and is retried from the
 * keyboard, single expansion with a visible indicator, and an in-flow table
 * disclosure. Each walk asserts real focus and the ARIA state the control
 * exposes in the built guide at phone and desktop widths in both color modes
 * and in the standalone playground host.
 */

const REFRESH_ID = 'button/refresh-status'
const BILLING_ID = 'accordion/billing-faq'
const SHIPMENT_ID = 'collapsible/shipment-history'

interface Guide {
  slug: string
  id: string
  order: [string, 'themed' | 'headless'][]
  headless: string[]
  anchors: string[]
  walk: (page: Page, root: Locator) => Promise<void>
}

/** Loading keeps focus and the name; the failure clears it for a retry. */
async function walkRefresh(page: Page, root: Locator) {
  const refresh = root.getByRole('button', { name: 'Refresh status' })
  const status = root.getByRole('status')
  await expect(status).toHaveText('Last checked 5 minutes ago.')
  await expect(refresh).not.toHaveAttribute('aria-busy', 'true')

  await refresh.focus()
  await page.keyboard.press('Enter')
  await expect(refresh).toHaveAttribute('aria-busy', 'true')
  await expect(refresh).toHaveAttribute('aria-disabled', 'true')
  await expect(refresh).toBeFocused()
  await expect(status).toHaveText('Checking 3 deployments…')

  await expect(status).toHaveText(
    'Could not reach the build server. Try again.',
  )
  await expect(refresh).not.toHaveAttribute('aria-busy', 'true')
  await expect(refresh).toBeFocused()

  // Retry from the same focus position.
  await page.keyboard.press('Enter')
  await expect(refresh).toHaveAttribute('aria-busy', 'true')
  await expect(refresh).toBeFocused()
  await expect(status).toHaveText('All 3 deployments are healthy.')
  await expect(refresh).not.toHaveAttribute('aria-busy', 'true')
  await expect(refresh).toBeFocused()
}

/** Arrow keys move between headers; opening one answer closes the other. */
async function walkBilling(page: Page, root: Locator) {
  const charge = root.getByRole('button', { name: 'When is my card charged?' })
  const change = root.getByRole('button', {
    name: 'Can I change plans mid-cycle?',
  })
  const refunds = root.getByRole('button', { name: 'How do refunds work?' })
  const vertical = (trigger: Locator) =>
    trigger.locator('.billing-faq__indicator-vertical')
  const transform = (trigger: Locator) =>
    vertical(trigger).evaluate((element) => getComputedStyle(element).transform)

  await expect(charge).toHaveAttribute('aria-expanded', 'true')
  await expect(change).toHaveAttribute('aria-expanded', 'false')
  await expect(root.getByText(/first day of each billing period/)).toBeVisible()
  // The indicator is decorative and mirrors aria-expanded: minus when open.
  await expect(charge.locator('svg')).toHaveAttribute('aria-hidden', 'true')
  await expect.poll(() => transform(charge)).toBe('matrix(1, 0, 0, 0, 0, 0)')
  await expect.poll(() => transform(change)).toBe('none')

  await charge.focus()
  await page.keyboard.press('ArrowDown')
  await expect(change).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(change).toHaveAttribute('aria-expanded', 'true')
  await expect(charge).toHaveAttribute('aria-expanded', 'false')
  await expect(root.getByText(/Upgrades apply at once/)).toBeVisible()
  await expect.poll(() => transform(change)).toBe('matrix(1, 0, 0, 0, 0, 0)')
  await expect.poll(() => transform(charge)).toBe('none')

  await page.keyboard.press('End')
  await expect(refunds).toBeFocused()
  await page.keyboard.press('Home')
  await expect(charge).toBeFocused()

  // Collapsible single mode lets the open answer close again.
  await change.focus()
  await page.keyboard.press('Space')
  await expect(change).toHaveAttribute('aria-expanded', 'false')
  await expect(change).toBeFocused()
  for (const trigger of [charge, change, refunds])
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
}

/** The table opens in flow and receives native hidden after the close motion. */
async function walkShipment(page: Page, root: Locator) {
  const trigger = root.getByRole('button', { name: 'Show scan history' })
  const panel = root.locator('.ghost-collapsible-content')
  const table = root.getByRole('table')
  const delivery = root.getByText('Delivery window: today, 2–6 PM.')

  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toHaveAttribute('hidden', '')
  const closedTop = (await delivery.boundingBox())?.y ?? 0

  await trigger.focus()
  await page.keyboard.press('Enter')
  const open = root.getByRole('button', { name: 'Hide scan history' })
  await expect(open).toBeFocused()
  await expect(open).toHaveAttribute('aria-expanded', 'true')
  await expect(table).toBeVisible()
  await expect(table.getByRole('row')).toHaveCount(5)
  // In flow: the content after the disclosure moves down instead of being covered.
  await expect
    .poll(async () => (await delivery.boundingBox())?.y ?? 0)
    .toBeGreaterThan(closedTop)

  await page.keyboard.press('Enter')
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toHaveAttribute('data-state', 'closed')
  // `hidden` lands when the close transition ends; toBeHidden retries until then.
  await expect(panel).toBeHidden()
  await expect(panel).toHaveAttribute('hidden', '')
}

const guides: Guide[] = [
  {
    slug: 'button',
    id: REFRESH_ID,
    order: [
      ['button/action-bar', 'themed'],
      [REFRESH_ID, 'themed'],
      ['button/loading', 'themed'],
      ['button/icon-only', 'themed'],
      ['button/marked-parts', 'themed'],
      ['button/themed', 'themed'],
      ['button/basic', 'headless'],
      ['button/headless-loading', 'headless'],
      ['button/composable', 'headless'],
      ['button/ref', 'headless'],
    ],
    headless: [
      'button/basic',
      'button/headless-loading',
      'button/composable',
      'button/ref',
    ],
    anchors: [
      'action-area',
      'refresh-and-retry',
      'loading-and-disabled-actions',
      'icon-only-actions',
      'icons-and-loading-mark',
      'themed-use',
      'state-matrix',
      'accessibility-and-environment-behavior',
      'advanced-headless-composition',
      'basic-use',
      'headless-loading',
      'composable',
      'component-refs',
      'styling',
      'api',
    ],
    walk: walkRefresh,
  },
  {
    slug: 'accordion',
    id: BILLING_ID,
    order: [
      ['accordion/deployment-faq', 'themed'],
      [BILLING_ID, 'themed'],
      ['accordion/themed', 'themed'],
      ['accordion/basic', 'headless'],
    ],
    headless: ['accordion/basic'],
    anchors: [
      'release-policy',
      'single-expansion',
      'multiple-expansion',
      'accessibility',
      'advanced-headless-composition',
      'basic-use',
      'api',
      'specification',
    ],
    walk: walkBilling,
  },
  {
    slug: 'collapsible',
    id: SHIPMENT_ID,
    order: [
      ['collapsible/release-notes', 'themed'],
      [SHIPMENT_ID, 'themed'],
      ['collapsible/build-output', 'themed'],
      ['collapsible/themed', 'themed'],
      ['collapsible/basic', 'headless'],
    ],
    headless: ['collapsible/basic'],
    anchors: [
      'release-verification-log',
      'in-flow-details',
      'plain-variant',
      'themed-use',
      'accessibility',
      'advanced-headless-composition',
      'basic-use',
      'api',
      'specification',
    ],
    walk: walkShipment,
  },
]

function previewOf(page: Page, id: string): Locator {
  return page.locator(
    `[data-example-id="${id}"] [data-testid="ghost-example-preview"]`,
  )
}

test.describe('docs Button, Accordion and Collapsible guides', () => {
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
        test(`${guide.id} works from the keyboard in ${mode} mode at ${String(width)}px`, async ({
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
            // Static pages hydrate after load; key presses before that are lost.
            await page.waitForFunction(() =>
              Boolean(
                (
                  document.querySelector('#app') as {
                    __vue_app__?: unknown
                  } | null
                )?.__vue_app__,
              ),
            )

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

  test('the source disclosures teach the themed controls they render', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      const expectations = [
        {
          slug: 'button',
          id: REFRESH_ID,
          text: [':loading="result === \'pending\'"', 'role="status"'],
        },
        {
          slug: 'accordion',
          id: BILLING_ID,
          text: ['collapsible', 'aria-hidden="true"', "[aria-expanded='true']"],
        },
        {
          slug: 'collapsible',
          id: SHIPMENT_ID,
          text: ['v-model:open="open"', 'role="region"'],
        },
      ]
      for (const { slug, id, text } of expectations) {
        await page.goto(`${docs.url}/components/${slug}.html`)
        await openExampleSource(page, id)
        const source = exampleSourceBlock(page, id)
        await expect(source).toBeVisible()
        await expect(source).toContainText("from '@ghostvue/themes'")
        await expect(source).not.toContainText('@ghostvue/vue')
        for (const snippet of text) await expect(source).toContainText(snippet)
      }
    } finally {
      await docs.close()
    }
  })
})
