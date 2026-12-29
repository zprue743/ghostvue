import { expect, test, type Locator, type Page } from '@playwright/test'

import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { wcagContrastRatio } from '../support/wcag-contrast'
import { startStaticServer } from './static-server'

const screenshotOptions = {
  animations: 'disabled' as const,
  maxDiffPixelRatio: 0.03,
}

const tag = '@component:GhostInteractiveSurface'

/** A point inside the inline padding, so no text covers it. */
const SAMPLE_X = 6

/** The painted color halfway down `target`, as `#rrggbb`. */
async function paintedColor(page: Page, target: Locator): Promise<string> {
  const box = await target.boundingBox()
  if (!box) throw new Error('Target has no box')
  const image = await page.screenshot({
    animations: 'disabled',
    clip: {
      x: Math.floor(box.x + SAMPLE_X),
      y: Math.floor(box.y + box.height / 2),
      width: 1,
      height: 1,
    },
  })
  return page.evaluate(
    async (source) => {
      const bitmap = await createImageBitmap(await (await fetch(source)).blob())
      const context = new OffscreenCanvas(1, 1).getContext('2d')
      if (!context) throw new Error('2D canvas context is required')
      context.drawImage(bitmap, 0, 0)
      const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
      return `#${[r, g, b].map((part) => part.toString(16).padStart(2, '0')).join('')}`
    },
    `data:image/png;base64,${image.toString('base64')}`,
  )
}

/** Distance in CSS pixels from `host`'s pointer variables to a local point. */
async function pointerDistance(
  host: Locator,
  local: { x: number; y: number },
): Promise<number> {
  return host.evaluate((node, target) => {
    const style = getComputedStyle(node)
    const read = (name: string) =>
      Number.parseFloat(style.getPropertyValue(name))
    return Math.hypot(
      read('--ghost-pointer-x') - target.x,
      read('--ghost-pointer-y') - target.y,
    )
  }, local)
}

/** The unitless `--ghost-pointer-nx` and `-ny` of `host`. */
async function offsetsOf(host: Locator): Promise<{ nx: string; ny: string }> {
  return host.evaluate((node) => {
    const style = getComputedStyle(node)
    return {
      nx: style.getPropertyValue('--ghost-pointer-nx').trim(),
      ny: style.getPropertyValue('--ghost-pointer-ny').trim(),
    }
  })
}

/**
 * Distance in CSS pixels from the center of the X-Ray lens to a viewport
 * point. The lens is not transformed with the face, so its center is the
 * host's box plus the pointer variables.
 */
async function lensDistance(
  host: Locator,
  point: { x: number; y: number },
): Promise<number> {
  return host.evaluate((node, target) => {
    const box = node.getBoundingClientRect()
    const style = getComputedStyle(node)
    const read = (name: string) =>
      Number.parseFloat(style.getPropertyValue(name))
    return Math.hypot(
      box.left + read('--ghost-pointer-x') - target.x,
      box.top + read('--ghost-pointer-y') - target.y,
    )
  }, point)
}

/** Every color in a PNG screenshot, as `#rrggbb`. */
async function colorsIn(page: Page, screenshot: Buffer): Promise<string[]> {
  return page.evaluate(
    async (source) => {
      const image = await createImageBitmap(await (await fetch(source)).blob())
      const { width, height } = image
      const ctx = new OffscreenCanvas(width, height).getContext('2d')
      if (!ctx) throw new Error('missing context')
      ctx.drawImage(image, 0, 0)
      const { data } = ctx.getImageData(0, 0, width, height)
      const values = new Set<string>()
      for (let i = 0; i < data.length; i += 4) {
        values.add(
          '#' +
            [...data.slice(i, i + 3)]
              .map((v) => v.toString(16).padStart(2, '0'))
              .join(''),
        )
      }
      return [...values]
    },
    'data:image/png;base64,' + screenshot.toString('base64'),
  )
}

/**
 * Lowest contrast of default, muted and subtle text over the Spotlight of `host`, with
 * the pointer at its center, where the glow peaks. Axe skips text over a
 * gradient, so this reads the painted pixels with the copy hidden.
 */
async function contrastOverSpotlight(
  page: Page,
  host: Locator,
  stateAttribute: 'data-state' | 'data-interactive-state',
) {
  await host.scrollIntoViewIfNeeded()
  await host.hover()
  await expect(host).toHaveAttribute(stateAttribute, 'tracking')
  const { text, peak } = await host.evaluate((node) => {
    const style = getComputedStyle(node)
    const read = (name: string) => style.getPropertyValue(name).trim()
    node.style.color = 'transparent'
    node.querySelectorAll<HTMLElement>('*').forEach((child) => {
      if (child.dataset['part'] !== 'glow') child.style.color = 'transparent'
    })
    return {
      text: {
        default: read('--ghost-text-default'),
        muted: read('--ghost-text-muted'),
        subtle: read('--ghost-text-subtle'),
      },
      // Rounded, because 0.28 * 0.45 is not exactly 0.126.
      peak: String(
        Number(
          (
            Number(read('--ghost-interactive-spotlight-opacity')) *
            Number(read('--ghost-motion-intensity') || 1)
          ).toFixed(4),
        ),
      ),
    }
  })
  await expect(host.locator('[data-part="glow"]')).toHaveCSS('opacity', peak)
  const box = await host.boundingBox()
  if (!box) throw new Error('missing surface')
  const pixels = await colorsIn(
    page,
    await page.screenshot({
      clip: {
        x: box.x + 20,
        y: box.y + box.height / 2 - 12,
        width: box.width - 40,
        height: 24,
      },
    }),
  )
  // A single color would mean that the glow was not painted.
  expect(pixels.length).toBeGreaterThan(10)
  const lowest = (color: string) => {
    expect(color).toMatch(/^#[a-f0-9]{6}$/i)
    return Math.min(...pixels.map((bg) => wcagContrastRatio(color, bg)))
  }
  return {
    default: lowest(text.default),
    muted: lowest(text.muted),
    subtle: lowest(text.subtle),
  }
}

test.describe('ambient interactivity', { tag }, () => {
  test.use({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  })

  test('showcases move behind stable, keyboard-accessible actions', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(playground.url)
      const scope = { include: '[data-testid="ambient-stage"]' }
      await expectNoAxeViolations(page, scope)
      for (const name of ['holographic', 'x-ray', 'deep-space']) {
        const host = page.getByTestId(name)
        await host.scrollIntoViewIfNeeded()
        const action = host.getByRole('button')
        const box = await action.boundingBox()
        const face = host.locator('[data-part="face"]')
        await host.hover({ position: { x: 18, y: 15 } })
        await expect(host).toHaveAttribute('data-state', 'tracking')
        await expect(face).toHaveCSS('opacity', '1')
        await expect(host.locator('[data-part="edge"]')).toHaveCSS(
          'opacity',
          '1',
        )
        expect(await action.boundingBox()).toEqual(box)
        if (name === 'x-ray')
          await expect(host.locator('[data-part="lens"]')).not.toHaveCSS(
            'mask-image',
            'none',
          )
        if (name === 'deep-space') {
          const travel = await face
            .locator(':scope > *')
            .evaluateAll((nodes) =>
              nodes.map((n) =>
                Math.abs(
                  new DOMMatrixReadOnly(getComputedStyle(n).transform).m41,
                ),
              ),
            )
          expect(travel[1]).toBeGreaterThan(travel[0] ?? 0)
        }
        const transform = await face.evaluate(
          (n) => getComputedStyle(n).transform,
        )
        await host.hover({ position: { x: 120, y: 84 } })
        await expect(face).not.toHaveCSS('transform', transform)
        // An accidental link in custom artwork must never become a tab stop.
        await face.evaluate((layer) => {
          const link = document.createElement('a')
          link.href = '#decoration'
          link.textContent = 'Decorative'
          layer.append(link)
        })
        await action.focus()
        await page.keyboard.press('Shift+Tab')
        await expect(face.locator('a')).not.toBeFocused()
        await page.keyboard.press('Tab')
        await expect(action).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(
          page.getByTestId('ambient-stage').getByRole('status'),
        ).toHaveText('Selected ' + name)
      }
      await expectNoAxeViolations(page, scope)
      await page.getByTestId('ambient-intensity-off').click()
      const host = page.getByTestId('x-ray')
      await host.hover()
      await expect(host.locator('[data-part="face"]')).toHaveCSS('opacity', '0')
      await page.emulateMedia({ forcedColors: 'active' })
      await expect(host.locator('[data-part="lens"]')).toBeHidden()
      await page.emulateMedia({ forcedColors: 'none', reducedMotion: 'reduce' })
      await expect(host).toHaveAttribute('data-state', 'off')
      await expect(host.locator('[data-part="edge"]')).toBeHidden()
    } finally {
      await playground.close()
    }
  })

  test('a surface inside another surface tracks on its own and both settle', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(playground.url)
      const outer = page.getByTestId('ambient-nested-outer')
      const inner = page.getByTestId('ambient-nested-inner')
      await outer.scrollIntoViewIfNeeded()
      await expect(outer).toHaveAttribute('data-state', 'idle')
      await expect(inner).toHaveAttribute('data-state', 'idle')
      const outerBox = await outer.boundingBox()
      const innerBox = await inner.boundingBox()
      if (!outerBox || !innerBox) throw new Error('nested surfaces have no box')

      // Outer only: the inner surface stays at rest.
      await page.mouse.move(outerBox.x + 12, outerBox.y + 12)
      await expect(outer).toHaveAttribute('data-state', 'tracking')
      await expect(inner).toHaveAttribute('data-state', 'idle')

      // Into the inner surface: both react, each in its own coordinates.
      const point = { x: innerBox.x + 40, y: innerBox.y + 30 }
      await page.mouse.move(point.x, point.y, { steps: 4 })
      await expect(inner).toHaveAttribute('data-state', 'tracking')
      await expect(outer).toHaveAttribute('data-state', 'tracking')
      await expect
        .poll(() => pointerDistance(inner, { x: 40, y: 30 }))
        .toBeLessThanOrEqual(1)
      await expect
        .poll(() =>
          pointerDistance(outer, {
            x: point.x - outerBox.x,
            y: point.y - outerBox.y,
          }),
        )
        .toBeLessThanOrEqual(1)
      await expect(inner.locator('[data-part="lens"]')).toHaveCSS(
        'opacity',
        '1',
      )

      // The inner action still works while both track.
      await inner.getByRole('button').click()
      await expect(
        page.getByTestId('ambient-stage').getByRole('status'),
      ).toHaveText('Selected nested')

      // Back out to the outer surface: only the inner one settles.
      await page.mouse.move(outerBox.x + 12, outerBox.y + 12, { steps: 4 })
      await expect(inner).toHaveAttribute('data-state', 'idle')
      await expect(outer).toHaveAttribute('data-state', 'tracking')
      await expect(inner.locator('[data-part="lens"]')).toHaveCSS(
        'opacity',
        '0',
      )
      expect(await offsetsOf(inner)).toEqual({ nx: '0', ny: '0' })

      // Off the page section: both settle.
      await page.mouse.move(outerBox.x - 8, outerBox.y - 8)
      await expect(outer).toHaveAttribute('data-state', 'idle')
      await expect(inner).toHaveAttribute('data-state', 'idle')
      expect(await offsetsOf(outer)).toEqual({ nx: '0', ny: '0' })
      await expectNoAxeViolations(page, {
        include: '[data-testid="ambient-nested-outer"]',
      })
    } finally {
      await playground.close()
    }
  })

  test('the X-Ray lens stays under a still pointer when the surface resizes', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(playground.url)
      const host = page.getByTestId('x-ray')
      await host.scrollIntoViewIfNeeded()
      const box = await host.boundingBox()
      if (!box) throw new Error('x-ray has no box')
      const point = { x: box.x + box.width - 60, y: box.y + 50 }
      await page.mouse.move(point.x, point.y)
      await expect(host).toHaveAttribute('data-state', 'tracking')
      await expect.poll(() => lensDistance(host, point)).toBeLessThanOrEqual(1)

      // The left edge moves under the pointer and the box narrows, the way a
      // sibling or a container query can resize the surface.
      await host.evaluate((node) => {
        node.style.marginInlineStart = '40px'
      })
      const resized = await host.boundingBox()
      expect(resized?.x).toBeCloseTo(box.x + 40, 0)
      expect(resized?.width).toBeCloseTo(box.width - 40, 0)
      await expect(host).toHaveAttribute('data-state', 'tracking')
      await expect.poll(() => lensDistance(host, point)).toBeLessThanOrEqual(1)

      // Moving afterwards measures the new box, not the cached one.
      const next = { x: point.x - 30, y: point.y + 20 }
      await page.mouse.move(next.x, next.y)
      await expect.poll(() => lensDistance(host, next)).toBeLessThanOrEqual(1)
      await expect(host.locator('[data-part="lens"]')).toHaveCSS('opacity', '1')
    } finally {
      await playground.close()
    }
  })

  test('the X-Ray lens stays under a still pointer when the page scrolls', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(playground.url)
      const host = page.getByTestId('x-ray')
      await host.scrollIntoViewIfNeeded()
      const box = await host.boundingBox()
      if (!box) throw new Error('x-ray has no box')
      const point = { x: box.x + 80, y: box.y + box.height / 2 }
      await page.mouse.move(point.x, point.y)
      await expect(host).toHaveAttribute('data-state', 'tracking')
      await expect.poll(() => lensDistance(host, point)).toBeLessThanOrEqual(1)

      // No pointer event of ours follows: only the page moves.
      await page.evaluate(() => {
        window.scrollBy(0, 40)
      })
      await expect
        .poll(async () => (await host.boundingBox())?.y)
        .toBeCloseTo(box.y - 40, 0)
      await expect(host).toHaveAttribute('data-state', 'tracking')
      await expect.poll(() => lensDistance(host, point)).toBeLessThanOrEqual(1)
    } finally {
      await playground.close()
    }
  })

  test('a surface hidden under a still pointer settles and tracks again', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(playground.url)
      const host = page.getByTestId('x-ray')
      await host.scrollIntoViewIfNeeded()
      await host.hover({ position: { x: 40, y: 30 } })
      await expect(host).toHaveAttribute('data-state', 'tracking')

      await host.evaluate((node) => {
        node.style.display = 'none'
      })
      await expect(host).toHaveAttribute('data-state', 'idle')
      expect(await offsetsOf(host)).toEqual({ nx: '0', ny: '0' })

      await host.evaluate((node) => {
        node.style.display = ''
      })
      const box = await host.boundingBox()
      if (!box) throw new Error('x-ray has no box')
      const point = { x: box.x + 90, y: box.y + 45 }
      await page.mouse.move(point.x, point.y)
      await expect(host).toHaveAttribute('data-state', 'tracking')
      await expect.poll(() => lensDistance(host, point)).toBeLessThanOrEqual(1)
    } finally {
      await playground.close()
    }
  })

  test.describe('with a coarse pointer', () => {
    test.use({ hasTouch: true, isMobile: true })

    test('surfaces stay off, hide their artwork and keep their actions', async ({
      page,
    }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await page.goto(playground.url)
        expect(
          await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
        ).toBe(true)
        for (const name of ['holographic', 'x-ray', 'deep-space']) {
          const host = page.getByTestId(name)
          await host.scrollIntoViewIfNeeded()
          await host.getByRole('button').tap()
          await expect(
            page.getByTestId('ambient-stage').getByRole('status'),
          ).toHaveText('Selected ' + name)
          await expect(host).toHaveAttribute('data-state', 'off')
          await expect(host.locator('[data-part="face"]')).toBeHidden()
          await expect(host.locator('[data-part="edge"]')).toBeHidden()
        }
        await expect(
          page.getByTestId('x-ray').locator('[data-part="lens"]'),
        ).toBeHidden()
        await expectNoAxeViolations(page, {
          include: '[data-testid="ambient-stage"]',
        })
      } finally {
        await playground.close()
      }
    })
  })

  test('the closest theme controls foil color and moving artwork settles on leave', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(playground.url)
      await page.getByTestId('ambient-stage').evaluate((node) => {
        node.setAttribute('data-ghost-theme', 'mono')
      })
      const hologram = page.getByTestId('holographic')
      const foil = hologram.locator('[data-part="foil"]')
      await expect(foil).toHaveCSS('filter', 'grayscale(1)')
      await hologram.evaluate((node) => {
        node.setAttribute('data-ghost-theme', 'vibrant')
      })
      await expect(foil).toHaveCSS('filter', 'none')

      for (const name of ['holographic', 'deep-space']) {
        const host = page.getByTestId(name)
        await host.hover({ position: { x: 30, y: 35 } })
        await expect(host).toHaveAttribute('data-state', 'tracking')
        const layers = host.locator('[data-part="face"] > *')
        await expect(layers).toHaveCount(name === 'holographic' ? 1 : 2)
        for (const layer of await layers.all()) {
          await expect(layer).toHaveCSS('transition-duration', '0s')
        }
        await host.dispatchEvent('pointerleave')
        const settling = await layers.evaluateAll((nodes) =>
          nodes.map((node) => {
            const motion = node
              .getAnimations()
              .find(
                (animation) =>
                  animation instanceof CSSTransition &&
                  animation.transitionProperty === 'transform',
              )
            if (!motion) return false
            motion.pause()
            motion.currentTime = 16
            const pose = getComputedStyle(node).transform
            motion.finish()
            return getComputedStyle(node).transform !== pose
          }),
        )
        expect(settling.every(Boolean)).toBe(true)
      }
    } finally {
      await playground.close()
    }
  })

  test('custom illustrations replace only their own decorative layers', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const preview = await waitForExamplePreview(
        page,
        playground.url,
        'interactive-surface/collection',
      )
      // A transparent empty grid item still adds a gap before the first label.
      const glows = preview.locator('[data-part="glow"]')
      await expect(glows).toHaveCount(4)
      expect(
        await glows.evaluateAll((nodes) =>
          nodes.every((node) => node.getClientRects().length === 0),
        ),
      ).toBe(true)
      const lens = preview.locator('[data-part="lens"]')
      const art = preview.locator(
        '[data-part="face"] > [data-part="foreground"]',
      )
      await expect(lens.locator(':scope > *')).toHaveCount(1)
      await expect(art.locator(':scope > *')).toHaveCount(1)
      await expect(preview.locator('[data-part="background"] > *')).toHaveCount(
        1,
      )
      await preview.locator('[data-interactive="x-ray"]').hover()
      await expect(lens).toHaveCSS('opacity', '1')
      await expect(lens).toHaveCSS('background-image', 'none')
      await preview.locator('[data-interactive="deep-space"]').hover()
      await expect(art).toHaveCSS('background-image', 'none')
      await expectNoAxeViolations(page, {
        include: '[data-testid="ghost-example-stage"]',
      })
    } finally {
      await playground.close()
    }
  })

  test('playground drawings recover after fast strokes and stay still with reduced motion', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(playground.url)
      for (const kind of ['gravity', 'decay']) {
        const art = page.getByTestId(kind)
        await art.scrollIntoViewIfNeeded()
        await expect(art).toBeInViewport()
        const picture = () =>
          art.evaluate((node) =>
            node instanceof HTMLCanvasElement ? node.toDataURL() : '',
          )
        const rest = await picture()
        expect(rest.length).toBeGreaterThan(100)
        await art.hover({ position: { x: 20, y: 40 } })
        await art.hover({ position: { x: 160, y: 60 } })
        await expect.poll(async () => (await picture()) !== rest).toBe(true)
        await page.mouse.move(0, 0)
        await expect.poll(async () => (await picture()) === rest).toBe(true)
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await art.hover()
        expect((await picture()) === rest).toBe(true)
        await page.emulateMedia({ reducedMotion: 'no-preference' })
      }
    } finally {
      await playground.close()
    }
  })

  test('spotlight writes pointer CSS variables on hover', async ({ page }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const spotlight = page.getByTestId('ambient-spotlight')
      await expect(spotlight).toHaveAttribute('data-state', 'idle')
      await spotlight.scrollIntoViewIfNeeded()

      const spotlightBox = await spotlight.boundingBox()
      if (!spotlightBox) throw new Error('spotlight has no box')
      await page.mouse.move(spotlightBox.x + 48, spotlightBox.y + 36)
      await expect(spotlight).toHaveAttribute('data-state', 'tracking')
      expect(
        await spotlight.evaluate((element) =>
          getComputedStyle(element)
            .getPropertyValue('--ghost-pointer-x')
            .trim(),
        ),
      ).toBe('48px')
      expect(
        await spotlight.evaluate((element) =>
          getComputedStyle(element)
            .getPropertyValue('--ghost-pointer-y')
            .trim(),
        ),
      ).toBe('36px')

      await expect
        .poll(async () =>
          spotlight.evaluate((element) => {
            const glow = element.querySelector('[data-part="glow"]')
            return glow ? Number(getComputedStyle(glow).opacity) : 0
          }),
        )
        .toBeGreaterThan(0)
    } finally {
      await playground.close()
    }
  })

  test('the glow fades out where the pointer left, without coming back', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)
      const spotlight = page.getByTestId('ambient-spotlight')
      await expect(spotlight).toHaveAttribute('data-state', 'idle')
      await spotlight.scrollIntoViewIfNeeded()
      const box = await spotlight.boundingBox()
      if (!box) throw new Error('spotlight has no box')
      await page.mouse.move(box.x + 48, box.y + 36)
      await expect(spotlight).toHaveAttribute('data-state', 'tracking')

      // Read the fade at fixed times instead of racing it.
      const fade = await spotlight.evaluate(async (element) => {
        const glow = element.querySelector('[data-part="glow"]')
        if (!glow) throw new Error('missing glow')
        const read = () => ({
          opacity: Number(getComputedStyle(glow).opacity),
          translate: getComputedStyle(glow, '::before').translate,
        })
        const before = read()
        element.dispatchEvent(new PointerEvent('pointerleave'))
        await new Promise(requestAnimationFrame)
        const [transition] = glow.getAnimations()
        if (!transition) throw new Error('the glow does not fade')
        transition.pause()
        const duration = Number(
          transition.effect?.getComputedTiming().duration ?? 0,
        )
        const steps = [...Array(21).keys()].map((step) => {
          transition.currentTime = (duration * step) / 21
          return read()
        })
        return { before, steps }
      })

      expect(fade.before.opacity).toBeGreaterThan(0)
      const opacities = fade.steps.map(({ opacity }) => opacity)
      expect(opacities).toEqual([...opacities].sort((a, b) => b - a))
      expect(opacities.at(-1)).toBeLessThan(fade.before.opacity / 4)
      for (const { translate } of fade.steps) {
        expect(translate).toBe(fade.before.translate)
      }
    } finally {
      await playground.close()
    }
  })

  test('opted-in GhostButton tracks on data-interactive-state', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const button = page.getByTestId('ambient-button-spotlight')
      await expect(button).toHaveAttribute('data-interactive', 'spotlight')
      await expect(button).toHaveAttribute('data-interactive-state', 'idle')
      await button.scrollIntoViewIfNeeded()

      const box = await button.boundingBox()
      if (!box) throw new Error('opt-in button has no box')
      await page.mouse.move(box.x + 24, box.y + 12)
      await expect(button).toHaveAttribute('data-interactive-state', 'tracking')
      await expect
        .poll(async () =>
          button.evaluate((element) => {
            const glow = element.querySelector('[data-part="glow"]')
            return glow ? Number(getComputedStyle(glow).opacity) : 0
          }),
        )
        .toBeGreaterThan(0)
    } finally {
      await playground.close()
    }
  })

  test('subtle text takes the muted color on a Spotlight surface only', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(playground.url)
      const colors = await page.evaluate(() => {
        const root = document.createElement('div')
        root.className = 'ghost-theme'
        root.dataset['ghostTheme'] = 'mono'
        root.dataset['ghostMode'] = 'light'
        root.innerHTML = `
          <p id="outside"></p>
          <div data-interactive="tilt"><p id="other-effect"></p></div>
          <div data-interactive="spotlight tilt">
            <p id="inside"></p>
            <div class="ghost-theme" data-ghost-theme="mono">
              <p id="nested-host"></p>
            </div>
          </div>
          <div data-interactive="spotlight" data-ghost-mode="dark">
            <p id="own-mode"></p>
          </div>
          <div class="app-surface" data-interactive="spotlight">
            <p id="app-color"></p>
          </div>`
        const style = document.createElement('style')
        style.textContent = '.app-surface { --ghost-text-subtle: #123456 }'
        document.head.append(style)
        document.body.append(root)
        return Object.fromEntries(
          [...root.querySelectorAll('p')].map((node) => {
            const read = (name: string) =>
              getComputedStyle(node).getPropertyValue(name).trim()
            return [
              node.id,
              {
                subtle: read('--ghost-text-subtle'),
                muted: read('--ghost-text-muted'),
              },
            ]
          }),
        )
      })
      const light = { subtle: '#5c5c5c', muted: '#404040' }
      expect(colors).toEqual({
        outside: light,
        'other-effect': light,
        inside: { subtle: '#404040', muted: '#404040' },
        'nested-host': light,
        // The palette declares its tokens again on this surface.
        'own-mode': { subtle: '#dbdbdb', muted: '#dbdbdb' },
        'app-color': { subtle: '#123456', muted: '#404040' },
      })
    } finally {
      await playground.close()
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`default and muted text clear 4.5:1 over foil, ${mode}`, async ({
      page,
    }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await page.goto(playground.url)
        await page.getByTestId('ambient-stage').evaluate((node, value) => {
          node.setAttribute('data-ghost-mode', value)
        }, mode)
        const host = page.getByTestId('holographic')
        const colors = await host.evaluate((node) => {
          node.setAttribute('data-elevation', '1')
          // Sample the painted background without any glyphs or controls.
          node
            .querySelectorAll<HTMLElement>('strong,button')
            .forEach((child) => {
              child.style.visibility = 'hidden'
            })
          const style = getComputedStyle(node)
          node.style.color = 'var(--ghost-text-default)'
          return ['default', 'muted'].map((key) =>
            style.getPropertyValue('--ghost-text-' + key).trim(),
          )
        })
        await host.hover()
        await expect(host).toHaveAttribute('data-state', 'tracking')
        const box = await host.boundingBox()
        if (!box) throw new Error('missing foil surface')
        for (const effects of [
          'holographic',
          'holographic spotlight edge-light magnetic tilt',
        ]) {
          await host.evaluate((node, value) => {
            node.setAttribute('data-interactive', value)
          }, effects)
          // Gradients are invisible to axe. Check every color across a line of copy.
          const strip = await page.screenshot({
            clip: {
              x: box.x + 20,
              y: box.y + box.height / 2 - 12,
              width: box.width - 40,
              height: 24,
            },
          })
          const pixels = await colorsIn(page, strip)
          expect(pixels.length).toBeGreaterThan(10)
          for (const color of colors) {
            expect(color).toMatch(/^#[a-f0-9]{6}$/i)
            const minimum = Math.min(
              ...pixels.map((bg) => wcagContrastRatio(color, bg)),
            )
            expect(minimum, effects + ' with ' + color).toBeGreaterThanOrEqual(
              4.5,
            )
          }
        }
      } finally {
        await playground.close()
      }
    })

    test(`default, muted and subtle text clear 4.5:1 over Spotlight in every theme, ${mode}`, async ({
      page,
    }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await page.goto(playground.url)
        // Black leaves light-mode text the least room of any brand color.
        const custom = defineTheme({
          name: 'acme',
          primary: '#000000',
          interactivity: 'expressive',
        })
        await page.addStyleTag({ content: custom.css })
        const wrapper = page.getByTestId('ambient-flagship-vibrant')
        const host = page.getByTestId('ambient-flagship-surface-vibrant')
        for (const theme of ['default', 'calm', 'mono', 'vibrant', 'acme']) {
          await wrapper.evaluate(
            (node, value) => {
              node.setAttribute('data-ghost-theme', value.theme)
              node.setAttribute('data-ghost-mode', value.mode)
            },
            { theme, mode },
          )
          // The lightest dark surface is the hardest one for light text.
          for (const elevation of ['1', '5']) {
            await host.evaluate((node, value) => {
              node.setAttribute('data-elevation', value)
            }, elevation)
            const contrast = await contrastOverSpotlight(
              page,
              host,
              'data-state',
            )
            const where = `${theme}, elevation ${elevation}`
            expect
              .soft(contrast.default, `default text, ${where}`)
              .toBeGreaterThanOrEqual(4.5)
            expect
              .soft(contrast.muted, `muted text, ${where}`)
              .toBeGreaterThanOrEqual(4.5)
            expect
              .soft(contrast.subtle, `subtle text, ${where}`)
              .toBeGreaterThanOrEqual(4.5)
          }
        }
      } finally {
        await playground.close()
      }
    })

    test(
      `default, muted and subtle text clear 4.5:1 over the glow of a vibrant card, ${mode}`,
      { tag: '@component:GhostCard' },
      async ({ page }) => {
        const playground = await startStaticServer('apps/playground/dist')
        try {
          const preview = await waitForExamplePreview(
            page,
            playground.url,
            'card/interactive',
            { theme: 'vibrant', mode },
          )
          const contrast = await contrastOverSpotlight(
            page,
            preview.locator('[data-interactive="spotlight"]').first(),
            'data-interactive-state',
          )
          expect.soft(contrast.default).toBeGreaterThanOrEqual(4.5)
          expect.soft(contrast.muted).toBeGreaterThanOrEqual(4.5)
          expect.soft(contrast.subtle).toBeGreaterThanOrEqual(4.5)
        } finally {
          await playground.close()
        }
      },
    )

    test(`the glow shows on a solid button of every tone, ${mode}`, async ({
      page,
    }) => {
      const playground = await startStaticServer('apps/playground/dist')

      try {
        await page.goto(playground.url)
        await page.getByTestId('ambient-stage').evaluate((element, value) => {
          element.setAttribute('data-ghost-mode', value)
        }, mode)
        const button = page.getByTestId('ambient-button-spotlight')
        await button.scrollIntoViewIfNeeded()
        const box = await button.boundingBox()
        if (!box) throw new Error('opt-in button has no box')
        await page.mouse.move(box.x + SAMPLE_X, box.y + box.height / 2)
        await expect(button).toHaveAttribute(
          'data-interactive-state',
          'tracking',
        )

        for (const tone of ['primary', 'neutral', 'danger']) {
          await button.evaluate((element, value) => {
            element.setAttribute('data-tone', value)
          }, tone)
          const glow = button.locator('[data-part="glow"]')
          const withGlow = await paintedColor(page, button)
          await glow.evaluate((element) => {
            element.style.visibility = 'hidden'
          })
          const without = await paintedColor(page, button)
          await glow.evaluate((element) => {
            element.style.visibility = ''
          })
          // Both are the hovered fill, so only the glow can differ.
          expect(
            wcagContrastRatio(withGlow, without),
            `${tone}: ${withGlow} and ${without}`,
          ).toBeGreaterThanOrEqual(1.1)
        }
      } finally {
        await playground.close()
      }
    })
  }

  test('a glow color set by the app is used unchanged on a solid button and a surface', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)
      await page.evaluate(() => {
        document.documentElement.style.setProperty(
          '--ghost-interactive-spotlight-color',
          '#c026d3',
        )
      })
      for (const id of ['ambient-button-spotlight', 'ambient-spotlight']) {
        const target = page.getByTestId(id)
        await target.scrollIntoViewIfNeeded()
        // The full glow without :hover, whose layer would tint the color.
        await target.evaluate((element, x) => {
          element.style.setProperty('--ghost-pointer-x', `${String(x)}px`)
          element.style.setProperty(
            '--ghost-pointer-y',
            `${String(element.clientHeight / 2)}px`,
          )
          const glow = element.querySelector('[data-part="glow"]')
          if (glow instanceof HTMLElement) glow.style.opacity = '1'
        }, SAMPLE_X)
        const painted = await paintedColor(page, target)
        // One pixel off the center of the gradient, so nearly the same color.
        expect(
          wcagContrastRatio(painted, '#c026d3'),
          `${id}: ${painted}`,
        ).toBeLessThan(1.03)
      }
    } finally {
      await playground.close()
    }
  })

  test(
    'snapshots the opted-in spotlight button',
    { tag: '@visual' },
    async ({ page }) => {
      const playground = await startStaticServer('apps/playground/dist')

      try {
        await page.goto(playground.url)
        await page.evaluate(() => document.fonts.ready)

        const button = page.getByTestId('ambient-button-spotlight')
        await button.scrollIntoViewIfNeeded()
        // Freeze the glow without :hover. The wide tolerance is for CI font AA;
        // the tests above check that the glow is there.
        await button.evaluate((element) => {
          element.style.boxSizing = 'border-box'
          element.style.height = '40px'
          element.style.overflow = 'hidden'
          element.style.width = '160px'
          element.style.setProperty('--ghost-pointer-x', '40px')
          element.style.setProperty('--ghost-pointer-y', '16px')
          const glow = element.querySelector('[data-part="glow"]')
          if (glow instanceof HTMLElement) glow.style.opacity = '0.28'
        })
        await expect(button).toHaveScreenshot('button-spotlight-opt-in.png', {
          ...screenshotOptions,
          maxDiffPixelRatio: 0.12,
        })
      } finally {
        await playground.close()
      }
    },
  )

  test(
    'prefers-reduced-motion keeps surfaces off and still',
    { tag: '@component:GhostButton' },
    async ({ page }) => {
      const playground = await startStaticServer('apps/playground/dist')

      try {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto(playground.url)

        const spotlight = page.getByTestId('ambient-spotlight')
        const button = page.getByTestId('ambient-button-spotlight')

        await expect(spotlight).toHaveAttribute('data-state', 'off')
        await expect(button).toHaveAttribute('data-interactive-state', 'off')

        await spotlight.hover({ position: { x: 48, y: 36 } })
        await expect(spotlight).toHaveAttribute('data-state', 'off')
        expect(
          await spotlight.evaluate((element) => {
            const glow = element.querySelector('[data-part="glow"]')
            return glow ? getComputedStyle(glow).opacity : 'missing'
          }),
        ).toBe('0')

        await button.hover({ position: { x: 24, y: 12 } })
        await expect(button).toHaveAttribute('data-interactive-state', 'off')
      } finally {
        await playground.close()
      }
    },
  )
})
