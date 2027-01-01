import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * A themed list, menu, picker or popover that is too long for its side ends 8px before
 * the window edge, so it does not look cut off. The recipes take the 8px from
 * the published height, which still reaches the edge. The fixture pages belong
 * to select-overflow.spec.ts, menu-overflow.spec.ts and popover-overflow.spec.ts.
 */

const GAP = 8

test.use({ viewport: { width: 390, height: 320 } })

interface Surface {
  name: string
  /** A fixture page with its query, */
  path?: string
  /** or an example. */
  example?: GhostExampleId
  trigger: (page: Page) => Locator
  open: (trigger: Locator) => Promise<void>
  content: string
  /** The option the list must open on. */
  chosen?: string
  /** A lower window, for a surface that fits in 320px. */
  height?: number
}

const fixture = (page: Page) => page.getByTestId('overflow-trigger')
const click = (trigger: Locator) => trigger.click()
const FIXTURE_CONTENT = '[data-testid="overflow-content"]'

const surfaces: Surface[] = [
  {
    name: 'select',
    path: '/select-overflow.html?top=0',
    trigger: fixture,
    open: click,
    content: FIXTURE_CONTENT,
    chosen: 'Option 40',
  },
  ...['combobox', 'dropdown', 'menubar', 'context'].map((kind) => ({
    name: kind,
    path: `/menu-overflow.html?top=0&kind=${kind}`,
    trigger: fixture,
    open: (trigger: Locator) =>
      trigger.click({ button: kind === 'context' ? 'right' : 'left' }),
    content: FIXTURE_CONTENT,
  })),
  ...['popover', 'hover-card', 'color'].map((kind) => ({
    name: kind,
    path: `/popover-overflow.html?top=0&kind=${kind}`,
    trigger:
      kind === 'color'
        ? (page: Page) => page.locator('.ghost-color-picker-trigger')
        : fixture,
    open: (trigger: Locator) =>
      kind === 'hover-card' ? trigger.hover() : trigger.click(),
    content: FIXTURE_CONTENT,
    // The color panel fits in 320px.
    height: kind === 'color' ? 260 : 320,
  })),
  {
    name: 'mention',
    example: 'mention/comment-box',
    trigger: (page) => page.getByRole('textbox', { name: 'Comment' }),
    open: (field) => field.pressSequentially('@'),
    content: '.ghost-mention-content',
  },
  {
    name: 'tree select',
    example: 'tree-select/category-field',
    trigger: (page) => page.getByRole('combobox', { name: 'Category' }),
    open: async (trigger) => {
      await trigger.press('Enter')
      await trigger.page().keyboard.press('ArrowDown')
      await trigger.page().keyboard.press('*')
    },
    content: '.ghost-tree-select-content',
  },
  {
    name: 'date picker',
    example: 'date-picker/themed',
    // The calendar opens at the input. The button is a line below it
    // here, so a real click would scroll the window.
    trigger: (page) => page.locator('.ghost-date-picker-input').first(),
    open: (input) =>
      input
        .page()
        .locator('.ghost-date-picker-trigger')
        .first()
        .dispatchEvent('click'),
    content: '.ghost-date-picker-content',
    height: 260,
  },
  {
    name: 'time picker',
    example: 'time-picker/basic',
    trigger: (page) => page.getByRole('combobox').first(),
    open: (input) => input.press('ArrowDown'),
    content: '.ghost-time-picker-content',
  },
]

/** Puts the trigger at the start or the end of the window. */
async function place(page: Page, trigger: Locator, side: 'top' | 'bottom') {
  await page.addStyleTag({
    content: `body { padding-block: 600px 1500px !important; }
      .select-overflow, .menu-overflow, .popover-overflow { padding-inline: 16px !important; }
      .ghost-mention-option { min-block-size: 60px !important; }`,
  })
  await trigger.evaluate((node, edge) => {
    const { top, bottom } = node.getBoundingClientRect()
    window.scrollBy(
      0,
      edge === 'bottom' ? top - 4 : bottom - window.innerHeight + 4,
    )
  }, side)
}

/** Where the surface is in the window, after its enter transition. */
async function measure(content: Locator) {
  return content.evaluate(async (node) => {
    await Promise.all(node.getAnimations().map(({ finished }) => finished))
    const { top, bottom } = node.getBoundingClientRect()
    return { above: top, below: window.innerHeight - bottom }
  })
}

/** The surface is inside the window and leaves the gap free. */
async function expectFree(content: Locator) {
  await expect(async () => {
    const { above, below } = await measure(content)
    expect(Math.min(above, below)).toBeGreaterThanOrEqual(-0.5)
    expect(above + below).toBeCloseTo(GAP, 0)
  }).toPass({ timeout: 5000 })
}

test.describe('long lists keep clear of the window edge', () => {
  for (const surface of surfaces) {
    for (const side of ['bottom', 'top'] as const) {
      test(`${surface.name} ${side === 'top' ? 'above' : 'below'} its trigger`, async ({
        page,
        playgroundUrl,
      }) => {
        const { example, height = 320, path } = surface
        await page.setViewportSize({ width: 390, height })
        if (example) await waitForExamplePreview(page, playgroundUrl, example)
        else await page.goto(new URL(path ?? '', playgroundUrl).href)
        const trigger = surface.trigger(page)
        await place(page, trigger, side)
        await surface.open(trigger)

        const content = page.locator(surface.content)
        await expect(content).toBeVisible()
        await expect(async () => {
          const { above, below } = await measure(content)
          const [near, far] = side === 'top' ? [below, above] : [above, below]
          expect(far).toBeCloseTo(GAP, 0)
          // The other end is at the trigger, not at the opposite edge.
          expect(near).toBeGreaterThan(far)
        }).toPass({ timeout: 5000 })
        if (surface.chosen) {
          await expect(
            content.getByRole('option', { name: surface.chosen, exact: true }),
          ).toBeInViewport({ ratio: 1 })
        }
      })
    }
  }

  test('a submenu beside its menu leaves 8px of the window free', async ({
    page,
    playgroundUrl,
  }) => {
    // It may shift along its menu, so its room is the whole window.
    await page.setViewportSize({ width: 1000, height: 320 })
    await page.goto(
      new URL('/menu-overflow.html?top=0&at=3&portal', playgroundUrl).href,
    )
    await fixture(page).click()
    await page.getByRole('menuitem', { name: 'More' }).click()
    const submenu = page.getByTestId('overflow-sub-content')
    await expect(submenu).toBeVisible()
    await expectFree(submenu)
  })

  test('a list and a menu that fit keep their full height', async ({
    page,
    playgroundUrl,
  }) => {
    for (const path of [
      '/select-overflow.html?top=0&count=5&selected=2',
      '/menu-overflow.html?top=0&count=5&kind=combobox',
      '/menu-overflow.html?top=0&count=5',
    ]) {
      await page.goto(new URL(path, playgroundUrl).href)
      await fixture(page).click()
      const content = page.locator(FIXTURE_CONTENT)
      await expect(content).toBeVisible()
      expect((await measure(content)).below, path).toBeGreaterThan(GAP)
      expect(
        await content.evaluate((node) => node.scrollHeight - node.clientHeight),
        path,
      ).toBe(0)
    }
  })
})
