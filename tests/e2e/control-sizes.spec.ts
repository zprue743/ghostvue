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
 * and trigger, date and time picker input and trigger, number input, tags input).
 * The fixture page renders one start-aligned toolbar per density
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
  'date-picker-input',
  'date-picker-trigger',
  'time-picker-input',
  'time-picker-trigger',
  'date-group',
  'time-group',
  'ghost-number-input',
  'tags-input-empty',
  'tags-input-one',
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
      '[data-control], .ghost-number-input, .tags',
    )) {
      const name =
        element.dataset['control'] ??
        [...element.classList].find((name) =>
          /^(tags|ghost-number)-/.test(name),
        ) ??
        ''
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

/** Every remove button is large enough, inside its field and apart from others. */
async function expectRemoveButtons(page: Page, minimum: number) {
  const fields = await page
    .getByTestId('tag-rows')
    .locator('.ghost-tags-input')
    .evaluateAll((roots) =>
      roots.map((root) => {
        const plain = (element: Element) => {
          const { left, top, right, bottom } = element.getBoundingClientRect()
          return { left, top, right, bottom }
        }
        return {
          field: plain(root),
          buttons: [...root.querySelectorAll('[data-part="remove"]')].map(
            plain,
          ),
        }
      }),
    )
  expect(fields).toHaveLength(18)
  for (const [index, { field, buttons }] of fields.entries()) {
    const name = `field ${String(index)}`
    expect(buttons.length, name).toBeGreaterThan(0)
    for (const [at, a] of buttons.entries()) {
      expect(a.right - a.left, name).toBeGreaterThanOrEqual(minimum)
      expect(a.bottom - a.top, name).toBeGreaterThanOrEqual(minimum)
      expect(a.right, name).toBeLessThanOrEqual(field.right)
      expect(a.bottom, name).toBeLessThanOrEqual(field.bottom)
      for (const b of buttons.slice(at + 1)) {
        const apart =
          a.right <= b.left + 0.01 ||
          b.right <= a.left + 0.01 ||
          a.bottom <= b.top + 0.01 ||
          b.bottom <= a.top + 0.01
        expect(apart, name).toBe(true)
      }
    }
  }
}

async function expectLongTagsInside(page: Page) {
  const fields = await page
    .getByTestId('tag-rows')
    .getByRole('textbox', { name: /^Long tag/ })
    .evaluateAll((entries) =>
      entries.map((entry) => {
        const root = entry.closest('.ghost-tags-input')
        const text = root?.querySelector('[data-part="tag"] > span')
        if (!root || !text) throw new Error('No tag')
        const box = root.getBoundingClientRect()
        return {
          sideways: root.scrollWidth - root.clientWidth,
          width: box.width,
          lines: text.getClientRects().length,
          textBelow: text.getBoundingClientRect().bottom - box.bottom,
          height: box.height,
          textHeight: text.getBoundingClientRect().height,
        }
      }),
    )
  expect(fields).toHaveLength(9)
  for (const field of fields) {
    expect(field.width).toBeLessThanOrEqual(320)
    expect(field.sideways).toBeLessThanOrEqual(0)
    expect(field.textBelow).toBeLessThanOrEqual(0)
    expect(field.height).toBeGreaterThan(field.textHeight)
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
        const hook = toolbar.locator(`[data-control="${control}"], .${control}`)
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

  test('each further row of tags adds one tag and one gap', async ({
    page,
  }) => {
    for (const density of densities) {
      for (const size of sizes) {
        const rows = await page
          .getByTestId(`tag-rows-${density}-${size}`)
          .locator('.ghost-tags-input')
          .first()
          .evaluate((root) => {
            const list = root.querySelector('[data-part="list"]')
            const entry = root.querySelector('[data-part="input"]')
            const tags = [...root.querySelectorAll('[data-part="tag"]')].map(
              (tag) => tag.getBoundingClientRect(),
            )
            const [tag] = tags
            if (!list || !entry || !tag) throw new Error('No tags')
            return {
              tag: tag.height,
              gap: parseFloat(getComputedStyle(list).rowGap),
              tagRows: new Set(tags.map((tag) => Math.round(tag.top))).size,
              // The entry takes a row of its own below the tags.
              entry: entry.getBoundingClientRect().height,
              height: root.getBoundingClientRect().height,
            }
          })
        const name = `${density} ${size}`
        expect(rows.tagRows, name).toBeGreaterThan(1)
        expect(rows.entry, name).toBeCloseTo(rows.tag, 1)
        expect(
          Math.abs(
            rows.height -
              minHeights[density][size] -
              rows.tagRows * (rows.tag + rows.gap),
          ),
          name,
        ).toBeLessThan(0.5)
      }
    }
  })

  test('remove buttons are at least 24px and do not overlap', async ({
    page,
  }) => {
    await expectRemoveButtons(page, 24)
  })

  test('a long tag wraps inside a 320px field at every size', async ({
    page,
  }) => {
    await expectLongTagsInside(page)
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
                '[data-control="segmented-control"] button, [data-control="toggle-group"] button, [role="tab"], [role="combobox"]:not(.ghost-input-group *), [data-control="combobox-trigger"], [data-control^="date-picker"], [data-control="time-picker-trigger"], .ghost-input-group > button, .ghost-number-input__button, .tags, [data-part="remove"]',
              ),
            ].map((target) => target.getBoundingClientRect().height),
          )
        expect(targets.length, `${density} ${size}`).toBe(20)
        for (const height of targets) {
          expect(height, `${density} ${size}`).toBeGreaterThanOrEqual(44)
        }
      }
    }
  })

  test('remove buttons keep a 44px target, and an empty field the input height', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoFixture(page, playgroundUrl)
    await expectRemoveButtons(page, 44)
    await expectLongTagsInside(page)
    for (const density of densities) {
      for (const size of sizes) {
        const heights = await toolbarHeights(page, density, size)
        expect(
          Math.abs(heights['tags-input-empty'] - heights.input),
          `${density} ${size}`,
        ).toBeLessThan(0.5)
      }
    }
  })
})
