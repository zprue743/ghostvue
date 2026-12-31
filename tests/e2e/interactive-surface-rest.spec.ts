import type { Locator, Page } from '@playwright/test'

import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'
import {
  docsTest as test,
  expect,
  gotoPlaygroundSection,
  waitForExamplePreview,
} from '../support'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * `rest="visible"` shows the artwork of GhostInteractiveSurface without a
 * pointer. ambient.spec.ts covers the default on touch screens and with
 * reduced motion, where the artwork is still hidden.
 */
const looks = ['holographic', 'x-ray', 'deep-space'] as const

const modes = [
  { name: 'a fine pointer', options: {}, state: 'idle' },
  {
    name: 'a coarse pointer',
    options: { hasTouch: true, isMobile: true },
    state: 'off',
  },
  {
    name: 'reduced motion',
    options: { reducedMotion: 'reduce' as const },
    state: 'off',
  },
] as const

const part = (host: Locator, name: string) =>
  host.locator(`[data-part="${name}"]`)

/** The colors of `target` in a picture without its text, as `#rrggbb`. */
async function colorsBehind(page: Page, target: Locator): Promise<string[]> {
  const image = await target.screenshot({ animations: 'disabled' })
  return page.evaluate(
    async (source) => {
      const bitmap = await createImageBitmap(await (await fetch(source)).blob())
      const { width, height } = bitmap
      const context = new OffscreenCanvas(width, height).getContext('2d')
      if (!context) throw new Error('2D canvas context is required')
      context.drawImage(bitmap, 0, 0)
      const { data } = context.getImageData(0, 0, width, height)
      const colors = new Set<string>()
      for (let i = 0; i < data.length; i += 4) {
        colors.add(
          `#${[...data.slice(i, i + 3)].map((value) => value.toString(16).padStart(2, '0')).join('')}`,
        )
      }
      return [...colors]
    },
    `data:image/png;base64,${image.toString('base64')}`,
  )
}

/** Where the artwork is, and whether anything about it is moving. */
async function pose(host: Locator) {
  return host.evaluate((node) => {
    const face = node.querySelector('[data-part="face"]')
    if (!face) throw new Error('Missing face')
    return {
      running: node
        .getAnimations({ subtree: true })
        .map(({ effect }) =>
          effect instanceof KeyframeEffect &&
          effect.target instanceof HTMLElement
            ? effect.target.dataset['part']
            : undefined,
        ),
      layers: [face, ...face.querySelectorAll(':scope > [data-part]')].map(
        (layer) => {
          const { transform, transitionDuration, transitionProperty } =
            getComputedStyle(layer)
          const matrix = new DOMMatrixReadOnly(transform)
          return {
            centered:
              matrix.m41 === 0 &&
              matrix.m42 === 0 &&
              matrix.m12 === 0 &&
              matrix.m13 === 0 &&
              matrix.m23 === 0,
            transitions: !(
              transitionProperty === 'none' || transitionDuration === '0s'
            ),
          }
        },
      ),
    }
  })
}

test.describe(
  'artwork at rest',
  { tag: '@component:GhostInteractiveSurface' },
  () => {
    for (const { name, options, state } of modes) {
      test(`shows without a pointer and stays still with ${name}`, async ({
        browser,
        playgroundUrl,
      }) => {
        const context = await browser.newContext(options)
        try {
          const page = await context.newPage()
          await gotoPlaygroundSection(page, playgroundUrl, 'Ambient')
          for (const look of looks) {
            const host = page.getByTestId(`rest-${look}`)
            await host.scrollIntoViewIfNeeded()
            await expect(host).toHaveAttribute('data-state', state)
            await expect(part(host, 'face')).toBeVisible()
            await expect(part(host, 'face')).toHaveCSS('opacity', '1')
            for (const light of ['edge', 'glow']) {
              await expect(part(host, light)).toHaveCSS('opacity', '0')
            }
            const { running, layers } = await pose(host)
            expect(running).toEqual([])
            for (const layer of layers) {
              expect(layer).toEqual({
                centered: true,
                transitions: state === 'idle',
              })
            }
          }
          await expect(part(page.getByTestId('rest-x-ray'), 'lens')).toHaveCSS(
            'opacity',
            '0',
          )
          const painted = await colorsBehind(
            page,
            page.getByTestId('rest-deep-space'),
          )
          expect(painted).toContain('#bfe3ff')
          expect(painted).toContain('#9fd8a8')

          if (state === 'off') {
            // Using the card does not move the scene either.
            const host = page.getByTestId('rest-deep-space')
            const before = await pose(host)
            await host.getByRole('button').click()
            await expect(
              page.getByRole('status').filter({ hasText: 'Selected' }),
            ).toHaveText('Selected resting deep-space')
            await expect(host).toHaveAttribute('data-state', 'off')
            expect(await pose(host)).toEqual(before)
          }
        } finally {
          await context.close()
        }
      })
    }

    test(
      'looks the same with every kind of pointer',
      { tag: '@visual' },
      async ({ browser, playgroundUrl }) => {
        for (const { options, state } of modes) {
          const context = await browser.newContext({
            viewport: { width: 800, height: 900 },
            deviceScaleFactor: 1,
            ...options,
          })
          try {
            const page = await context.newPage()
            await gotoPlaygroundSection(page, playgroundUrl, 'Ambient')
            await page.evaluate(() => document.fonts.ready)
            const host = page.getByTestId('rest-deep-space')
            await expect(host).toHaveAttribute('data-state', state)
            await host.evaluate((node) => {
              node.style.boxSizing = 'border-box'
              node.style.inlineSize = '300px'
              node.style.blockSize = '192px'
            })
            // One baseline for all three, so none of them can look different.
            await expect(host).toHaveScreenshot('artwork-at-rest.png')
          } finally {
            await context.close()
          }
        }
      },
    )

    test(
      'follows the pointer at the same strength, then settles with the lens closed',
      { tag: '@cross-browser' },
      async ({ page, playgroundUrl }) => {
        await gotoPlaygroundSection(page, playgroundUrl, 'Ambient')
        for (const look of looks) {
          const host = page.getByTestId(`rest-${look}`)
          const face = part(host, 'face')
          await host.scrollIntoViewIfNeeded()
          await expect(host).toHaveAttribute('data-state', 'idle')
          await host.hover({ position: { x: 20, y: 90 } })
          await expect(host).toHaveAttribute('data-state', 'tracking')
          await expect(face).toHaveCSS('opacity', '1')
          expect((await pose(host)).layers[0]?.centered).toBe(false)
          if (look === 'x-ray') {
            await expect(part(host, 'lens')).toHaveCSS('opacity', '1')
          }

          await page.mouse.move(0, 0)
          await expect(host).toHaveAttribute('data-state', 'idle')
          await expect
            .poll(async () => {
              const { running, layers } = await pose(host)
              return (
                running.length === 0 && layers.every((layer) => layer.centered)
              )
            })
            .toBe(true)
          await expect(face).toHaveCSS('opacity', '1')
          await expect(part(host, 'edge')).toHaveCSS('opacity', '0')
          if (look === 'x-ray') {
            await expect(part(host, 'lens')).toHaveCSS('opacity', '0')
          }
        }
      },
    )

    test('waits for the pointer without the prop', async ({
      page,
      playgroundUrl,
    }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'Ambient')
      for (const look of looks) {
        const host = page.getByTestId(look)
        await expect(host).toHaveAttribute('data-state', 'idle')
        await expect(host).not.toHaveAttribute('data-rest')
        await expect(part(host, 'face')).toHaveCSS('opacity', '0')
      }
    })

    test('stops at once when reduced motion turns on under the pointer', async ({
      page,
      playgroundUrl,
    }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'Ambient')
      const host = page.getByTestId('rest-deep-space')
      await host.hover({ position: { x: 20, y: 90 } })
      await expect(host).toHaveAttribute('data-state', 'tracking')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(host).toHaveAttribute('data-state', 'off')
      const { running, layers } = await pose(host)
      // The light may still fade out, as it does without `rest`.
      expect(running.filter((name) => name !== 'glow')).toEqual([])
      expect(layers.every((layer) => layer.centered)).toBe(true)
      await expect(part(host, 'face')).toHaveCSS('opacity', '1')
    })

    test('stays hidden in forced colors and in a theme without interactivity', async ({
      page,
      playgroundUrl,
    }) => {
      await gotoPlaygroundSection(page, playgroundUrl, 'Ambient')
      await page.emulateMedia({ forcedColors: 'active' })
      for (const look of looks) {
        await expect(
          part(page.getByTestId(`rest-${look}`), 'face'),
        ).toBeHidden()
      }
      // The coarse and reduced rules must not bring it back.
      await page.emulateMedia({
        forcedColors: 'active',
        reducedMotion: 'reduce',
      })
      await expect(
        part(page.getByTestId('rest-deep-space'), 'face'),
      ).toBeHidden()

      await page.emulateMedia({
        forcedColors: 'none',
        reducedMotion: 'no-preference',
      })
      const { css } = defineTheme({
        name: 'acme',
        primary: '#0f766e',
        interactivity: 'none',
      })
      await page.addStyleTag({ content: css })
      await page.getByTestId('ambient-stage').evaluate((node) => {
        node.setAttribute('data-ghost-theme', 'acme')
      })
      for (const look of looks) {
        await expect(part(page.getByTestId(`rest-${look}`), 'face')).toHaveCSS(
          'opacity',
          '0',
        )
      }
    })

    for (const { name, options } of modes) {
      test(`the text of the collection example is readable over its scene with ${name}`, async ({
        browser,
        playgroundUrl,
      }) => {
        const context = await browser.newContext({
          viewport: { width: 390, height: 844 },
          ...options,
        })
        try {
          const page = await context.newPage()
          const preview = await waitForExamplePreview(
            page,
            playgroundUrl,
            'interactive-surface/collection',
          )
          const card = preview.locator('[data-rest="visible"]')
          await expect(card).toHaveCount(1)
          await expect(part(card, 'face')).toHaveCSS('opacity', '1')
          const texts = card.locator(
            ':scope > :is(span:not([data-part]), strong, small)',
          )
          await expect(texts).toHaveText(['Atlas / 12', 'Kepler', 'Deep Space'])
          // Axe skips text over a gradient, so read the pixels behind it.
          await texts.evaluateAll((nodes) => {
            for (const node of nodes) {
              node.style.color = 'transparent'
              node.style.textShadow = 'none'
            }
          })
          for (const direction of ['ltr', 'rtl']) {
            await page.evaluate((value) => {
              document.documentElement.dir = value
            }, direction)
            for (const text of await texts.all()) {
              const pixels = await colorsBehind(page, text)
              expect(pixels.length).toBeGreaterThan(1)
              const lowest = Math.min(
                ...pixels.map((pixel) => wcagContrastRatio('#f7f9ff', pixel)),
              )
              expect(lowest, direction).toBeGreaterThanOrEqual(4.5)
            }
          }
        } finally {
          await context.close()
        }
      })
    }

    test('the server markup shows the scene before any script runs', async ({
      browser,
      docsUrl,
    }) => {
      const context = await browser.newContext({ javaScriptEnabled: false })
      try {
        const page = await context.newPage()
        await page.goto(`${docsUrl}/components/interactive-surface.html`)
        const card = page.locator(
          '[data-example-id="interactive-surface/collection"] [data-rest="visible"]',
        )
        await expect(card).toHaveAttribute('data-state', 'off')
        const face = part(card, 'face')
        await expect(face).toBeVisible()
        await expect(face).toHaveCSS('opacity', '1')
        await expect(face).toHaveCSS('transition-property', 'none')
        await expect(part(card, 'foreground').locator('> *')).toBeVisible()
      } finally {
        await context.close()
      }
    })
  },
)
