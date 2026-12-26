import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'
import {
  expectAlignedSelection,
  expectEqualSegments,
  selectedSegmentGeometry,
} from './segmented-control-geometry'

/*
 * Control size parity for the themed controls that take `size`
 * (segmented control, toggle group, tab list, select trigger, combobox input
 * and trigger). The fixture page renders one start-aligned toolbar per density
 * and size, each holding a GhostButton and GhostInput beside those controls, so
 * they are measured at their own height. See the control size amendment in the
 * specs of the controls.
 */
const densities = ['compact', 'comfortable', 'spacious'] as const
const sizes = ['sm', 'md', 'lg'] as const

/** `control.size.<size>.min` per density, from the generated tokens. */
const minHeights = {
  compact: { sm: 28, md: 32, lg: 36 },
  comfortable: { sm: 32, md: 36, lg: 40 },
  spacious: { sm: 36, md: 40, lg: 44 },
} as const

const controls = [
  'segmented-control',
  'toggle-group',
  'tabs-list',
  'select-trigger',
  'combobox-input',
  'combobox-trigger',
] as const

type ToolbarHeights = Record<
  'button' | 'input' | (typeof controls)[number],
  number
>

/**
 * Border-box heights of each control in one toolbar. The tab list has no
 * track of its own, so its height is the tallest trigger's.
 */
async function toolbarHeights(
  page: Page,
  density: string,
  size: string,
): Promise<ToolbarHeights> {
  return page.getByTestId(`toolbar-${density}-${size}`).evaluate((toolbar) => {
    const heights: Record<string, number> = {}
    for (const element of toolbar.querySelectorAll<HTMLElement>(
      '[data-control]',
    )) {
      const name = element.dataset['control'] ?? ''
      const measured =
        name === 'tabs-list'
          ? [...element.querySelectorAll('[role="tab"]')]
          : [element]
      heights[name] = Math.max(
        ...measured.map((node) => node.getBoundingClientRect().height),
      )
    }
    return heights as ToolbarHeights
  })
}

async function expectParity(page: Page): Promise<void> {
  for (const density of densities) {
    for (const size of sizes) {
      const heights = await toolbarHeights(page, density, size)
      const name = `${density} ${size}`
      expect(heights.input, `${name} input`).toBeCloseTo(
        minHeights[density][size],
        1,
      )
      expect(
        Math.abs(heights.button - heights.input),
        `${name} button`,
      ).toBeLessThan(0.5)
      for (const control of controls) {
        expect(
          Math.abs(heights[control] - heights.input),
          `${name} ${control}`,
        ).toBeLessThan(0.5)
      }
    }
  }
}

async function gotoFixture(page: Page, playgroundUrl: string): Promise<void> {
  await page.goto(new URL('/control-sizes.html', playgroundUrl).href)
  await expect(page.getByTestId('toolbar-spacious-lg')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

test.describe('control sizes at device scale factor 1', () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  test.beforeEach(async ({ page, playgroundUrl }) => {
    await gotoFixture(page, playgroundUrl)
  })

  test('every control matches GhostInput and GhostButton at every size and density', async ({
    page,
  }) => {
    await expectParity(page)
    await expectNoAxeViolations(page)
  })

  test('sizes render data-size on the hook only for sm and lg', async ({
    page,
  }) => {
    for (const size of sizes) {
      const toolbar = page.getByTestId(`toolbar-comfortable-${size}`)
      for (const control of controls) {
        const hook = toolbar.locator(`[data-control="${control}"]`)
        if (size === 'md') {
          await expect(hook).not.toHaveAttribute('data-size')
        } else {
          await expect(hook).toHaveAttribute('data-size', size)
        }
        await expect(hook).not.toHaveAttribute('size')
      }
    }
    await expect(page.getByTestId('default-segmented')).not.toHaveAttribute(
      'data-size',
    )
  })

  test('small tracks in compact density keep a 24px-wide target inside the inset', async ({
    page,
  }) => {
    const toolbar = page.getByTestId('toolbar-compact-sm')
    for (const control of ['segmented-control', 'toggle-group'] as const) {
      const geometry = await toolbar
        .locator(`[data-control="${control}"]`)
        .evaluate((root) => {
          const style = getComputedStyle(root)
          const track = root.getBoundingClientRect()
          return {
            // Border plus padding: what lies between the track edge and an item.
            insetTop:
              parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop),
            insetBottom:
              parseFloat(style.borderBottomWidth) +
              parseFloat(style.paddingBottom),
            track: { top: track.top, bottom: track.bottom },
            items: [
              ...root.querySelectorAll<HTMLElement>('button, [role="radio"]'),
            ].map((item) => {
              const box = item.getBoundingClientRect()
              return { top: box.top, bottom: box.bottom, width: box.width }
            }),
          }
        })
      expect(geometry.items.length, control).toBeGreaterThan(1)
      for (const item of geometry.items) {
        expect(item.width, control).toBeGreaterThan(24)
        expect(
          Math.abs(item.top - geometry.track.top - geometry.insetTop),
          control,
        ).toBeLessThan(0.5)
        expect(
          Math.abs(geometry.track.bottom - item.bottom - geometry.insetBottom),
          control,
        ).toBeLessThan(0.5)
      }
    }
  })

  test('a wrapped small toggle group keeps every row a full step', async ({
    page,
  }) => {
    const group = page.getByTestId('wrapped-toggle-group')
    const rows = await group.evaluate((root) => {
      const style = getComputedStyle(root)
      const inset =
        parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop)
      const items = [...root.querySelectorAll('button')].map((item) =>
        item.getBoundingClientRect(),
      )
      return {
        // Compact `sm` control height less the inset and border on both sides.
        stepHeight: 28 - 2 * inset,
        tops: new Set(items.map((item) => Math.round(item.top))).size,
        heights: items.map((item) => item.height),
      }
    })
    expect(rows.tops).toBeGreaterThan(1)
    for (const height of rows.heights) {
      expect(height).toBeGreaterThanOrEqual(rows.stepHeight - 0.5)
    }
  })

  test('the indicator matches the selected segment at sm and lg', async ({
    page,
  }) => {
    for (const size of ['sm', 'lg'] as const) {
      const control = page.getByTestId(`unequal-${size}`)
      await expectEqualSegments(control, `unequal ${size}`)
      expectAlignedSelection(
        await selectedSegmentGeometry(control),
        `unequal ${size}`,
      )
    }
  })

  test('a small vertical tab list gives every trigger the small height', async ({
    page,
  }) => {
    const triggers = page.getByTestId('vertical-tabs').getByRole('tab')
    await expect(triggers).toHaveCount(2)
    for (const trigger of await triggers.all()) {
      const box = await trigger.boundingBox()
      expect(box?.height).toBeCloseTo(minHeights.comfortable.sm, 1)
    }
  })

  test('the open select list keeps its option size at every trigger size', async ({
    page,
  }) => {
    const optionHeights: Record<string, number> = {}
    for (const size of sizes) {
      const trigger = page.getByRole('combobox', {
        name: `Status comfortable ${size}`,
      })
      await trigger.click()
      const option = page.getByRole('option', { name: 'Paid' })
      await expect(option).toBeVisible()
      optionHeights[size] = (await option.boundingBox())?.height ?? 0
      await page.keyboard.press('Escape')
      await expect(option).toBeHidden()
    }
    expect(optionHeights['sm']).toBeGreaterThan(0)
    expect(optionHeights['sm']).toBe(optionHeights['md'])
    expect(optionHeights['lg']).toBe(optionHeights['md'])
  })
})

test.describe('control sizes at device scale factor 2', () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })

  test('every control still matches GhostInput, with no hairline rounding', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoFixture(page, playgroundUrl)
    await expectParity(page)
  })
})

test.describe('control sizes on coarse pointers', () => {
  test.use({
    viewport: { width: 1280, height: 900 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })

  test('every activation target is at least 44px tall at every size', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoFixture(page, playgroundUrl)
    for (const density of densities) {
      for (const size of sizes) {
        const targets = await page
          .getByTestId(`toolbar-${density}-${size}`)
          .evaluate((toolbar) =>
            [
              ...toolbar.querySelectorAll<HTMLElement>(
                '[data-control="segmented-control"] button, [data-control="toggle-group"] button, [role="tab"], [role="combobox"], [data-control="combobox-trigger"]',
              ),
            ].map((target) => target.getBoundingClientRect().height),
          )
        expect(targets.length, `${density} ${size}`).toBe(9)
        for (const height of targets) {
          expect(height, `${density} ${size}`).toBeGreaterThanOrEqual(44)
        }
      }
    }
  })
})
