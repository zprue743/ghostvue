import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Evidence for the opt-in layout utilities
 * (docs/plans/layout-primitives.md#decisions). The fixture page
 * (apps/playground/layout-recipe.html) renders each utility with each gap and
 * the nested cases from the plan's section 4 on a `.ghost-theme` body with
 * `@ghostvue/themes/recipes/layout.css` and no page CSS that lays anything
 * out. Gaps are compared with the spacing token resolved on the same
 * element, so the checks hold at every density.
 */

type Density = 'compact' | 'comfortable' | 'spacious'

interface Host {
  density?: Density
  dir?: 'rtl'
  recipe?: 'manual'
  view?: 'fit' | 'corner'
}

async function openRecipe(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<void> {
  const url = new URL('/layout-recipe.html', playgroundUrl)
  for (const key of ['density', 'dir', 'recipe', 'view'] as const) {
    const value = host[key]
    if (value) url.searchParams.set(key, value)
  }
  await page.goto(url.href)
  const ready = { fit: 'fit', corner: 'button', main: 'other-value' }
  await expect(byId(page, ready[host.view ?? 'main'])).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

const byId = (page: Page, id: string) => page.getByTestId(id)

/** A spacing token resolved on the element, in px. */
async function token(target: Locator, name: string): Promise<number> {
  return target.evaluate((element, property) => {
    const probe = document.createElement('div')
    probe.style.inlineSize = `var(${property})`
    element.append(probe)
    const size = probe.getBoundingClientRect().width
    probe.remove()
    return size
  }, name)
}

async function rootFontSize(page: Page): Promise<number> {
  return page.evaluate(() =>
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
  )
}

async function gaps(target: Locator): Promise<{ row: number; column: number }> {
  return target.evaluate((element) => {
    const computed = getComputedStyle(element)
    return {
      row: Number.parseFloat(computed.rowGap),
      column: Number.parseFloat(computed.columnGap),
    }
  })
}

/** Widths of the grid's resolved column tracks, in px. */
async function tracks(target: Locator): Promise<number[]> {
  return target.evaluate((element) =>
    getComputedStyle(element)
      .gridTemplateColumns.split(' ')
      .map((track) => Number.parseFloat(track)),
  )
}

const densities = ['compact', 'comfortable', 'spacious'] as const

test.describe('Layout recipe', () => {
  for (const density of densities) {
    test(`stack, inline and grid read space.stack.* at ${density} density`, async ({
      page,
      playgroundUrl,
    }) => {
      await openRecipe(page, playgroundUrl, { density })
      const body = page.locator('body')
      const sm = await token(body, '--ghost-space-stack-sm')
      const md = await token(body, '--ghost-space-stack-md')
      const lg = await token(body, '--ghost-space-stack-lg')
      expect(sm).toBeGreaterThan(0)
      expect(lg).toBeGreaterThan(md)

      for (const [id, expected] of [
        ['stack-sm', sm],
        ['stack-md', md],
        ['stack-lg', lg],
      ] as const) {
        const stack = byId(page, id)
        await expect(stack).toHaveCSS('display', 'flex')
        await expect(stack).toHaveCSS('flex-direction', 'column')
        expect((await gaps(stack)).row, id).toBeCloseTo(expected, 1)
      }

      const inline = byId(page, 'inline')
      await expect(inline).toHaveCSS('display', 'flex')
      await expect(inline).toHaveCSS('flex-wrap', 'wrap')
      await expect(inline).toHaveCSS('align-items', 'center')
      // Every layout defaults to md, including inline and grid.
      expect((await gaps(inline)).column).toBeCloseTo(md, 1)
      const grid = byId(page, 'grid')
      await expect(grid).toHaveCSS('display', 'grid')
      const gridGaps = await gaps(grid)
      expect(gridGaps.row).toBeCloseTo(md, 1)
      expect(gridGaps.column).toBeCloseTo(md, 1)
      expect((await gaps(byId(page, 'grid-min'))).column).toBeCloseTo(sm, 1)
    })
  }

  test('nested layouts keep their own gap and resolve nested density', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl)
    const body = page.locator('body')
    const md = await token(body, '--ghost-space-stack-md')
    const lg = await token(body, '--ghost-space-stack-lg')

    // The outer stack uses lg; the inline row inside it keeps md.
    expect((await gaps(byId(page, 'nested-stack'))).row).toBeCloseTo(lg, 1)
    expect((await gaps(byId(page, 'nested-inline'))).column).toBeCloseTo(md, 1)

    // lg under a nested compact density resolves compact's lg, not the page's.
    const compact = byId(page, 'nested-compact')
    const compactLg = await token(compact, '--ghost-space-stack-lg')
    expect(compactLg).toBeLessThan(lg)
    expect((await gaps(compact)).row).toBeCloseTo(compactLg, 1)
  })

  test('--ghost-layout-min sets the track minimum on the grid itself only', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl)
    const rem = await rootFontSize(page)

    // Default 16rem tracks.
    for (const width of await tracks(byId(page, 'grid'))) {
      expect(width).toBeGreaterThanOrEqual(16 * rem - 0.5)
    }
    // 8rem set on the grid: narrower tracks, more of them.
    const own = await tracks(byId(page, 'grid-min'))
    expect(own.length).toBeGreaterThan(
      (await tracks(byId(page, 'grid'))).length,
    )
    for (const width of own) {
      expect(width).toBeGreaterThanOrEqual(8 * rem - 0.5)
      expect(width).toBeLessThan(16 * rem)
    }

    // A parent layout's 8rem does not reach a nested grid…
    for (const width of await tracks(byId(page, 'nested-grid-default'))) {
      expect(width).toBeGreaterThanOrEqual(16 * rem - 0.5)
    }
    // …while a nested grid that sets 8rem on itself uses it.
    const nestedOwn = await tracks(byId(page, 'nested-grid-own'))
    expect(nestedOwn.length).toBeGreaterThan(1)
    for (const width of nestedOwn) expect(width).toBeLessThan(16 * rem)
  })

  test('a grid narrower than its track minimum keeps one column without overflow', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 240, height: 800 })
    await openRecipe(page, playgroundUrl)
    const grid = byId(page, 'grid')
    expect(await tracks(grid)).toHaveLength(1)
    const overflow = await grid.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  /** The grid's inner width and the end of its last item from its start. */
  const fill = (target: Locator) =>
    target.evaluate((element) => {
      const outer = element.getBoundingClientRect()
      const items = [...element.children].map((item) =>
        item.getBoundingClientRect(),
      )
      return {
        width: outer.width,
        end: Math.max(...items.map((item) => item.right)) - outer.left,
        rows: new Set(items.map((item) => Math.round(item.top))).size,
        items: items.map((item) => item.width),
      }
    })

  test('data-layout-fit stretches a short row and leaves the default alone', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl, { view: 'fit' })
    // Four tiles, more than four 8rem tracks: the default leaves a hole.
    // Bound to false, which Vue renders as a string, it is off.
    for (const id of ['fill', 'fit-off']) {
      const off = await fill(byId(page, id))
      expect(off.rows, id).toBe(1)
      expect(off.end, id).toBeLessThan(off.width - 100)
    }
    await expect(byId(page, 'fit-off')).toHaveAttribute(
      'data-layout-fit',
      'false',
    )

    const fit = await fill(byId(page, 'fit'))
    expect(fit.rows).toBe(1)
    expect(fit.end).toBeCloseTo(fit.width, 0)
    for (const width of fit.items) {
      expect(width).toBeCloseTo(fit.items[0] ?? Number.NaN, 0)
    }

    // More tiles than tracks: they wrap, and columns still fill the row.
    const wrapped = await fill(byId(page, 'fit-wrapped'))
    expect(wrapped.rows).toBeGreaterThan(1)
    expect(wrapped.end).toBeCloseTo(wrapped.width, 0)

    // Only grids read it.
    await expect(byId(page, 'fit-stack')).toHaveCSS('display', 'flex')
    await expect(byId(page, 'fit-stack')).toHaveCSS(
      'grid-template-columns',
      'none',
    )
  })

  test('a data-layout-fit grid narrower than its minimum keeps one column', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 140, height: 800 })
    await openRecipe(page, playgroundUrl, { view: 'fit' })
    const grid = byId(page, 'fit')
    const { rows, end, width } = await fill(grid)
    expect(rows).toBe(4)
    expect(end).toBeCloseTo(width, 0)
    expect(
      await grid.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      ),
    ).toBeLessThanOrEqual(0)
  })

  test('leaves other data-layout values and pages without the import alone', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl)
    // GhostLineChart's root uses data-layout="narrow" for its own purpose.
    await expect(byId(page, 'other-value')).toHaveCSS('display', 'block')
    await expect(byId(page, 'other-value')).toHaveCSS('row-gap', 'normal')

    // default.css alone (no recipes/layout.css) lays nothing out.
    await openRecipe(page, playgroundUrl, { recipe: 'manual' })
    for (const id of ['stack-md', 'inline', 'grid']) {
      await expect(byId(page, id)).toHaveCSS('display', 'block')
      await expect(byId(page, id)).toHaveCSS('row-gap', 'normal')
    }
  })

  test('any consumer rule wins over the utilities', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl)
    // A single attribute selector, like an app's media query turning a
    // stack into a row.
    await page.addStyleTag({
      content:
        "[data-testid='stack-md'] { flex-direction: row; gap: 3px; } [data-testid='grid'] { --ghost-layout-min: 8rem; }",
    })
    const stack = byId(page, 'stack-md')
    await expect(stack).toHaveCSS('flex-direction', 'row')
    await expect(stack).toHaveCSS('column-gap', '3px')
    const rem = await rootFontSize(page)
    for (const width of await tracks(byId(page, 'grid'))) {
      expect(width).toBeLessThan(16 * rem)
    }
  })

  test('inline rows follow dir="rtl"', async ({ page, playgroundUrl }) => {
    await openRecipe(page, playgroundUrl, { dir: 'rtl' })
    const inline = byId(page, 'inline')
    const [first, second] = await inline
      .locator('> .cell')
      .evaluateAll((cells) =>
        cells.slice(0, 2).map((cell) => cell.getBoundingClientRect().left),
      )
    expect(first).toBeGreaterThan(second ?? Number.POSITIVE_INFINITY)
  })
})

/** Puts the layout stylesheet before or after every other stylesheet. */
async function orderLayoutStyles(
  page: Page,
  position: 'first' | 'last',
): Promise<void> {
  await page.evaluate(async (where) => {
    const sheet = Array.from(document.styleSheets).find((candidate) =>
      Array.from(candidate.cssRules).some((rule) =>
        rule.cssText.includes('data-layout-corner'),
      ),
    )
    const owner = sheet?.ownerNode
    if (!(owner instanceof HTMLElement)) {
      throw new Error('Expected the layout stylesheet')
    }
    const loaded = new Promise((resolve) => {
      if (owner instanceof HTMLLinkElement) owner.onload = resolve
      else resolve(undefined)
    })
    if (where === 'first') document.head.prepend(owner)
    else document.head.append(owner)
    await loaded
  }, position)
}

/**
 * Where the indicator of each corner is and where it should be, in px. The box
 * of a themed child is that of the element inside its scope element.
 */
async function corners(target: Locator) {
  return target.evaluateAll((wrappers) =>
    wrappers.map((wrapper) => {
      const boxOf = (child: Element | null) => {
        const element = child?.classList.contains('ghost-themed-scope')
          ? child.firstElementChild
          : child
        if (!element) throw new Error('Expected a host and an indicator')
        return element.getBoundingClientRect()
      }
      const root = wrapper.getBoundingClientRect()
      const host = boxOf(wrapper.firstElementChild)
      const indicator = boxOf(wrapper.lastElementChild)
      const inset = getComputedStyle(wrapper).getPropertyValue(
        '--ghost-layout-corner-inset',
      )
      const along = (size: number) =>
        inset.endsWith('%')
          ? (size * Number.parseFloat(inset)) / 100
          : Number.parseFloat(inset || '0')
      const rtl = getComputedStyle(wrapper).direction === 'rtl'
      const bottom = wrapper.getAttribute('data-layout-corner') === 'end'
      return {
        name: `${wrapper.getAttribute('data-indicator') ?? 'indicator'} ${bottom ? 'end' : 'start'} ${inset || '0'}`,
        size: {
          width: root.width - host.width,
          height: root.height - host.height,
        },
        // An empty track must not squeeze what is in it.
        cut: Array.from(wrapper.children)
          .slice(1)
          .some((child) => {
            const element = child.classList.contains('ghost-themed-scope')
              ? child.firstElementChild
              : child
            return (
              !element ||
              element.clientWidth < 8 ||
              // The spinner's hidden label is wider than its mark.
              (!element.matches('.ghost-spinner') &&
                element.scrollWidth > element.clientWidth)
            )
          }),
        off: {
          x:
            (indicator.left + indicator.right) / 2 -
            (rtl
              ? host.left + along(host.width)
              : host.right - along(host.width)),
          y:
            (indicator.top + indicator.bottom) / 2 -
            (bottom
              ? host.bottom - along(host.height)
              : host.top + along(host.height)),
        },
      }
    }),
  )
}

test.describe('Corner layout', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    for (const order of ['first', 'last'] as const) {
      test(
        `centers every kind of child on the corner in ${dir} with layout.css imported ${order}`,
        { tag: '@cross-browser' },
        async ({ page, playgroundUrl }) => {
          await openRecipe(page, playgroundUrl, {
            view: 'corner',
            ...(dir === 'rtl' ? { dir } : {}),
          })
          await orderLayoutStyles(page, order)
          // Six indicators, three insets, two corners.
          await expect(byId(page, 'corner')).toHaveCount(36)
          const placed = [
            ...(await corners(byId(page, 'corner'))),
            ...(await corners(byId(page, 'button'))),
            ...(await corners(byId(page, 'inner'))),
            ...(await corners(byId(page, 'outer'))),
            ...(await corners(byId(page, 'stretch').locator('> *'))),
          ]
          for (const { name, size, off, cut } of placed) {
            expect.soft(cut, `${name} shows all of its content`).toBe(false)
            expect.soft(Math.abs(off.x), `${name} x`).toBeLessThanOrEqual(1)
            expect.soft(Math.abs(off.y), `${name} y`).toBeLessThanOrEqual(1)
            // The wrapper is as large as its first child.
            expect.soft(Math.abs(size.width), `${name} width`).toBeLessThan(1)
            expect.soft(Math.abs(size.height), `${name} height`).toBeLessThan(1)
          }
        },
      )
    }
  }

  test('a host without an indicator keeps its size', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl, { view: 'corner' })
    const box = await byId(page, 'alone').boundingBox()
    expect(box?.width).toBe(64)
    expect(box?.height).toBe(40)
  })

  test('a press on the part of the badge over the button reaches the button', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl, { view: 'corner' })
    const host = await byId(page, 'button').getByRole('button').boundingBox()
    const badge = await byId(page, 'button')
      .locator('.ghost-badge')
      .boundingBox()
    if (!host || !badge) throw new Error('Expected a button and a badge')
    const x = host.x + host.width - 4
    const y = host.y + 4
    expect(x).toBeGreaterThan(badge.x)
    expect(y).toBeLessThan(badge.y + badge.height)
    await page.mouse.click(x, y)
    await expect(byId(page, 'presses')).toHaveText('1')
    // The part outside the button belongs to nothing.
    await page.mouse.click(host.x + host.width + 4, host.y - 4)
    await expect(byId(page, 'presses')).toHaveText('1')
  })

  for (const photo of ['loaded', 'loading', 'failed'] as const) {
    test(`presence reads the name and the state once with the photo ${photo}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.route('**/presence-photo.svg', async (route) => {
        if (photo === 'failed') await route.abort()
        if (photo === 'loaded') {
          await route.fulfill({
            contentType: 'image/svg+xml',
            body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#4f46e5"/></svg>',
          })
        }
      })
      await page.goto(
        new URL('/layout-recipe.html?view=corner', playgroundUrl).href,
        // A photo that never arrives holds back the load event.
        { waitUntil: 'domcontentloaded' },
      )
      const presence = byId(page, 'presence')
      await expect(presence).toHaveCount(3)
      await expect(presence.first().locator('.ghost-avatar')).toHaveAttribute(
        'data-state',
        photo === 'loaded'
          ? 'loaded'
          : photo === 'failed'
            ? 'error'
            : 'loading',
      )
      for (const one of await presence.all()) {
        const tree = await one.ariaSnapshot()
        expect(tree.match(/Ada Lovelace/g)).toHaveLength(1)
        expect(tree.match(/Online/g)).toHaveLength(1)
        expect(tree.indexOf('Ada Lovelace')).toBeLessThan(
          tree.indexOf('Online'),
        )
        expect(tree).not.toMatch(/\bAL\b/)
      }
      // The middle of the dot is on the edge of the circle at every size.
      const distances = await presence.evaluateAll((wrappers) =>
        wrappers.map((wrapper) => {
          const avatar = wrapper
            .querySelector('.ghost-avatar')
            ?.getBoundingClientRect()
          const dot = wrapper
            .querySelector('.ghost-badge')
            ?.getBoundingClientRect()
          if (!avatar || !dot) throw new Error('Expected an avatar and a dot')
          const distance = Math.hypot(
            dot.left + dot.width / 2 - (avatar.left + avatar.width / 2),
            dot.top + dot.height / 2 - (avatar.top + avatar.height / 2),
          )
          return { distance, radius: avatar.width / 2 }
        }),
      )
      expect(new Set(distances.map(({ radius }) => radius)).size).toBe(3)
      for (const { distance, radius } of distances) {
        expect(Math.abs(distance - radius)).toBeLessThanOrEqual(1)
      }
    })
  }
})

async function expectSnapshot(page: Page, name: string): Promise<void> {
  await expect(page.locator('#app')).toHaveScreenshot(`${name}.png`)
}

test.describe('Layout recipe visual references', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  // The utilities set no color, so one mode is enough; each density changes
  // every gap, and 390 px shows the grids and the inline row wrapping.
  for (const density of densities) {
    for (const width of [1280, 390] as const) {
      test(`${density} at ${String(width)}px matches the snapshot`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await openRecipe(page, playgroundUrl, { density })
        await expectSnapshot(page, `layout-recipe-${density}-${String(width)}`)
      })
    }
  }

  test('dir="rtl" matches the snapshot', async ({ page, playgroundUrl }) => {
    await openRecipe(page, playgroundUrl, { dir: 'rtl' })
    await expectSnapshot(page, 'layout-recipe-rtl-1280')
  })

  test('data-layout-fit matches the snapshot', async ({
    page,
    playgroundUrl,
  }) => {
    await openRecipe(page, playgroundUrl, { view: 'fit' })
    await expectSnapshot(page, 'layout-recipe-fit-1280')
  })

  test('data-layout="corner" matches the snapshot', async ({
    page,
    playgroundUrl,
  }) => {
    await page.route('**/presence-photo.svg', (route) => route.abort())
    await openRecipe(page, playgroundUrl, { view: 'corner' })
    await expectSnapshot(page, 'layout-recipe-corner-1280')
  })
})
