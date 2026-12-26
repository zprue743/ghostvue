import { readFileSync } from 'node:fs'

import { expect, test, type Locator, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The Avatar, Badge, Card and Separator guides keep their themed leads and use
 * them to teach fallback content, status text, card actions and decorative
 * versus semantic rules (#458). Headless examples move under "Advanced:
 * headless composition", composables are linked to their reference pages, and
 * the old section anchors still resolve. Each lead is walked in the built
 * guide at phone and desktop widths in both color modes and in the standalone
 * playground host.
 */

const ROSTER_ID = 'avatar/team-roster'
const CHANNELS_ID = 'badge/release-channels'
const SUMMARY_ID = 'card/project-summary'
const HEADER_ID = 'separator/release-header'

interface Guide {
  slug: string
  id: string
  order: [string, 'themed' | 'headless'][]
  anchors: string[]
  reference: string
  walk: (page: Page, root: Locator) => Promise<void>
  source: string[]
}

/** Loaded photo, failed photo, no photo, and slot fallback. */
async function walkRoster(_page: Page, root: Locator) {
  const rows = root.getByRole('listitem')
  await expect(rows).toHaveCount(4)
  await expect(root.getByText('4 members')).toBeVisible()
  const avatar = (index: number) => rows.nth(index).locator('.ghost-avatar')

  // Ada's photo loads and replaces the initials; the visible name names her.
  await expect(avatar(0)).toHaveAttribute('data-state', 'loaded')
  await expect(avatar(0).locator('img')).toHaveAttribute('alt', '')
  await expect(avatar(0).locator('[data-part="fallback"]')).toHaveCount(0)

  // Grace's photo fails, so her initials stay.
  await expect(avatar(1)).toHaveAttribute('data-state', 'error')
  await expect(avatar(1).locator('img')).toHaveCount(0)
  await expect(avatar(1).locator('[data-part="fallback"]')).toHaveText('GH')

  // Alan has no photo: initials from the first paint and no state hook.
  await expect(avatar(2)).not.toHaveAttribute('data-state')
  await expect(avatar(2).locator('[data-part="fallback"]')).toHaveText('AT')

  // The printed name labels each member, so the avatars, including their
  // fallback initials, stay out of the accessibility tree.
  for (let index = 0; index < 3; index += 1) {
    await expect(
      avatar(index).locator('xpath=ancestor-or-self::*[@aria-hidden="true"]'),
    ).toHaveCount(1)
  }
  expect(await rows.nth(1).ariaSnapshot()).not.toContain('GH')
  expect(await rows.nth(2).ariaSnapshot()).not.toContain('AT')

  // The bot's icon is decorative; its name is the text beside it.
  const bot = avatar(3).locator('[data-part="fallback"]')
  await expect(bot.locator('svg')).toHaveAttribute('aria-hidden', 'true')
  await expect(bot).toHaveText('')
  await expect(rows.nth(3)).toContainText('Release bot')
  for (let index = 0; index < 4; index += 1) {
    await expect(avatar(index)).toBeVisible()
  }
}

/** Status words carry the meaning; tone and variant only add emphasis. */
async function walkChannels(page: Page, root: Locator) {
  const rows = root.getByRole('listitem')
  await expect(rows).toHaveCount(3)
  const badges = rows.locator('.ghost-badge')
  await expect(badges).toHaveText(['Recommended', 'Preview', 'Deprecated'])
  await expect(badges.nth(2)).toHaveAttribute('data-tone', 'danger')
  // Badges are phrasing content: no role and no tab stop.
  for (const badge of await badges.all()) {
    await expect(badge).not.toHaveAttribute('role')
    await expect(badge).not.toHaveAttribute('tabindex')
  }
  await expect(rows.nth(2)).toContainText('v2.13.4-lts')
  await expect(rows.nth(2)).toContainText('Deprecated')

  // A badge is as wide as its label, even where the row stacks it under the
  // notes and it could stretch across the card.
  for (const badge of await badges.all()) {
    const slack = await badge.evaluate((element) => {
      const label = document.createRange()
      label.selectNodeContents(element)
      const style = getComputedStyle(element)
      const chrome =
        Number.parseFloat(style.paddingInlineStart) +
        Number.parseFloat(style.paddingInlineEnd) +
        Number.parseFloat(style.borderInlineStartWidth) +
        Number.parseFloat(style.borderInlineEndWidth)
      return (
        element.getBoundingClientRect().width -
        label.getBoundingClientRect().width -
        chrome
      )
    })
    expect(Math.abs(slack)).toBeLessThanOrEqual(1)
  }

  // With color overridden by forced colors, the words are still there.
  await page.emulateMedia({ forcedColors: 'active' })
  await expect(badges).toHaveText(['Recommended', 'Preview', 'Deprecated'])
  for (const badge of await badges.all()) {
    await expect(badge).toBeVisible()
  }
  await page.emulateMedia({ forcedColors: 'none' })
}

async function currentHash(page: Page) {
  return page.evaluate(() => window.location.hash)
}

/** In-place action, footer link, and whole-card link navigation. */
async function walkSummary(page: Page, root: Locator) {
  const logs = root.getByRole('link', { name: 'View logs' })
  const deploy = root.getByRole('button', { name: 'Deploy' })
  const runbook = root.getByRole('link', { name: /^Deployment runbook/ })
  const status = root.getByRole('status')

  // The action card stays a static article with its own controls.
  await expect(root.locator('article.ghost-card')).toHaveCount(1)
  await expect(status).toHaveText('')
  await expect(runbook.locator('a, button, input, [tabindex]')).toHaveCount(0)

  await logs.focus()
  await page.keyboard.press('Tab')
  await expect(deploy).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Deploy #49 queued for us-west-2.')
  await expect(deploy).toBeFocused()
  await page.keyboard.press('Space')
  await expect(status).toHaveText('Deploy #50 queued for us-west-2.')
  await page.keyboard.press('Tab')
  await expect(runbook).toBeFocused()

  await page.keyboard.press('Enter')
  await expect.poll(() => currentHash(page)).toBe('#deployment-guide')
  await logs.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => currentHash(page)).toBe('#northwind-web-logs')
}

/** Decorative metadata rules, a semantic hr, and a semantic group rule. */
async function walkHeader(page: Page, root: Locator) {
  const rules = root.locator('.ghost-separator')
  await expect(rules).toHaveCount(4)

  const decorative = root.locator('.ghost-separator[role="none"]')
  await expect(decorative).toHaveCount(2)
  for (const rule of await decorative.all()) {
    await expect(rule).not.toHaveAttribute('aria-orientation')
    await expect(rule).toHaveAttribute('data-orientation', 'vertical')
    // Decorative rules stay in the layout.
    const box = await rule.boundingBox()
    expect(box?.height ?? 0).toBeGreaterThan(0)
  }
  // Only the two metadata rules are decorative.
  await expect(
    root.locator('.separator-showcase__meta [role="none"]'),
  ).toHaveCount(2)

  const hr = root.locator('hr.ghost-separator')
  await expect(hr).toHaveCount(1)
  await expect(hr).not.toHaveAttribute('role')
  await expect(hr).toBeVisible()

  // The card body's gap keeps the rule clear of the metadata above and the
  // action buttons below, whether the actions share one row or wrap (#509).
  const spacing = await root.evaluate((element) => {
    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    )
    const min =
      Number.parseFloat(
        getComputedStyle(element).getPropertyValue('--ghost-space-gap-sm'),
      ) * rem
    const rule = element.querySelector('hr.ghost-separator')
    const meta = element.querySelector('.separator-showcase__meta')
    const buttons = [...element.querySelectorAll('button')]
    if (!rule || !meta || buttons.length === 0) return null
    const ruleBox = rule.getBoundingClientRect()
    return {
      min,
      above: ruleBox.top - meta.getBoundingClientRect().bottom,
      below:
        Math.min(...buttons.map((b) => b.getBoundingClientRect().top)) -
        ruleBox.bottom,
    }
  })
  expect(spacing?.min ?? 0).toBeGreaterThan(0)
  expect(spacing?.above ?? 0).toBeGreaterThanOrEqual(spacing?.min ?? 1)
  expect(spacing?.below ?? 0).toBeGreaterThanOrEqual(spacing?.min ?? 1)

  // The rule between the action groups keeps separator semantics.
  const groupRule = root.locator(
    '.separator-showcase__actions > .ghost-separator',
  )
  await expect(groupRule).toHaveAttribute('role', 'separator')
  await expect(groupRule).toHaveAttribute('aria-orientation', 'vertical')
  // The example hides the group rule until its container reaches 28rem, when
  // the action groups sit on one row. Only the wide cases assert that it is
  // shown and exposed, so the narrow layout is not locked to either state.
  const wide = (page.viewportSize()?.width ?? 0) >= 1024
  if (wide) {
    await expect(groupRule).toBeVisible()
    await expect(root.getByRole('separator')).toHaveCount(2)
  }
}

const guides: Guide[] = [
  {
    slug: 'avatar',
    id: ROSTER_ID,
    order: [
      [ROSTER_ID, 'themed'],
      ['avatar/presence', 'themed'],
      ['avatar/themed', 'themed'],
      ['avatar/basic', 'headless'],
      ['avatar/image', 'headless'],
      ['avatar/fallback', 'headless'],
    ],
    anchors: [
      'team-roster',
      'initials',
      'loaded-image',
      'custom-fallback',
      'themed-use',
      'composable',
      'styling',
      'api',
      'accessibility',
      'ssr',
      'when-not-to-use-it',
    ],
    reference: '/reference/vue/ghost-avatar',
    walk: walkRoster,
    source: ['#fallback', 'alt=""', '/avatars/grace-hopper.jpg'],
  },
  {
    slug: 'badge',
    id: CHANNELS_ID,
    order: [
      [CHANNELS_ID, 'themed'],
      ['badge/themed', 'themed'],
      ['badge/corner', 'themed'],
      ['badge/icon', 'themed'],
      ['badge/table', 'themed'],
      ['badge/basic', 'headless'],
    ],
    anchors: [
      'release-channels',
      'basic-use',
      'themed-use',
      'icons',
      'table-cells-counts-and-filters',
      'when-not-to-use-it',
      'styling',
      'accessibility-and-environment-behavior',
      'composable',
      'api',
    ],
    reference: '/reference/vue/ghost-badge',
    walk: walkChannels,
    source: ['{{ channel.label }}', ':tone="channel.tone"'],
  },
  {
    slug: 'card',
    id: SUMMARY_ID,
    order: [
      [SUMMARY_ID, 'themed'],
      ['card/themed', 'themed'],
      ['card/basic', 'headless'],
      ['card/actions', 'headless'],
      ['card/link', 'headless'],
      ['card/interactive', 'headless'],
    ],
    anchors: [
      'project-summary-cards',
      'basic-use',
      'actions-in-the-footer',
      'clickable-navigational-card',
      'accessible-patterns',
      'ambient-spotlight',
      'themed-use',
      'composable',
      'accessibility',
      'api',
    ],
    reference: '/reference/vue/ghost-card',
    walk: walkSummary,
    source: [
      'role="status"',
      'appearance="button"',
      '@click="deploy"',
      'as="a" href="#deployment-guide"',
    ],
  },
  {
    slug: 'separator',
    id: HEADER_ID,
    order: [
      [HEADER_ID, 'themed'],
      ['separator/themed', 'themed'],
      ['separator/basic', 'headless'],
      ['separator/vertical', 'headless'],
      ['separator/decorative', 'headless'],
      ['separator/list', 'headless'],
    ],
    anchors: [
      'release-metadata-and-action-groups',
      'basic-use',
      'vertical-grouping',
      'decorative-lines',
      'lists-and-menus',
      'themed-use',
      'composable',
      'styling',
      'accessibility-and-environment-behavior',
      'api',
    ],
    reference: '/reference/vue/ghost-separator',
    walk: walkHeader,
    source: [
      'orientation="vertical" decorative',
      'class="separator-showcase__group-rule"',
    ],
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

test.describe('docs Avatar, Badge, Card and Separator guides', () => {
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

        // Every headless preview sits after the Advanced heading.
        const headless = guide.order
          .filter(([, layer]) => layer === 'headless')
          .map(([id]) => id)
        const afterAdvanced = await page.evaluate((list) => {
          const advanced = document.getElementById(
            'advanced-headless-composition',
          )
          return list.map((id) => {
            const example = document.querySelector(`[data-example-id="${id}"]`)
            return Boolean(
              advanced &&
              example &&
              advanced.compareDocumentPosition(example) &
                Node.DOCUMENT_POSITION_FOLLOWING,
            )
          })
        }, headless)
        expect(afterAdvanced).toEqual(headless.map(() => true))

        for (const anchor of [
          ...guide.anchors,
          'advanced-headless-composition',
        ]) {
          await expect(
            page.locator(`.vp-doc [id="${anchor}"]`),
            anchor,
          ).toHaveCount(1)
        }

        // The composable is linked to its reference page, which renders it.
        await expect(
          page.locator(`.vp-doc a[href^="${guide.reference}"]`),
        ).toHaveCount(1)
        await page.goto(`${docs.url}${guide.reference}.html`)
        await expect(
          page.locator(`[data-example-id="${guide.slug}/composable"]`),
        ).toHaveCount(1)
      } finally {
        await docs.close()
      }
    })

    for (const mode of ['light', 'dark'] as const) {
      for (const { width, height } of [
        { width: 320, height: 800 },
        { width: 1280, height: 900 },
      ]) {
        test(`${guide.id} teaches its themed parts in ${mode} mode at ${String(width)}px`, async ({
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

    test(`the ${guide.id} source disclosure and copy teach the rendered demo`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.goto(`${docs.url}/components/${guide.slug}.html`)
        await openExampleSource(page, guide.id)
        const source = exampleSourceBlock(page, guide.id)
        await expect(source).toBeVisible()
        await expect(source).toContainText("from '@ghostvue/themes'")
        await expect(source).not.toContainText("from '@ghostvue/vue'")
        for (const snippet of guide.source) {
          await expect(source).toContainText(snippet)
        }

        await page
          .locator(`[data-example-id="${guide.id}"]`)
          .getByRole('button', { name: /Copy .* source/ })
          .click()
        const file = readFileSync(`examples/${guide.id}.vue`, 'utf8')
        await expect
          .poll(() =>
            page.evaluate(async () =>
              (await navigator.clipboard.readText()).replaceAll('\r\n', '\n'),
            ),
          )
          .toBe(file.replaceAll('\r\n', '\n'))
      } finally {
        await docs.close()
      }
    })
  }
})
