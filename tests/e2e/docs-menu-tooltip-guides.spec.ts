import { expect, type Locator, type Page } from '@playwright/test'

import { playgroundTest as test } from '../support/playground'
import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

/*
 * The DropdownMenu, ContextMenu, Menubar, and Tooltip guides keep their
 * ordinary reading path on `@ghostvue/themes` (#456). Each menu scenario is
 * opened from the keyboard, runs a single-level command with a visible
 * outcome, and lands focus where the guide says. The themed Tooltip reveals on
 * keyboard focus after its delay and hides on Escape and on focus leaving.
 * Headless samples sit under "Advanced: headless composition". Every scenario
 * runs in the built guide at phone and desktop widths in light and dark, and
 * again in the standalone playground host.
 */

type Mode = 'light' | 'dark'
type Scenario = (page: Page, root: Locator) => Promise<void>

/** The live preview of one example; the source disclosure repeats text. */
function previewOf(page: Page, id: string): Locator {
  return page.locator(
    `[data-example-id="${id}"] [data-testid="ghost-example-preview"]`,
  )
}

/** Static pages hydrate after load: retry the opening key until it lands. */
async function openWithKey(
  trigger: Locator,
  key: string,
  overlay: Locator,
): Promise<void> {
  await expect(async () => {
    if (await overlay.isVisible()) return
    await trigger.focus()
    await trigger.press(key)
    await expect(overlay).toBeVisible({ timeout: 500 })
  }).toPass()
}

/** dropdown-menu/themed: toggle a view option, then run Reset view. */
const viewOptions: Scenario = async (page, root) => {
  const trigger = root.getByRole('button', { name: 'View', exact: true })
  const menu = page.getByRole('menu')
  const summary = root.locator('.inbox-bar__meta')
  await openWithKey(trigger, 'Enter', menu)
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')

  const unread = menu.getByRole('menuitemcheckbox', { name: 'Unread on top' })
  await expect(unread).toBeFocused()
  await page.keyboard.press('Space')
  await expect(unread).toHaveAttribute('aria-checked', 'false')
  await expect(menu).toBeVisible()
  await expect(summary).toHaveText('Newest first · previews on')

  await page.keyboard.press('End')
  await expect(menu.getByRole('menuitem', { name: 'Reset view' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveCount(0)
  await expect(summary).toHaveText('Newest first · unread on top · previews on')
  await expect(trigger).toBeFocused()
}

/** context-menu/themed: Shift+F10 on a row, then Duplicate. */
const fileActions: Scenario = async (page, root) => {
  const rows = root.getByTestId('context-themed-trigger')
  const source = rows.first()
  const menu = page.getByRole('menu', {
    name: 'Actions for Q3 launch brief.md',
  })
  await expect(rows).toHaveCount(3)
  await openWithKey(source, 'Shift+F10', menu)
  await expect(menu.getByRole('menuitem', { name: 'Open with' })).toBeFocused()

  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('menuitem', { name: 'Duplicate' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveCount(0)
  await expect(rows).toHaveCount(4)
  await expect(rows.nth(1)).toContainText('Q3 launch brief copy.md')
  await expect(root.getByRole('status')).toHaveText(
    'Duplicated "Q3 launch brief.md" as "Q3 launch brief copy.md".',
  )
  await expect(source).toBeFocused()
}

/** menubar/themed: File → New draft, then File → Duplicate. */
const editorCommands: Scenario = async (page, root) => {
  const file = root.getByRole('menuitem', { name: 'File', exact: true })
  const menu = page.getByRole('menu', { name: 'File' })
  const documentName = root.locator('.editor-shell__doc')
  const status = root.getByRole('status')
  await expect(documentName).toHaveText('release-notes.md')

  await openWithKey(file, 'ArrowDown', menu)
  await expect(menu.getByRole('menuitem', { name: 'New draft' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveCount(0)
  await expect(documentName).toHaveText('Untitled draft.md')
  await expect(status).toContainText('Created new draft')
  await expect(file).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(menu.getByRole('menuitem', { name: 'New draft' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('menuitem', { name: 'Duplicate' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveCount(0)
  await expect(documentName).toHaveText('Untitled draft copy.md')
  await expect(status).toContainText('Duplicated Untitled draft.md')
  await expect(file).toBeFocused()
}

/**
 * Focus a trigger from script and measure how long its tooltip takes to
 * appear, so the check reads the real open delay instead of a fixed sleep.
 */
async function revealDelay(trigger: Locator, text: string): Promise<number> {
  return trigger.evaluate(
    (element, tipText) =>
      new Promise<number>((resolve, reject) => {
        if (!(element instanceof HTMLElement)) {
          reject(new Error('trigger is not an HTMLElement'))
          return
        }
        const start = performance.now()
        element.focus()
        const poll = (): void => {
          const tip = [...document.querySelectorAll('[role="tooltip"]')].find(
            (node) => node.textContent.includes(tipText),
          )
          if (tip && getComputedStyle(tip).visibility === 'visible') {
            resolve(performance.now() - start)
          } else if (performance.now() - start > 3000) {
            reject(new Error(`tooltip "${tipText}" never appeared`))
          } else {
            requestAnimationFrame(poll)
          }
        }
        poll()
      }),
    text,
  )
}

/** tooltip/themed: keyboard reveal after the delay, Escape, and Tab away. */
const dashboardTips: Scenario = async (page, root) => {
  const copy = root.getByRole('button', { name: 'Copy SHA' })
  const rebuild = root.getByRole('button', { name: 'Rebuild' })
  const help = root.getByRole('button', { name: 'Explain Latency p95' })
  const tip = (text: string): Locator =>
    page.getByRole('tooltip').filter({ hasText: text })
  const copyTip = tip('Copy deployment commit')

  // Wait for hydration: focus until the first tip opens, then reset.
  await expect(async () => {
    await copy.blur()
    await copy.focus()
    await expect(copyTip).toBeVisible({ timeout: 1000 })
  }).toPass()
  await page.keyboard.press('Escape')
  await expect(copyTip).toHaveCount(0)
  await expect(copy).toBeFocused()
  await copy.blur()
  await expect(copyTip).toHaveCount(0)

  // Keyboard focus waits the provider's full 300 ms delay.
  expect(await revealDelay(copy, 'Copy deployment commit')).toBeGreaterThan(250)
  const tipId = await copyTip.getAttribute('id')
  expect(tipId).toBeTruthy()
  await expect(copy).toHaveAttribute(
    'aria-describedby',
    new RegExp(`(^| )${tipId ?? ''}( |$)`),
  )

  // The tip never takes focus: Enter still runs the action.
  await page.keyboard.press('Enter')
  await expect(root.getByRole('status')).toHaveText(
    'Copied commit SHA 8c41f2a.',
  )
  await expect(copy).toBeFocused()

  // Tab onward: the next tip replaces the one whose trigger lost focus.
  await page.keyboard.press('Tab')
  await expect(rebuild).toBeFocused()
  await expect(tip('Re-run build')).toBeVisible()
  await expect(copyTip).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(help).toBeFocused()
  const helpTip = tip('95th percentile')
  await expect(helpTip).toBeVisible()
  await expect(tip('Re-run build')).toHaveCount(0)

  // Escape hides the tip and leaves focus on its trigger.
  await page.keyboard.press('Escape')
  await expect(helpTip).toHaveCount(0)
  await expect(help).toBeFocused()
  await expect(help).not.toHaveAttribute('aria-describedby', /.+/)
}

interface Guide {
  slug: string
  /** Example ids and layers in page order. */
  order: readonly (readonly [string, 'themed' | 'headless'])[]
  /** The changed themed examples and the scenario each one must pass. */
  scenarios: readonly (readonly [string, Scenario])[]
  /** Anchors that must still resolve on the page. */
  anchors: readonly string[]
  /** Text the lead's source disclosure must teach. */
  source: readonly string[]
}

const guides: readonly Guide[] = [
  {
    slug: 'dropdown-menu',
    order: [
      ['dropdown-menu/record-actions', 'themed'],
      ['dropdown-menu/nested-export', 'themed'],
      ['dropdown-menu/themed', 'themed'],
      ['dropdown-menu/basic', 'headless'],
    ],
    scenarios: [['dropdown-menu/themed', viewOptions]],
    anchors: [
      'record-actions',
      'nested-actions',
      'themed-use',
      'advanced-headless-composition',
      'basic-use',
      'api',
      'accessibility',
    ],
    source: ["} from '@ghostvue/themes'", '@select="resetView"'],
  },
  {
    slug: 'context-menu',
    order: [
      ['context-menu/themed', 'themed'],
      ['context-menu/basic', 'headless'],
    ],
    scenarios: [['context-menu/themed', fileActions]],
    anchors: [
      'file-actions',
      'nested-commands',
      'advanced-headless-composition',
      'basic-use',
      'api',
    ],
    source: [
      "} from '@ghostvue/themes'",
      '@select="duplicateFile(file)"',
      'files.value.splice',
    ],
  },
  {
    slug: 'menubar',
    order: [
      ['menubar/themed', 'themed'],
      ['menubar/basic', 'headless'],
    ],
    scenarios: [['menubar/themed', editorCommands]],
    anchors: [
      'editor-commands',
      'nested-commands',
      'advanced-headless-composition',
      'basic-use',
      'api',
    ],
    source: [
      "} from '@ghostvue/themes'",
      '@select="newDraft"',
      '{{ documentName }}',
    ],
  },
  {
    slug: 'tooltip',
    order: [
      ['tooltip/themed', 'themed'],
      ['tooltip/shared', 'themed'],
      ['tooltip/basic', 'headless'],
      ['tooltip-provider/skip-delay', 'headless'],
    ],
    scenarios: [['tooltip/themed', dashboardTips]],
    anchors: [
      'dashboard-actions',
      'shared-provider-and-skip-delay',
      'shared',
      'advanced-headless-composition',
      'basic-use',
      'api',
      'accessibility',
    ],
    source: [
      "} from '@ghostvue/themes'",
      ':delay-duration="300" :skip-delay-duration="250"',
      'Keyboard focus always waits the full delay.',
    ],
  },
]

async function openGuide(page: Page, url: string, slug: string, mode: Mode) {
  await page.goto(`${url}/components/${slug}.html?appearance=${mode}`)
  await expect(page.locator('html')).toHaveAttribute('data-ghost-mode', mode)
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const mode = new URL(location.href).searchParams.get('appearance')
    if (mode) localStorage.setItem('vitepress-theme-appearance', mode)
  })
})

for (const guide of guides) {
  test.describe(`docs ${guide.slug} guide`, () => {
    test('leads with themed examples and keeps headless samples under Advanced', async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await openGuide(page, docs.url, guide.slug, 'light')
        const order = await page
          .locator('.vp-doc [data-example-id]')
          .evaluateAll((elements) =>
            elements.map((element) => [
              element.getAttribute('data-example-id'),
              element.getAttribute('data-example-layer'),
            ]),
          )
        expect(order).toEqual(guide.order.map(([id, layer]) => [id, layer]))

        const placement = await page.evaluate(
          (examples) => {
            const advanced = document.getElementById(
              'advanced-headless-composition',
            )
            return examples.map(([id, layer]) => {
              const example = document.querySelector(
                `[data-example-id="${id}"]`,
              )
              const after = Boolean(
                advanced &&
                example &&
                advanced.compareDocumentPosition(example) &
                  Node.DOCUMENT_POSITION_FOLLOWING,
              )
              return after === (layer === 'headless')
            })
          },
          guide.order.map(([id, layer]) => [id, layer] as const),
        )
        expect(placement.every(Boolean)).toBe(true)

        // The intro links the advanced section, so headless use stays findable.
        await expect(
          page
            .locator('.vp-doc a[href="#advanced-headless-composition"]')
            .first(),
        ).toBeVisible()
        for (const anchor of guide.anchors) {
          await expect(page.locator(`.vp-doc [id="${anchor}"]`)).toHaveCount(1)
        }

        const [leadId] = guide.scenarios[0] ?? []
        if (leadId === undefined) throw new Error('guide has no scenario')
        await openExampleSource(page, leadId)
        const source = exampleSourceBlock(page, leadId)
        for (const text of guide.source) {
          await expect(source).toContainText(text)
        }
      } finally {
        await docs.close()
      }
    })

    for (const mode of ['light', 'dark'] as const) {
      for (const width of [390, 1280]) {
        test(`runs the themed keyboard path in ${mode} mode at ${String(width)}px`, async ({
          page,
        }) => {
          const docs = await startStaticServer('apps/docs/.vitepress/dist')
          try {
            await page.setViewportSize({ width, height: 900 })
            await openGuide(page, docs.url, guide.slug, mode)
            for (const [id, scenario] of guide.scenarios) {
              const root = previewOf(page, id)
              await root.scrollIntoViewIfNeeded()
              const closed = await new AxeBuilder({ page })
                .include(`[data-example-id="${id}"]`)
                .analyze()
              expect(closed.violations).toEqual([])
              await scenario(page, root)
            }
            const overflow = await page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            )
            expect(overflow).toBeLessThanOrEqual(1)
          } finally {
            await docs.close()
          }
        })
      }
    }

    test('runs the same themed keyboard path in the standalone playground', async ({
      page,
      playgroundUrl,
    }) => {
      for (const mode of ['light', 'dark'] as const) {
        for (const [id, scenario] of guide.scenarios) {
          await page.goto(
            `${playgroundUrl}/examples.html?id=${encodeURIComponent(id)}&mode=${mode}`,
          )
          await scenario(page, page.getByTestId('ghost-example-preview'))
        }
      }
    })
  })
}
