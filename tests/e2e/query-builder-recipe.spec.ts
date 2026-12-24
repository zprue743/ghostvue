import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'
import {
  expectQuietButton,
  expectQuietButtonDefers,
} from '../support/recipe-buttons'

/*
 * Evidence for the opt-in query builder recipe
 * (docs/components/query-builder-spec.md#query-builder-recipe-evidence). The
 * fixture page (apps/playground/query-builder-recipe.html) renders the
 * issue-triage fields on a `.ghost-theme` body with
 * `@ghostvue/themes/recipes/query-builder.css` and no consumer CSS on the
 * builders. The editable builder holds a negated OR group, a Title condition
 * with no value and a condition on the retired Severity field, applied once
 * on mount so their issues show; the second builder is read-only. `?dates`
 * adds a third builder with an `on` and a `between` Due date condition.
 */

type Density = 'compact' | 'comfortable' | 'spacious'
type Mode = 'light' | 'dark'

interface Host {
  theme?: 'default' | 'calm' | 'vibrant' | 'mono'
  density?: Density
  mode?: Mode
  dir?: 'rtl'
  recipe?: 'manual'
  disabled?: boolean
  dates?: boolean
}

async function openRecipe(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<Locator> {
  const url = new URL('/query-builder-recipe.html', playgroundUrl)
  for (const key of ['theme', 'density', 'mode', 'dir', 'recipe'] as const) {
    const value = host[key]
    if (value) url.searchParams.set(key, value)
  }
  if (host.disabled) url.searchParams.set('disabled', '')
  if (host.dates) url.searchParams.set('dates', '')
  await page.goto(url.href)
  const builder = page.locator('.triage-filter')
  await expect(builder).toBeVisible()
  // Apply on mount shows the Title and Severity issues.
  await expect(builder.locator('[data-part="rule"][data-invalid]')).toHaveCount(
    2,
  )
  await page.evaluate(() => document.fonts.ready)
  return builder
}

const readonlyBuilder = (page: Page) => page.locator('.saved-filter')
const group = (scope: Locator, depth: number) =>
  scope.locator(`[data-part="group"][data-depth="${String(depth)}"]`).first()
/** A condition by its node id in the fixture's filter (`r-title`, …). */
const rule = (scope: Locator, nodeId: string) =>
  scope.locator(`li[id$="-${nodeId}-item"] > [data-part="rule"]`)
const titleRule = (scope: Locator) => rule(scope, 'r-title')
const retiredRule = (scope: Locator) =>
  scope.locator('[data-part="rule"][data-retired]')

async function style(
  target: Locator,
  properties: readonly string[],
): Promise<Record<string, string>> {
  return target.evaluate((element, names) => {
    const computed = getComputedStyle(element)
    return Object.fromEntries(
      names.map((name) => [name, computed.getPropertyValue(name)]),
    )
  }, properties)
}

/** The first non-transparent background at or behind an element. */
async function backdrop(target: Locator): Promise<string> {
  return target.evaluate((element) => {
    let node: Element | null = element
    while (node) {
      const color = getComputedStyle(node).backgroundColor
      if (color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent') return color
      node = node.parentElement
    }
    return 'rgb(255, 255, 255)'
  })
}

/** sRGB contrast of an element's text against what is behind it. */
async function contrast(target: Locator): Promise<number> {
  const behind = await backdrop(target)
  return target.evaluate(
    (element, { behind }) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('No 2D canvas context')
      const luminance = (color: string): number => {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
        const channel = (value: number) => {
          const c = value / 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        }
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
      }
      const fg = luminance(getComputedStyle(element).color)
      const bg = luminance(behind)
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
    },
    { behind },
  )
}

/** Text parts whose contrast the recipe sets or places on a new surface. */
function textParts(page: Page, builder: Locator): [string, Locator][] {
  const nested = group(builder, 2)
  return [
    ['group name', nested.locator('[data-part="group-name"]')],
    ['connector', builder.locator('[data-part="connector"]').first()],
    [
      'nested connector',
      nested.locator('> [data-part="children"] [data-part="connector"]'),
    ],
    ['label', titleRule(builder).locator('[data-part="label"]').first()],
    ['issue', titleRule(builder).locator('[data-part="issue"]')],
    ['retired issue', retiredRule(builder).locator('[data-part="issue"]')],
    [
      'retired operator',
      retiredRule(builder).locator('> [data-part="operator"]'),
    ],
    [
      'read-only operator',
      readonlyBuilder(page)
        .locator('[data-part="rule"]')
        .first()
        .locator('[data-part="operator"]'),
    ],
    [
      'read-only issue',
      readonlyBuilder(page).locator('[data-part="issue"]').first(),
    ],
  ]
}

test.describe('Query builder recipe @component:GhostQueryBuilder', () => {
  test('lays out groups and conditions from the recipe alone', async ({
    page,
    playgroundUrl,
  }) => {
    const builder = await openRecipe(page, playgroundUrl)
    await expect(builder).toHaveCSS('display', 'grid')
    await expect(group(builder, 1)).toHaveCSS('display', 'flex')
    await expect(group(builder, 1)).toHaveCSS('flex-wrap', 'wrap')
    await expect(
      group(builder, 1).locator('> [data-part="children"]'),
    ).toHaveCSS('list-style-type', 'none')
    await expect(titleRule(builder)).toHaveCSS('display', 'flex')
    // Field, Operator and Value share one row at 1280 px.
    const tops = await titleRule(builder)
      .locator(
        '> :is([data-part="field"], [data-part="operator"], [data-part="value"])',
      )
      .evaluateAll((parts) =>
        parts.map((part) => Math.round(part.getBoundingClientRect().top)),
      )
    expect(tops).toHaveLength(3)
    expect(new Set(tops).size).toBe(1)
  })

  test('outside a theme scope the recipe does nothing', async ({
    page,
    playgroundUrl,
  }) => {
    const builder = await openRecipe(page, playgroundUrl)
    await page.evaluate(() => {
      document.body.classList.remove('ghost-theme')
    })
    await expect(builder).toHaveCSS('display', 'block')
    await expect(group(builder, 2)).toHaveCSS('border-top-style', 'none')
  })

  test('every state is visible by shape as well as color', async ({
    page,
    playgroundUrl,
  }) => {
    const builder = await openRecipe(page, playgroundUrl)
    const nested = group(builder, 2)
    await expect(nested).toHaveAttribute('data-negated', '')
    await expect(nested).toHaveAttribute('data-combinator', 'or')
    const bar = (target: Locator) =>
      target.evaluate((element) => {
        const computed = getComputedStyle(element)
        return {
          width: Number.parseFloat(computed.borderInlineStartWidth),
          style: computed.borderInlineStartStyle,
          top: Number.parseFloat(computed.borderTopWidth),
        }
      })

    const states = async () => ({
      negated: await bar(nested),
      invalid: await bar(titleRule(builder)),
      retired: await bar(retiredRule(builder)),
      valid: await bar(rule(builder, 'r-status')),
    })
    for (const forced of [false, true]) {
      if (forced) await page.emulateMedia({ forcedColors: 'active' })
      const { negated, invalid, retired, valid } = await states()
      // Nested groups are framed; NOT adds a thick double rule.
      expect(negated.top, `forced ${String(forced)}`).toBeGreaterThan(0)
      expect(negated.style).toBe('double')
      expect(negated.width).toBeGreaterThan(negated.top)
      expect(invalid.style).toBe('double')
      expect(invalid.width).toBeGreaterThan(1)
      expect(retired.style).toBe('dashed')
      expect(valid.style).toBe('none')
    }
    await page.emulateMedia({ forcedColors: 'none' })

    // OR connectors are dashed, AND connectors solid.
    await expect(
      nested.locator('> [data-part="children"] [data-part="connector"]'),
    ).toHaveCSS('border-top-style', 'dashed')
    await expect(
      group(builder, 1)
        .locator('> [data-part="children"] > li > [data-part="connector"]')
        .first(),
    ).toHaveCSS('border-top-style', 'solid')

    // Issues sit in danger text next to their control.
    const issue = titleRule(builder).locator('[data-part="issue"]')
    await expect(issue).toContainText('Enter a value.')
    await expect(issue).toHaveCSS('margin-top', '0px')
    const label = titleRule(builder).locator('[data-part="label"]').first()
    expect((await style(issue, ['color']))['color']).not.toBe(
      (await style(label, ['color']))['color'],
    )

    // Read-only conditions read as one line of text.
    const saved = readonlyBuilder(page)
    await expect(saved).toHaveAttribute('data-readonly', '')
    const line = await saved
      .locator('[data-part="rule"]')
      .first()
      .locator(
        '> :is([data-part="field"], [data-part="operator"], [data-part="value"])',
      )
      .evaluateAll((parts) =>
        parts.map((part) => ({
          top: Math.round(part.getBoundingClientRect().top),
          grow: getComputedStyle(part).flexGrow,
        })),
      )
    expect(line).toHaveLength(3)
    expect(new Set(line.map((part) => part.top)).size).toBe(1)
    expect(line.every((part) => part.grow === '0')).toBe(true)
    await expect(group(saved, 2)).toHaveCSS('border-top-style', 'dashed')
  })

  test('a disabled builder reads as unavailable without dimming its text', async ({
    page,
    playgroundUrl,
  }) => {
    const builder = await openRecipe(page, playgroundUrl)
    const enabled = {
      name: await style(group(builder, 2).locator('[data-part="group-name"]'), [
        'color',
        'opacity',
      ]),
      root: await style(builder, ['color', 'opacity']),
    }
    await expect(group(builder, 2)).toHaveCSS('border-top-style', 'solid')

    const disabled = await openRecipe(page, playgroundUrl, { disabled: true })
    await expect(disabled).toHaveAttribute('data-disabled', '')
    await expect(group(disabled, 2)).toHaveCSS('border-top-style', 'dashed')
    expect({
      name: await style(
        group(disabled, 2).locator('[data-part="group-name"]'),
        ['color', 'opacity'],
      ),
      root: await style(disabled, ['color', 'opacity']),
    }).toEqual(enabled)
  })

  test('density changes group and condition spacing', async ({
    page,
    playgroundUrl,
  }) => {
    const sizes: Record<Density, number> = {
      compact: 0,
      comfortable: 0,
      spacious: 0,
    }
    for (const density of Object.keys(sizes) as Density[]) {
      const builder = await openRecipe(page, playgroundUrl, { density })
      sizes[density] = Number.parseFloat(
        (await style(titleRule(builder), ['column-gap']))['column-gap'] ?? '',
      )
    }
    expect(sizes.compact).toBeLessThan(sizes.comfortable)
    expect(sizes.comfortable).toBeLessThan(sizes.spacious)
  })

  test('a single-class consumer rule overrides recipe declarations', async ({
    page,
    playgroundUrl,
  }) => {
    const builder = await openRecipe(page, playgroundUrl)
    await expect(builder).toHaveCSS('display', 'grid')
    expect(
      Number.parseFloat(
        (await style(builder, ['font-size']))['font-size'] ?? '',
      ),
    ).not.toBe(20)
    await page.addStyleTag({
      content: '.triage-filter { display: block; font-size: 20px; }',
    })
    await expect(builder).toHaveCSS('display', 'block')
    await expect(builder).toHaveCSS('font-size', '20px')
  })

  test('at 390 px conditions wrap, nesting indents less and the page never scrolls sideways', async ({
    page,
    playgroundUrl,
  }) => {
    const indent = async () =>
      Number.parseFloat(
        (
          await style(
            group(page.locator('.triage-filter'), 2)
              .locator('..')
              .locator('..'),
            ['padding-inline-start'],
          )
        )['padding-inline-start'] ?? '',
      )
    await openRecipe(page, playgroundUrl)
    const wide = await indent()

    await page.setViewportSize({ width: 390, height: 900 })
    for (const dir of [undefined, 'rtl'] as const) {
      const builder = await openRecipe(page, playgroundUrl, dir ? { dir } : {})
      expect(await indent()).toBeLessThan(wide)
      const tops = await titleRule(builder)
        .locator(
          '> :is([data-part="field"], [data-part="operator"], [data-part="value"])',
        )
        .evaluateAll((parts) =>
          parts.map((part) => Math.round(part.getBoundingClientRect().top)),
        )
      expect(new Set(tops).size, `dir ${String(dir)}`).toBe(3)
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        ),
        `dir ${String(dir)}`,
      ).toBe(false)
    }
  })

  test('a date value keeps its calendar button beside the input, under its label', async ({
    page,
    playgroundUrl,
  }) => {
    /*
     * GhostDatePicker renders no element, so its input and calendar button
     * sit directly in the Value cell (or in the `between` group) beside the
     * label. Each input and button pair must share a row, the button must
     * keep its own size rather than stretch, and every label sits above.
     */
    for (const width of [1280, 390] as const) {
      await page.setViewportSize({ width, height: 900 })
      for (const dir of [undefined, 'rtl'] as const) {
        await openRecipe(page, playgroundUrl, {
          dates: true,
          ...(dir ? { dir } : {}),
        })
        const dates = page.locator('.date-filter')
        const context = `${String(width)}px dir ${String(dir)}`
        for (const [nodeId, pairs] of [
          ['r-due-on', 1],
          ['r-due-between', 2],
        ] as const) {
          const value = rule(dates, nodeId).locator('> [data-part="value"]')
          const layout = await value.evaluate((cell) => {
            const box = (element: Element) => {
              const rect = element.getBoundingClientRect()
              return {
                top: rect.top,
                bottom: rect.bottom,
                left: rect.left,
                right: rect.right,
                width: rect.width,
                height: rect.height,
              }
            }
            const inputs = [
              ...cell.querySelectorAll('input.ghost-date-picker-input'),
            ]
            return inputs.map((input) => {
              const trigger = input.nextElementSibling
              let label = input.previousElementSibling
              while (label && label.getAttribute('data-part') !== 'label') {
                label = label.previousElementSibling
              }
              // The one-date editor's label is the Value cell's own.
              label ??= cell.querySelector(':scope > [data-part="label"]')
              return {
                input: box(input),
                trigger: trigger?.classList.contains(
                  'ghost-date-picker-trigger',
                )
                  ? box(trigger)
                  : null,
                label: label ? box(label) : null,
              }
            })
          })
          expect(layout, `${nodeId} ${context}`).toHaveLength(pairs)
          for (const { input, trigger, label } of layout) {
            const where = `${nodeId} ${context}`
            if (!trigger || !label) throw new Error(`${where}: missing part`)
            // Same row: the button's vertical center lies within the input.
            const middle = (trigger.top + trigger.bottom) / 2
            expect(middle, where).toBeGreaterThan(input.top)
            expect(middle, where).toBeLessThan(input.bottom)
            // Not stretched across the cell.
            expect(trigger.width, where).toBeLessThanOrEqual(
              trigger.height * 1.5,
            )
            // Beside the input on the inline-end side, in either direction.
            if (dir === 'rtl') {
              expect(trigger.right, where).toBeLessThanOrEqual(input.left + 1)
            } else {
              expect(trigger.left, where).toBeGreaterThanOrEqual(
                input.right - 1,
              )
            }
            expect(label.bottom, where).toBeLessThanOrEqual(input.top + 1)
          }
        }
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
          ),
          context,
        ).toBe(false)
      }
    }
  })

  test('axe passes on the themed builders, editable, disabled and read-only', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await openRecipe(page, playgroundUrl, { mode })
      await expectNoAxeViolations(page)
      await openRecipe(page, playgroundUrl, { mode, disabled: true })
      await expectNoAxeViolations(page)
    }
  })

  test('builder text meets 4.5:1 in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        for (const disabled of [false, true]) {
          const builder = await openRecipe(page, playgroundUrl, {
            theme,
            mode,
            disabled,
          })
          for (const [name, target] of textParts(page, builder)) {
            expect(
              await contrast(target),
              `${theme} ${mode} ${disabled ? 'disabled ' : ''}${name}`,
            ).toBeGreaterThanOrEqual(4.5)
          }
        }
      }
    }
  })
})

/*
 * docs/components/query-builder-spec.md#query-builder-recipe-contract: Add
 * condition, Add group and Remove repeat on every group and condition, so the
 * recipe paints them as neutral outline buttons.
 */
test.describe('Query builder recipe per-row buttons @component:GhostQueryBuilder', () => {
  const buttons = (builder: Locator): [string, Locator][] => [
    ['add condition', group(builder, 1).locator('> [data-part="add-rule"]')],
    ['add group', group(builder, 1).locator('> [data-part="add-group"]')],
    [
      'remove group',
      group(builder, 2).locator(
        '> [data-part="group-header"] > [data-part="remove"]',
      ),
    ],
    ['remove condition', titleRule(builder).locator('> [data-part="remove"]')],
  ]

  test('Add and Remove are quiet outline buttons with readable text, hover and focus in every flagship palette', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const builder = await openRecipe(page, playgroundUrl, { theme, mode })
        for (const [name, target] of buttons(builder)) {
          await expectQuietButton(target, `${theme} ${mode} ${name}`)
        }
      }
    }
  })

  test('disabled buttons keep the button recipe disabled paint', async ({
    page,
    playgroundUrl,
  }) => {
    const builder = await openRecipe(page, playgroundUrl, { disabled: true })
    for (const [name, target] of buttons(builder)) {
      await expect(target, name).toBeDisabled()
      await expect(target, name).not.toHaveCSS(
        'background-color',
        'rgba(0, 0, 0, 0)',
      )
    }
  })

  test('a consumer rule wins over the quiet look and forced colors repaint it', async ({
    page,
    playgroundUrl,
  }) => {
    const builder = await openRecipe(page, playgroundUrl)
    await expectQuietButtonDefers(
      titleRule(builder).locator('> [data-part="remove"]'),
      "[data-part='rule'] > [data-part='remove']",
      'Remove',
    )
  })
})

const densities = ['compact', 'comfortable', 'spacious'] as const
const widths = [1280, 390] as const
const modes = ['light', 'dark'] as const

async function expectSnapshot(page: Page, name: string): Promise<void> {
  // No focus ring or caret in the screenshot.
  await page.evaluate(() => {
    const active = document.activeElement
    if (active instanceof HTMLElement) active.blur()
  })
  await expect(page.locator('#app')).toHaveScreenshot(`${name}.png`)
}

test.describe(
  'Query builder recipe visual references',
  { tag: '@visual' },
  () => {
    test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

    for (const density of densities) {
      for (const width of widths) {
        test(`${density} at ${String(width)}px matches snapshots in light and dark`, async ({
          page,
          playgroundUrl,
        }) => {
          await page.setViewportSize({ width, height: 900 })
          await page.emulateMedia({ reducedMotion: 'reduce' })
          for (const mode of modes) {
            await openRecipe(page, playgroundUrl, { density, mode })
            await expectSnapshot(
              page,
              `query-builder-recipe-${density}-${String(width)}-${mode}`,
            )
          }
        })
      }
    }

    for (const width of widths) {
      test(`dir="rtl" at ${String(width)}px matches snapshots`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await openRecipe(page, playgroundUrl, { dir: 'rtl' })
        await expectSnapshot(page, `query-builder-recipe-rtl-${String(width)}`)
      })
    }

    test('forced colors matches snapshots', async ({ page, playgroundUrl }) => {
      await page.emulateMedia({
        forcedColors: 'active',
        reducedMotion: 'reduce',
      })
      await openRecipe(page, playgroundUrl)
      await expectSnapshot(page, 'query-builder-recipe-forced-colors')
    })

    test('disabled matches snapshots', async ({ page, playgroundUrl }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await openRecipe(page, playgroundUrl, { disabled: true })
      await expectSnapshot(page, 'query-builder-recipe-disabled')
    })
  },
)
