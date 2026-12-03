import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * `.ghost-prose` (docs/components/code-block-spec.md#prose-styles) on the
 * `apps/playground/prose.html` fixture. `<html>` is the token host, as on the
 * examples route, so mode and density are switched there.
 *
 * Expected values are resolved from the live tokens rather than hard-coded,
 * so the assertions say "this element reads that token" in every mode and
 * density instead of pinning today's palette.
 */

const modes = ['light', 'dark'] as const
const densities = ['compact', 'comfortable', 'spacious'] as const

type Mode = (typeof modes)[number]
type Density = (typeof densities)[number]

async function openFixture(
  page: Page,
  playgroundUrl: string,
  host: { mode?: Mode; density?: Density } = {},
): Promise<Locator> {
  await page.goto(new URL('/prose.html', playgroundUrl).href)
  await page.evaluate(({ mode, density }) => {
    const root = document.documentElement
    root.setAttribute('data-ghost-mode', mode ?? 'light')
    if (density) root.setAttribute('data-ghost-density', density)
    else root.removeAttribute('data-ghost-density')
  }, host)
  const article = page.getByTestId('prose-article')
  await expect(article).toBeVisible()
  return article
}

/**
 * Resolves a token to its computed value in the context of `scope`: a probe
 * element inside it reads `var(token)` through `property`, so lengths come
 * back in px and colors in the browser's canonical form.
 */
async function token(
  scope: Locator,
  name: string,
  property: 'width' | 'color' | 'fontFamily' | 'fontSize' = 'width',
): Promise<string> {
  return scope.evaluate(
    (element, [tokenName, prop]) => {
      const probe = document.createElement('span')
      probe.style.position = 'absolute'
      probe.style.display = 'block'
      probe.style.setProperty(
        prop === 'fontFamily'
          ? 'font-family'
          : prop === 'fontSize'
            ? 'font-size'
            : prop,
        `var(${tokenName})`,
      )
      element.append(probe)
      const value = getComputedStyle(probe)[prop]
      probe.remove()
      return value
    },
    [name, property] as const,
  )
}

async function style(locator: Locator, property: string): Promise<string> {
  return locator.evaluate(
    (element, prop) => getComputedStyle(element).getPropertyValue(prop),
    property,
  )
}

test.describe('.ghost-prose', () => {
  for (const mode of modes) {
    for (const density of densities) {
      test(`covered elements read their tokens (${mode}, ${density} on <html>)`, async ({
        page,
        playgroundUrl,
      }) => {
        const article = await openFixture(page, playgroundUrl, {
          mode,
          density,
        })
        const id = (testId: string) => page.getByTestId(testId)

        const stackSm = await token(article, '--ghost-space-stack-sm')
        const stackMd = await token(article, '--ghost-space-stack-md')
        const stackLg = await token(article, '--ghost-space-stack-lg')
        const insetSm = await token(article, '--ghost-space-inset-sm')
        const insetMd = await token(article, '--ghost-space-inset-md')
        const insetLg = await token(article, '--ghost-space-inset-lg')
        const textDefault = await token(
          article,
          '--ghost-text-default',
          'color',
        )
        const textMuted = await token(article, '--ghost-text-muted', 'color')
        const borderDefault = await token(
          article,
          '--ghost-border-default',
          'color',
        )

        // Spacing follows the density on <html>.
        const expectedStackMd = {
          compact: '12px',
          comfortable: '16px',
          spacious: '20px',
        }[density]
        expect(stackMd).toBe(expectedStackMd)

        // Scope root.
        await expect(article).toHaveCSS(
          'font-size',
          await token(article, '--ghost-type-size-lg', 'fontSize'),
        )
        await expect(article).toHaveCSS('color', textDefault)
        await expect(article).toHaveCSS(
          'font-family',
          await token(article, '--ghost-type-family-sans', 'fontFamily'),
        )

        // Headings: sizes, weight, and the heading-binds-forward rhythm.
        const headingSizes = {
          'prose-h1': '--ghost-type-size-3xl',
          'prose-h2': '--ghost-type-size-2xl',
          'prose-h3': '--ghost-type-size-xl',
          'prose-h4': '--ghost-type-size-lg',
          'prose-h5': '--ghost-type-size-lg',
          'prose-h6': '--ghost-type-size-md',
        } as const
        for (const [testId, size] of Object.entries(headingSizes)) {
          await expect(id(testId)).toHaveCSS(
            'font-size',
            await token(article, size, 'fontSize'),
          )
          await expect(id(testId)).toHaveCSS('font-weight', '600')
        }
        await expect(id('prose-h6')).toHaveCSS('color', textMuted)
        await expect(id('prose-h2')).toHaveCSS('color', textDefault)
        await expect(id('prose-h2')).toHaveCSS(
          'margin-top',
          `${String(parseFloat(stackLg) * 2)}px`,
        )
        await expect(id('prose-h2')).toHaveCSS('margin-bottom', stackSm)
        await expect(id('prose-after-h2')).toHaveCSS('margin-top', stackSm)
        await expect(id('prose-after-h2')).toHaveCSS('margin-bottom', stackMd)
        // First child of the scope root has no block-start margin.
        await expect(id('prose-h1')).toHaveCSS('margin-top', '0px')

        // Lists.
        await expect(id('prose-ul')).toHaveCSS('padding-left', insetLg)
        await expect(id('prose-li')).toHaveCSS('margin-top', stackSm)
        await expect(id('prose-nested-ul')).toHaveCSS('margin-top', stackSm)
        expect(
          await id('prose-ol').evaluate((element) => [
            (element as HTMLOListElement).start,
            (element as HTMLOListElement).reversed,
            getComputedStyle(element).listStyleType,
          ]),
        ).toEqual([3, true, 'decimal'])

        // Inline code, keys, and bare pre read the mono token.
        const mono = await token(
          article,
          '--ghost-type-family-mono',
          'fontFamily',
        )
        const code = id('prose-code')
        await expect(code).toHaveCSS('font-family', mono)
        await expect(code).toHaveCSS(
          'background-color',
          await token(article, '--ghost-surface-muted-bg', 'color'),
        )
        await expect(code).toHaveCSS('overflow-wrap', 'anywhere')
        expect(parseFloat(await style(code, 'font-size'))).toBeCloseTo(
          parseFloat(await style(article, 'font-size')) * 0.875,
          2,
        )
        await expect(id('prose-kbd')).toHaveCSS('font-family', mono)

        const pre = id('prose-pre')
        await expect(pre).toHaveCSS('font-family', mono)
        await expect(pre).toHaveCSS(
          'background-color',
          await token(article, '--ghost-surface-subtle-bg', 'color'),
        )
        await expect(pre).toHaveCSS('border-top-color', borderDefault)
        await expect(pre).toHaveCSS('padding-top', insetMd)
        await expect(pre).toHaveCSS('overflow-x', 'auto')
        await expect(pre).toHaveCSS('direction', 'ltr')
        await expect(pre.locator('code')).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)',
        )

        // Links, marks, quotes, rules.
        await expect(id('prose-link')).toHaveCSS(
          'color',
          await token(article, '--ghost-text-primary', 'color'),
        )
        await expect(id('prose-link')).toHaveCSS(
          'text-decoration-line',
          'underline',
        )
        await expect(id('prose-mark')).toHaveCSS(
          'background-color',
          await token(article, '--ghost-status-warning-bg', 'color'),
        )
        await expect(id('prose-mark')).toHaveCSS(
          'color',
          await token(article, '--ghost-status-warning-fg', 'color'),
        )
        await expect(id('prose-abbr')).toHaveCSS(
          'text-decoration-style',
          'dotted',
        )
        await expect(id('prose-strong')).toHaveCSS('font-weight', '600')
        await expect(id('prose-dt')).toHaveCSS('font-weight', '600')
        await expect(id('prose-blockquote')).toHaveCSS(
          'border-left-color',
          await token(article, '--ghost-border-strong', 'color'),
        )
        await expect(id('prose-blockquote')).toHaveCSS('color', textMuted)
        await expect(id('prose-hr')).toHaveCSS(
          'border-top-color',
          borderDefault,
        )

        // Tables.
        const table = id('prose-table')
        await expect(table).toHaveCSS('border-collapse', 'collapse')
        expect((await table.boundingBox())?.width).toBeCloseTo(
          (await article.boundingBox())?.width ?? 0,
          0,
        )
        await expect(id('prose-th')).toHaveCSS('font-weight', '600')
        await expect(id('prose-th')).toHaveCSS('text-align', 'start')
        await expect(id('prose-td')).toHaveCSS('padding-top', insetSm)
        await expect(id('prose-tr')).toHaveCSS(
          'border-bottom-color',
          borderDefault,
        )
        await expect(id('prose-caption')).toHaveCSS('color', textMuted)
        await expect(id('prose-caption')).toHaveCSS('caption-side', 'top')

        // Media is capped at the content box.
        expect(
          (await id('prose-img').boundingBox())?.width,
        ).toBeLessThanOrEqual((await article.boundingBox())?.width ?? 0)
        await expect(id('prose-figcaption')).toHaveCSS('color', textMuted)
        await expect(id('prose-figcaption')).toHaveCSS(
          'font-size',
          await token(article, '--ghost-type-size-sm', 'fontSize'),
        )
      })
    }
  }

  test('color modes change the painted colors without mode branches', async ({
    page,
    playgroundUrl,
  }) => {
    const colors: Record<Mode, string[]> = { light: [], dark: [] }
    for (const mode of modes) {
      const article = await openFixture(page, playgroundUrl, { mode })
      colors[mode] = [
        await style(article, 'color'),
        await style(page.getByTestId('prose-link'), 'color'),
        await style(page.getByTestId('prose-code'), 'background-color'),
      ]
    }
    for (let index = 0; index < colors.light.length; index += 1) {
      expect(colors.dark[index]).not.toBe(colors.light[index])
    }
  })

  test('embedded components keep their own recipes and get block spacing', async ({
    page,
    playgroundUrl,
  }) => {
    const article = await openFixture(page, playgroundUrl)
    const id = (testId: string) => page.getByTestId(testId)
    const stackMd = await token(article, '--ghost-space-stack-md')
    const sans = await token(article, '--ghost-type-family-sans', 'fontFamily')

    // Themed GhostTable (div.ghost-themed-scope wrapper): its recipe paints
    // the cells, prose paints nothing inside, but the table gets spacing.
    const table = page.locator('table[data-testid="embedded-table"]')
    await expect(table).toHaveCSS('margin-top', stackMd)
    await expect(table).toHaveCSS('margin-bottom', stackMd)
    await expect(id('embedded-th')).toHaveCSS(
      'font-size',
      await token(article, '--ghost-type-size-xs', 'fontSize'),
    )
    await expect(id('embedded-td')).toHaveCSS(
      'padding-left',
      await token(article, '--ghost-space-inset-md'),
    )

    // GhostScrollArea root is a direct [data-part] child: spacing only. The
    // plain table inside it is past the limit, so prose cell padding is absent.
    await expect(id('embedded-scroll-area')).toHaveCSS('margin-top', stackMd)
    expect(await style(id('embedded-scroll-td'), 'padding-top')).not.toBe(
      await token(article, '--ghost-space-inset-sm'),
    )

    // Themed GhostCodeBlock (display: contents wrapper): its root takes
    // spacing, and its `<pre>` viewport is past the limit, so the bare `pre`
    // prose rule (border, overflow) never doubles the block's own surface.
    const codeBlock = id('embedded-code-block')
    await expect(codeBlock).toHaveCSS('margin-top', stackMd)
    await expect(codeBlock).toHaveCSS('margin-bottom', stackMd)
    await expect(codeBlock).toHaveCSS('font-family', sans)
    const codeViewport = codeBlock.locator('> [data-part="viewport"]')
    await expect(codeViewport).toHaveCSS('border-top-style', 'none')
    await expect(codeViewport).toHaveCSS('margin-top', '0px')

    // Inline components in a paragraph keep their recipes.
    await expect(id('embedded-link')).toHaveCSS('display', 'inline-flex')
    await expect(id('embedded-link')).toHaveCSS(
      'color',
      await token(article, '--ghost-action-primary-bg', 'color'),
    )
    await expect(id('embedded-kbd')).toHaveCSS('font-family', sans)

    // `.ghost-not-prose` stops prose; the paragraphs around it space it.
    await expect(id('not-prose-h2')).toHaveCSS('font-weight', '700')
    expect(await style(id('not-prose-h2'), 'font-size')).not.toBe(
      await token(article, '--ghost-type-size-2xl', 'fontSize'),
    )
    await expect(id('prose-after-not-prose')).toHaveCSS('margin-top', stackMd)
  })

  test('the class on a component part, or inside one, restores prose', async ({
    page,
    playgroundUrl,
  }) => {
    const article = await openFixture(page, playgroundUrl)
    const id = (testId: string) => page.getByTestId(testId)
    const h2Size = await token(article, '--ghost-type-size-2xl', 'fontSize')
    const mono = await token(article, '--ghost-type-family-mono', 'fontFamily')

    await expect(id('prose-on-part')).toHaveAttribute('data-part', 'content')
    await expect(id('prose-on-part-h2')).toHaveCSS('font-size', h2Size)
    await expect(id('prose-on-part-code')).toHaveCSS('font-family', mono)
    // A component root inside that part still stops prose.
    await expect(id('prose-on-part-kbd')).toHaveCSS(
      'font-family',
      await token(article, '--ghost-type-family-sans', 'fontFamily'),
    )

    await expect(id('prose-on-scroll-area')).toHaveAttribute(
      'data-part',
      'root',
    )
    await expect(id('prose-on-scroll-area-h2')).toHaveCSS('font-size', h2Size)

    // Only GhostVue's own part shells continue prose; another library's
    // `data-part` children inside a `.ghost-prose` part still stop it.
    for (const testId of ['third-party-inner-h2', 'third-party-viewport-h2']) {
      await expect(id(testId)).toHaveCSS('font-weight', '700')
      expect(await style(id(testId), 'font-size')).not.toBe(h2Size)
    }

    await expect(id('prose-in-part-h2')).toHaveCSS('font-size', h2Size)
    await expect(id('prose-in-part-code')).toHaveCSS('font-family', mono)
  })

  test("a consumer's bare element selector overrides prose", async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl)
    await page.addStyleTag({
      content: 'h2 { font-size: 11px; margin-top: 3px; } code { color: red; }',
    })
    await expect(page.getByTestId('prose-h2')).toHaveCSS('font-size', '11px')
    await expect(page.getByTestId('prose-h2')).toHaveCSS('margin-top', '3px')
    await expect(page.getByTestId('prose-code')).toHaveCSS(
      'color',
      'rgb(255, 0, 0)',
    )
  })

  test('the scroll margin custom property offsets heading targets', async ({
    page,
    playgroundUrl,
  }) => {
    const article = await openFixture(page, playgroundUrl)
    await expect(page.getByTestId('prose-h2')).toHaveCSS(
      'scroll-margin-top',
      '0px',
    )
    await article.evaluate((element) => {
      element.style.setProperty('--ghost-prose-scroll-margin', '4rem')
    })
    await expect(page.getByTestId('prose-h2')).toHaveCSS(
      'scroll-margin-top',
      '64px',
    )
  })

  test('long inline code wraps at 320px', async ({ page, playgroundUrl }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await openFixture(page, playgroundUrl)
    const paragraph = page.getByTestId('prose-long-code-p')
    expect(
      await paragraph.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true)
    expect(
      await page
        .getByTestId('prose-long-code')
        .evaluate((element) => element.getClientRects().length),
    ).toBeGreaterThan(1)
  })

  test('logical properties mirror in a right-to-left article', async ({
    page,
    playgroundUrl,
  }) => {
    const article = await openFixture(page, playgroundUrl)
    await article.evaluate((element) => {
      element.setAttribute('dir', 'rtl')
    })
    const id = (testId: string) => page.getByTestId(testId)
    const insetLg = await token(article, '--ghost-space-inset-lg')

    await expect(id('prose-ul')).toHaveCSS('padding-right', insetLg)
    await expect(id('prose-ul')).toHaveCSS('padding-left', '0px')
    await expect(id('prose-blockquote')).toHaveCSS('border-left-width', '0px')
    expect(
      parseFloat(await style(id('prose-blockquote'), 'border-right-width')),
    ).toBeGreaterThan(0)
    await expect(id('prose-dd')).toHaveCSS('margin-right', insetLg)
    // Code stays left to right.
    await expect(id('prose-pre')).toHaveCSS('direction', 'ltr')
  })

  for (const mode of modes) {
    test(`has no axe violations (${mode})`, async ({ page, playgroundUrl }) => {
      await openFixture(page, playgroundUrl, { mode })
      await expectNoAxeViolations(page, { include: 'main' })
    })
  }

  for (const mode of modes) {
    for (const density of densities) {
      test(`the sample article renders with prose on the examples route (${mode}, ${density})`, async ({
        page,
        playgroundUrl,
      }) => {
        const preview = await waitForExamplePreview(
          page,
          playgroundUrl,
          'prose/release-notes',
          { mode, density },
        )
        const article = preview.locator('article.ghost-prose')
        await expect(article).toBeVisible()
        const cell = article.locator('td').first()
        // Row hairlines only; the route's plain-table grid stays out.
        await expect(cell).toHaveCSS('border-left-style', 'none')
        await expect(cell).toHaveCSS(
          'padding-top',
          await token(article, '--ghost-space-inset-sm'),
        )
        await expect(article.locator('h3').first()).toHaveCSS(
          'font-size',
          await token(article, '--ghost-type-size-xl', 'fontSize'),
        )
        await expect(article.locator('li code').first()).toHaveCSS(
          'font-family',
          await token(article, '--ghost-type-family-mono', 'fontFamily'),
        )
        // The embedded alert keeps its recipe and takes block spacing.
        const alert = article.locator('> [data-part="root"]')
        await expect(alert).toHaveCount(1)
        await expect(alert).toHaveCSS(
          'margin-top',
          await token(article, '--ghost-space-stack-md'),
        )
      })
    }
  }

  test.describe('density below <html>', () => {
    // Density set on the prose element itself, or on a plain ancestor,
    // reaches prose spacing through the inherited stack tokens.
    for (const testId of ['prose-density-self-p', 'prose-density-ancestor-p']) {
      test(`applies to ${testId}`, async ({ page, playgroundUrl }) => {
        await openFixture(page, playgroundUrl)
        await expect(page.getByTestId(testId)).toHaveCSS('margin-top', '20px')
      })
    }

    /*
     * Known token-sheet bug, documented on the prose page: while an ancestor
     * pins `data-ghost-mode` (the docs and examples hosts pin it on <html>),
     * the generated mode rules sit in `@scope` and win by proximity on every
     * nested token host (`.ghost-theme` / `[data-ghost-theme]`), so a
     * `data-ghost-density` on that same host is ignored. These are expected
     * failures until the token fix lands; then drop `test.fail`.
     */
    for (const testId of [
      'prose-density-host-self-p',
      'prose-density-host-ancestor-p',
    ]) {
      test(`applies to ${testId} (expected failure until the nested density fix)`, async ({
        page,
        playgroundUrl,
      }) => {
        test.fail()
        await openFixture(page, playgroundUrl)
        await expect(page.getByTestId(testId)).toHaveCSS('margin-top', '20px', {
          timeout: 1_000,
        })
      })
    }
  })
})
