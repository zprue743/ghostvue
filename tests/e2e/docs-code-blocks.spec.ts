import { expect, test, type Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

function channelDistance(
  left: readonly [number, number, number],
  right: readonly [number, number, number],
): number {
  return Math.hypot(left[0] - right[0], left[1] - right[1], left[2] - right[2])
}

function relativeLuminance(rgb: readonly [number, number, number]): number {
  const linear = (channel: number) => {
    const srgb = channel / 255
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  }
  return (
    0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2])
  )
}

function contrastRatio(
  left: readonly [number, number, number],
  right: readonly [number, number, number],
): number {
  const first = relativeLuminance(left)
  const second = relativeLuminance(right)
  const lighter = Math.max(first, second)
  const darker = Math.min(first, second)
  return (lighter + 0.05) / (darker + 0.05)
}

const FLAGSHIP_THEMES = ['default', 'calm', 'vibrant', 'mono'] as const

/** OKLab chroma and hue angle (degrees) of an 8-bit sRGB colour. */
function oklabChromaHue(rgb: readonly [number, number, number]): {
  chroma: number
  hue: number
} {
  const linear = (channel: number) => {
    const srgb = channel / 255
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  }
  const red = linear(rgb[0])
  const green = linear(rgb[1])
  const blue = linear(rgb[2])
  const l = Math.cbrt(
    0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue,
  )
  const m = Math.cbrt(
    0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue,
  )
  const s = Math.cbrt(
    0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue,
  )
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return {
    chroma: Math.hypot(a, b),
    hue: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360,
  }
}

function hueDistance(left: number, right: number): number {
  const distance = Math.abs(left - right) % 360
  return distance > 180 ? 360 - distance : distance
}

interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

function boxesIntersect(first: Box, second: Box): boolean {
  return (
    first.left < second.right &&
    second.left < first.right &&
    first.top < second.bottom &&
    second.top < first.bottom
  )
}

const STANDALONE_FENCE =
  '.vp-doc div[class*="language-"]:not(.ghost-example__source div)'

/**
 * Viewport boxes of each visible standalone fence's first code line (the text
 * itself, not the full-width line box) and of its language label and copy
 * control.
 */
async function fenceChromeBoxes(page: Page): Promise<
  {
    label: string
    firstLine: Box
    lang: Box | null
    copy: Box | null
    scrollable: boolean
  }[]
> {
  return page.evaluate((selector) => {
    const toBox = (rect: DOMRect) => ({
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
    })
    const visibleBox = (element: Element | null) => {
      if (!element) return null
      const rect = element.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0 ? toBox(rect) : null
    }
    return [...document.querySelectorAll(selector)].flatMap((fence) => {
      const pre = fence.querySelector(':scope > pre')
      const line =
        pre?.querySelector('code .line') ?? pre?.querySelector('code')
      if (!pre || !line || fence.getClientRects().length === 0) return []
      const range = document.createRange()
      range.selectNodeContents(line)
      const lang = fence.querySelector(':scope > span.lang')
      return [
        {
          label: lang?.textContent.trim() ?? '',
          firstLine: toBox(range.getBoundingClientRect()),
          lang: lang?.textContent.trim() ? visibleBox(lang) : null,
          copy: visibleBox(fence.querySelector(':scope > button.copy')),
          scrollable: pre.scrollWidth > pre.clientWidth,
        },
      ]
    })
  }, STANDALONE_FENCE)
}

test.describe('docs code blocks', () => {
  test('dark fences follow the navy canvas and keep Shiki readable', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.emulateMedia({
        colorScheme: 'dark',
        reducedMotion: 'reduce',
      })
      await page.goto(`${docs.url}/components/button.html`)

      await openExampleSource(page, 'button/themed')
      const source = exampleSourceBlock(page, 'button/themed')
      await expect(source).toBeVisible()
      await expect
        .poll(async () =>
          page.evaluate(() =>
            document.documentElement.classList.contains('dark')
              ? 'dark'
              : 'light',
          ),
        )
        .toBe('dark')

      const colors = await page.evaluate(() => {
        const toSrgb = (cssColor: string): [number, number, number] => {
          // Chromium keeps color-mix() as oklch(); canvas 2D resolves sRGB.
          const canvas = document.createElement('canvas')
          canvas.width = 1
          canvas.height = 1
          const context = canvas.getContext('2d')
          if (!context) {
            throw new Error('2D canvas context is required to resolve colors')
          }
          context.fillStyle = cssColor
          context.fillRect(0, 0, 1, 1)
          // A 1x1 image always has four channels.
          const [red = 0, green = 0, blue = 0] = context.getImageData(
            0,
            0,
            1,
            1,
          ).data
          return [red, green, blue]
        }
        const root = document.documentElement
        const block = document.querySelector(
          '[data-example-id="button/themed"] [data-testid="ghost-example-source"] > div[class*="language-"]',
        )
        const span = block?.querySelector('.vp-code span[style*="--shiki-"]')
        const pageBg = getComputedStyle(root).backgroundColor
        const codeBlockBg = block ? getComputedStyle(block).backgroundColor : ''
        const tokenColor = span ? getComputedStyle(span).color : ''
        return {
          pageBg: toSrgb(pageBg),
          codeBlockBg: toSrgb(codeBlockBg),
          tokenColor: toSrgb(tokenColor),
        }
      })

      const pageBg = colors.pageBg
      const codeBlockBg = colors.codeBlockBg
      const tokenColor = colors.tokenColor
      // Calm dark canvas is ink navy; the dark-tuned muted ramp is grey-green.
      const mutedGreyGreen = [45, 50, 51] as const

      expect(pageBg[2]).toBeGreaterThan(pageBg[1])
      expect(channelDistance(codeBlockBg, pageBg)).toBeLessThan(
        channelDistance(codeBlockBg, mutedGreyGreen),
      )
      expect(codeBlockBg[2]).toBeGreaterThan(codeBlockBg[1])
      expect(contrastRatio(tokenColor, codeBlockBg)).toBeGreaterThanOrEqual(4.5)
    } finally {
      await docs.close()
    }
  })

  test('light fences keep Shiki tokens at least 4.5:1', async ({ page }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.emulateMedia({
        colorScheme: 'light',
        reducedMotion: 'reduce',
      })
      await page.goto(`${docs.url}/components/button.html`)

      await openExampleSource(page, 'button/themed')
      const source = exampleSourceBlock(page, 'button/themed')
      await expect(source).toBeVisible()
      await expect
        .poll(async () =>
          page.evaluate(() =>
            document.documentElement.classList.contains('dark')
              ? 'dark'
              : 'light',
          ),
        )
        .toBe('light')

      const colors = await page.evaluate(() => {
        const toSrgb = (cssColor: string): [number, number, number] => {
          const canvas = document.createElement('canvas')
          canvas.width = 1
          canvas.height = 1
          const context = canvas.getContext('2d')
          if (!context) {
            throw new Error('2D canvas context is required to resolve colors')
          }
          context.fillStyle = cssColor
          context.fillRect(0, 0, 1, 1)
          // A 1x1 image always has four channels.
          const [red = 0, green = 0, blue = 0] = context.getImageData(
            0,
            0,
            1,
            1,
          ).data
          return [red, green, blue]
        }
        const block = document.querySelector(
          '[data-example-id="button/themed"] [data-testid="ghost-example-source"] > div[class*="language-"]',
        )
        const span = block?.querySelector('.vp-code span[style*="--shiki-"]')
        const codeBlockBg = block ? getComputedStyle(block).backgroundColor : ''
        const tokenColor = span ? getComputedStyle(span).color : ''
        return {
          codeBlockBg: toSrgb(codeBlockBg),
          tokenColor: toSrgb(tokenColor),
        }
      })

      expect(
        contrastRatio(colors.tokenColor, colors.codeBlockBg),
      ).toBeGreaterThanOrEqual(4.5)
    } finally {
      await docs.close()
    }
  })

  test('light fences stay darker than the page canvas', async ({ page }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.emulateMedia({
        colorScheme: 'light',
        reducedMotion: 'reduce',
      })
      await page.goto(`${docs.url}/components/button.html`)

      await openExampleSource(page, 'button/themed')
      const source = exampleSourceBlock(page, 'button/themed')
      await expect(source).toBeVisible()

      const colors = await page.evaluate(() => {
        const toSrgb = (cssColor: string): [number, number, number] => {
          const canvas = document.createElement('canvas')
          canvas.width = 1
          canvas.height = 1
          const context = canvas.getContext('2d')
          if (!context) {
            throw new Error('2D canvas context is required to resolve colors')
          }
          context.fillStyle = cssColor
          context.fillRect(0, 0, 1, 1)
          // A 1x1 image always has four channels.
          const [red = 0, green = 0, blue = 0] = context.getImageData(
            0,
            0,
            1,
            1,
          ).data
          return [red, green, blue]
        }
        const root = document.documentElement
        const block = document.querySelector(
          '[data-example-id="button/themed"] [data-testid="ghost-example-source"] > div[class*="language-"]',
        )
        const codeBlockBg = block ? getComputedStyle(block).backgroundColor : ''
        const pageBg = getComputedStyle(root).backgroundColor
        return {
          codeBlockBg: toSrgb(codeBlockBg),
          pageBg: toSrgb(pageBg),
        }
      })

      expect(
        channelDistance(colors.codeBlockBg, colors.pageBg),
      ).toBeGreaterThan(8)
    } finally {
      await docs.close()
    }
  })

  test('dark preview stage and elevated card stay distinct from page canvas', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.emulateMedia({
        colorScheme: 'dark',
        reducedMotion: 'reduce',
      })
      await page.goto(`${docs.url}/components/card.html`)

      const preview = page
        .locator('[data-example-id="card/themed"]')
        .getByTestId('ghost-example-preview')
      await expect(preview).toBeVisible()
      const card = preview.locator('.ghost-card').first()
      await expect(card).toBeVisible()

      const colors = await page.evaluate(() => {
        const toSrgb = (cssColor: string): [number, number, number] => {
          const canvas = document.createElement('canvas')
          canvas.width = 1
          canvas.height = 1
          const context = canvas.getContext('2d')
          if (!context) {
            throw new Error('2D canvas context is required to resolve colors')
          }
          context.fillStyle = cssColor
          context.fillRect(0, 0, 1, 1)
          // A 1x1 image always has four channels.
          const [red = 0, green = 0, blue = 0] = context.getImageData(
            0,
            0,
            1,
            1,
          ).data
          return [red, green, blue]
        }
        const previewEl = document.querySelector(
          '[data-example-id="card/themed"] [data-testid="ghost-example-preview"]',
        )
        const cardEl = previewEl?.querySelector('.ghost-card')
        return {
          pageBg: toSrgb(
            getComputedStyle(document.documentElement).backgroundColor,
          ),
          previewBg: toSrgb(
            previewEl ? getComputedStyle(previewEl).backgroundColor : '',
          ),
          cardBg: toSrgb(
            cardEl ? getComputedStyle(cardEl).backgroundColor : '',
          ),
        }
      })

      expect(channelDistance(colors.previewBg, colors.pageBg)).toBeGreaterThan(
        6,
      )
      expect(channelDistance(colors.cardBg, colors.previewBg)).toBeGreaterThan(
        6,
      )
      expect(colors.previewBg[2]).toBeGreaterThan(colors.previewBg[1])
      expect(colors.cardBg[2]).toBeGreaterThan(colors.cardBg[1])
    } finally {
      await docs.close()
    }
  })

  test('standalone fences and DemoPreview share unified Shiki framing and copy-to-checkmark control', async ({
    browser,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    const context = await browser.newContext()
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const page = await context.newPage()

    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`${docs.url}/getting-started.html`)

      const fence = page
        .locator(
          '.vp-doc div[class*="language-"]:not(.ghost-example__source div)',
        )
        .first()
      await expect(fence).toBeVisible()

      const metrics = await fence.evaluate((el) => {
        const fenceStyle = getComputedStyle(el)
        const probe = document.createElement('div')
        probe.style.borderRadius = 'var(--ghost-radius-lg)'
        el.append(probe)
        const expectedRadius = getComputedStyle(probe).borderTopLeftRadius
        probe.remove()
        const codeEl = el.querySelector('pre code')
        const codeStyle = codeEl ? getComputedStyle(codeEl) : null
        const copyBtn = el.querySelector('button.copy')
        const copyStyle = copyBtn ? getComputedStyle(copyBtn) : null
        return {
          borderWidth: fenceStyle.borderTopWidth,
          borderRadius: fenceStyle.borderTopLeftRadius,
          expectedRadius,
          fontSize: codeStyle?.fontSize ?? '',
          lineHeight: codeStyle?.lineHeight ?? '',
          copyWidth: copyStyle?.width ?? '',
          copyHeight: copyStyle?.height ?? '',
          copyRadius: copyStyle?.borderTopLeftRadius ?? '',
        }
      })

      expect(metrics.borderWidth).toBe('1px')
      expect(Number.parseFloat(metrics.borderRadius)).toBeGreaterThan(0)
      expect(metrics.borderRadius).toBe(metrics.expectedRadius)
      expect(metrics.fontSize).toBe('13px')
      expect(Number.parseFloat(metrics.lineHeight)).toBeCloseTo(13 * 1.6, 0)
      expect(metrics.copyWidth).toBe('28px')
      expect(metrics.copyHeight).toBe('28px')
      expect(metrics.copyRadius).toBe('6px')

      const copyBtn = fence.locator('button.copy')
      const status = fence.getByRole('status')
      await expect(copyBtn.locator('.ghost-copy-icon__copy')).toHaveCount(1)
      await expect(copyBtn.locator('.ghost-copy-icon__check')).toHaveCount(1)

      await copyBtn.focus()
      await page.keyboard.press('Enter')
      await expect(copyBtn).toHaveClass(/\bcopied\b/)
      await expect(status).toHaveText('Copied')
      await expect(copyBtn).toBeFocused()

      const axe = await new AxeBuilder({ page })
        .include('.vp-doc div[class*="language-"]')
        .analyze()
      expect(axe.violations).toEqual([])
    } finally {
      await context.close()
      await docs.close()
    }
  })

  test('example Copy sits in the source strip at the same spot as a plain fence copy', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/button.html`)
      const example = page.locator('[data-example-id="button/themed"]')

      // The card header holds Code and Width, never Copy.
      await expect(
        example
          .locator('.ghost-example__toolbar')
          .getByRole('button', { name: /copy/i }),
      ).toHaveCount(0)

      await openExampleSource(page, 'button/themed')
      const sourceFence = exampleSourceBlock(page, 'button/themed')
      const region = example.getByTestId('ghost-example-source')
      const copyBtn = example.getByRole('button', {
        name: 'Copy Themed source',
      })
      await expect(copyBtn).toBeVisible()
      // One copy control per example: the fence's own VP button stays hidden.
      await expect(region.getByRole('button', { name: /^Copy/ })).toHaveCount(1)
      await expect(sourceFence.locator('button.copy')).toBeHidden()

      const fence = page.locator(STANDALONE_FENCE).first()
      await expect(fence).toBeVisible()

      /*
       * Offsets from each code block's inner top-right corner (inside its
       * border): the plain fence div, and the example's source strip. The
       * strip is the top of the example's code block; a playground note can
       * sit above it.
       */
      const [fencePlacement, examplePlacement] = await page.evaluate(
        ({ fenceSelector, exampleId }) => {
          const measure = (
            block: Element | null,
            button: Element | null | undefined,
            label: Element | null | undefined,
          ) => {
            if (!block || !button || !label) throw new Error('missing part')
            const box = block.getBoundingClientRect()
            const innerTop = box.top + block.clientTop
            const innerLeft = box.left + block.clientLeft
            const innerRight = innerLeft + block.clientWidth
            const btn = button.getBoundingClientRect()
            const style = getComputedStyle(button)
            return {
              top: Math.round(btn.top - innerTop),
              right: Math.round(innerRight - btn.right),
              labelLeft: Math.round(
                label.getBoundingClientRect().left - innerLeft,
              ),
              width: style.width,
              height: style.height,
              radius: style.borderTopLeftRadius,
              color: style.color,
            }
          }
          const plain = document.querySelector(fenceSelector)
          const strip = document.querySelector(
            `[data-example-id="${exampleId}"] [data-testid="ghost-example-source-strip"]`,
          )
          return [
            measure(
              plain,
              plain?.querySelector(':scope > button.copy'),
              plain?.querySelector(':scope > span.lang'),
            ),
            measure(
              strip,
              strip?.querySelector('.ghost-example__copy'),
              strip?.querySelector('.ghost-example__source-label'),
            ),
          ]
        },
        { fenceSelector: STANDALONE_FENCE, exampleId: 'button/themed' },
      )

      expect(examplePlacement).toEqual(fencePlacement)
      expect(examplePlacement).toMatchObject({
        width: '28px',
        height: '28px',
        radius: '6px',
      })
      await expect(
        example
          .getByTestId('ghost-example-source-strip')
          .locator('.ghost-example__source-label'),
      ).toHaveText('themed.vue')

      // The fence sits flush under the strip, without its own card chrome.
      const fenceChrome = await sourceFence.evaluate((el) => {
        const style = getComputedStyle(el)
        return {
          borderWidth: style.borderTopWidth,
          borderRadius: style.borderTopLeftRadius,
        }
      })
      expect(fenceChrome).toEqual({ borderWidth: '0px', borderRadius: '0px' })

      // Same hover and focus ring as the plain fence control.
      const ring = async (button: typeof copyBtn) => {
        await button.focus()
        await page.keyboard.press('Shift+Tab')
        await page.keyboard.press('Tab')
        await expect(button).toBeFocused()
        // Read settled colors: the controls transition background and border
        // after a focus change, and a mid-transition value differs by control.
        await button.evaluate((el) =>
          Promise.all(
            el.getAnimations().map((animation) => animation.finished),
          ),
        )
        return button.evaluate((el) => {
          const style = getComputedStyle(el)
          return {
            outlineWidth: style.outlineWidth,
            outlineStyle: style.outlineStyle,
            outlineOffset: style.outlineOffset,
            borderColor: style.borderTopColor,
            background: style.backgroundColor,
          }
        })
      }
      expect(await ring(copyBtn)).toEqual(
        await ring(fence.locator('button.copy')),
      )
    } finally {
      await docs.close()
    }
  })

  for (const viewport of [360, 390, 1440] as const) {
    test(`example source strip never covers code at ${String(viewport)}px`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.setViewportSize({ width: viewport, height: 900 })
        await page.goto(`${docs.url}/components/button.html`)
        await openExampleSource(page, 'button/themed')
        const example = page.locator('[data-example-id="button/themed"]')
        const strip = example.getByTestId('ghost-example-source-strip')
        const pre = exampleSourceBlock(page, 'button/themed').locator('pre')
        await expect(strip).toBeVisible()

        const stripBox = await strip.boundingBox()
        const preBox = await pre.boundingBox()
        expect(stripBox).not.toBeNull()
        expect(preBox).not.toBeNull()
        if (!stripBox || !preBox) return
        expect(preBox.y).toBeGreaterThanOrEqual(stripBox.y + stripBox.height)

        // Long lines scroll inside `pre`; the strip stays put.
        const scroll = await pre.evaluate((el) => {
          el.scrollLeft = 200
          el.scrollTop = 200
          return {
            canScrollX: el.scrollWidth > el.clientWidth,
            maxBlock: getComputedStyle(el).maxBlockSize,
          }
        })
        expect(scroll.maxBlock).not.toBe('none')
        expect(await strip.boundingBox()).toEqual(stripBox)
        if (viewport < 1440) expect(scroll.canScrollX).toBe(true)
      } finally {
        await docs.close()
      }
    })
  }

  for (const mode of ['light', 'dark'] as const) {
    test(`${mode} fences and inline code keep the surface hue in every flagship theme`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
        await page.goto(`${docs.url}/getting-started.html`)

        for (const theme of FLAGSHIP_THEMES) {
          await page.evaluate((next) => {
            localStorage.setItem('ghost-docs-theme', next)
          }, theme)
          await page.reload()
          await expect(page.locator('html')).toHaveAttribute(
            'data-ghost-theme',
            theme,
          )
          await expect(page.locator(STANDALONE_FENCE).first()).toBeVisible()

          const colors = await page.evaluate((selector) => {
            const toSrgb = (cssColor: string): [number, number, number] => {
              // Chromium keeps color-mix() unresolved; canvas 2D resolves sRGB.
              const canvas = document.createElement('canvas')
              canvas.width = 1
              canvas.height = 1
              const context = canvas.getContext('2d')
              if (!context) {
                throw new Error(
                  '2D canvas context is required to resolve colors',
                )
              }
              context.fillStyle = cssColor
              context.fillRect(0, 0, 1, 1)
              // A 1x1 image always has four channels.
              const [red = 0, green = 0, blue = 0] = context.getImageData(
                0,
                0,
                1,
                1,
              ).data
              return [red, green, blue]
            }
            const fence = document.querySelector(selector)
            const inlineCode = document.querySelector('.vp-doc p > code')
            if (!fence || !inlineCode) {
              throw new Error('Expected a code fence and inline code')
            }
            const probe = document.createElement('div')
            probe.style.backgroundColor = 'var(--ghost-surface-muted-bg)'
            document.body.append(probe)
            const surface = toSrgb(getComputedStyle(probe).backgroundColor)
            probe.remove()
            const tokenColors = new Set<string>()
            for (const token of document.querySelectorAll(
              `${selector} .vp-code span[style*="--shiki-"]`,
            )) {
              tokenColors.add(getComputedStyle(token).color)
            }
            return {
              surface,
              fence: toSrgb(getComputedStyle(fence).backgroundColor),
              inlineCode: toSrgb(getComputedStyle(inlineCode).backgroundColor),
              tokens: [...tokenColors].map(toSrgb),
            }
          }, STANDALONE_FENCE)

          // The muted surface is the tinted end of the code surface mix, so it
          // names the hue the theme's neutrals carry. A fence that drifts to
          // another hue (pink at hue 0 when the mix loses its hue) fails here.
          const surface = oklabChromaHue(colors.surface)
          for (const [name, rgb] of [
            ['fence', colors.fence],
            ['inline code', colors.inlineCode],
          ] as const) {
            const code = oklabChromaHue(rgb)
            const context = `${theme} ${mode} ${name} rgb(${rgb.join(', ')}) against surface rgb(${colors.surface.join(', ')})`
            if (surface.chroma < 0.002) {
              // Achromatic theme (mono): the code surface must stay grey too.
              expect(code.chroma, context).toBeLessThan(0.002)
            } else {
              expect(hueDistance(code.hue, surface.hue), context).toBeLessThan(
                45,
              )
            }
          }

          // Every Shiki token on the page clears AA on the neutral surface;
          // the stock GitHub palettes do not (see `code-token-contrast.ts`).
          expect(colors.tokens.length).toBeGreaterThan(0)
          for (const token of colors.tokens) {
            expect(
              contrastRatio(token, colors.fence),
              `${theme} ${mode} token rgb(${token.join(', ')}) on fence rgb(${colors.fence.join(', ')})`,
            ).toBeGreaterThanOrEqual(4.5)
          }
        }
      } finally {
        await docs.close()
      }
    })
  }

  for (const width of [360, 390, 1440]) {
    test(`language label and copy control stay off the code at ${String(width)}px`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ reducedMotion: 'reduce' })

        for (const path of [
          '/getting-started.html',
          '/themes/define-theme.html',
        ]) {
          await page.goto(`${docs.url}${path}`)
          await expect(page.locator(STANDALONE_FENCE).first()).toBeVisible()
          // The copy control is hydrated; wait for it before measuring.
          await expect(
            page.locator(`${STANDALONE_FENCE} > button.copy`).first(),
          ).toHaveAttribute('aria-label', /^Copy/)

          const fences = await fenceChromeBoxes(page)
          expect(fences.length).toBeGreaterThan(0)
          for (const fence of fences) {
            const context = `${path} ${fence.label || 'plain'} fence`
            expect(fence.copy, `${context} copy control`).not.toBeNull()
            if (fence.label) {
              expect(fence.lang, `${context} label`).not.toBeNull()
            }
            for (const chrome of [fence.lang, fence.copy]) {
              if (!chrome) continue
              expect(boxesIntersect(fence.firstLine, chrome), context).toBe(
                false,
              )
            }
          }
        }
      } finally {
        await docs.close()
      }
    })
  }

  test('a long first line scrolls under a fixed header strip at 360px', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.setViewportSize({ width: 360, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`${docs.url}/getting-started.html`)
      await expect(
        page.locator(`${STANDALONE_FENCE} > button.copy`).first(),
      ).toHaveAttribute('aria-label', /^Copy/)

      const before = await fenceChromeBoxes(page)
      const index = before.findIndex((fence) => fence.scrollable)
      expect(index, 'a fence with an overflowing line').toBeGreaterThanOrEqual(
        0,
      )

      const fence = page.locator(STANDALONE_FENCE).nth(index)
      const scrollLeft = await fence.locator('> pre').evaluate((pre) => {
        pre.scrollLeft = pre.scrollWidth
        return pre.scrollLeft
      })
      expect(scrollLeft).toBeGreaterThan(0)

      const after = (await fenceChromeBoxes(page))[index]
      const previous = before[index]
      if (!after || !previous) throw new Error('the scrolled fence is missing')
      expect(after.firstLine.left).toBeLessThan(previous.firstLine.left)
      expect(after.lang).toEqual(previous.lang)
      expect(after.copy).toEqual(previous.copy)
      for (const chrome of [after.lang, after.copy]) {
        expect(chrome).not.toBeNull()
        if (chrome) expect(boxesIntersect(after.firstLine, chrome)).toBe(false)
      }
    } finally {
      await docs.close()
    }
  })

  test('copy control shows an unclipped focus ring inside the header strip', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.setViewportSize({ width: 390, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`${docs.url}/getting-started.html`)

      const fence = page.locator(STANDALONE_FENCE).first()
      const copyBtn = fence.locator('> button.copy')
      await expect(copyBtn).toHaveAttribute('aria-label', /^Copy/)

      // Arrive by keyboard so the ring is the `:focus-visible` one.
      await copyBtn.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      await expect(copyBtn).toBeFocused()

      const ring = await copyBtn.evaluate((button) => {
        const style = getComputedStyle(button)
        const reach =
          Number.parseFloat(style.outlineWidth) +
          Number.parseFloat(style.outlineOffset)
        const rect = button.getBoundingClientRect()
        const host = button.parentElement?.getBoundingClientRect()
        return {
          style: style.outlineStyle,
          width: style.outlineWidth,
          // The fence clips overflow, so the ring must fit inside its box.
          fits:
            host !== undefined &&
            rect.top - reach >= host.top &&
            rect.right + reach <= host.right,
        }
      })
      expect(ring.style).toBe('solid')
      expect(ring.width).toBe('2px')
      expect(ring.fits).toBe(true)
    } finally {
      await docs.close()
    }
  })

  test('example source drops the floating label and keeps the fence flush', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/button.html`)
      await openExampleSource(page, 'button/themed')
      const sourceFence = exampleSourceBlock(page, 'button/themed')
      await expect(sourceFence).toBeVisible()

      // The example card header owns Code and Copy, so the fence has no strip.
      await expect(sourceFence.locator('> span.lang')).toBeHidden()
      await expect(sourceFence.locator('> button.copy')).toBeHidden()
      await expect(sourceFence).toHaveCSS('padding-top', '0px')
    } finally {
      await docs.close()
    }
  })
})
