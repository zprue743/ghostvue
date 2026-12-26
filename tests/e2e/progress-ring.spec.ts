import type { Locator, Page } from '@playwright/test'

import { AxeBuilder } from '../support'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Evidence for the progress ring (docs/components/progress-spec.md#progress-ring).
 * The share of the range and its clamping are covered in
 * packages/vue/src/GhostProgress.test.ts; these tests read what is painted.
 */

type Rgb = [number, number, number]

const exampleId = 'progress/ring'
const upload = (preview: Locator) =>
  preview.getByRole('progressbar', { name: 'Uploading photos' })
const unknown = (preview: Locator) =>
  preview.getByRole('progressbar', { name: 'Preparing the album' })

/**
 * Colors on the middle of the ring's line at the given shares of a turn,
 * clockwise from the top, read from a screenshot.
 */
async function paint(
  page: Page,
  ring: Locator,
  turns: readonly number[],
): Promise<Rgb[]> {
  const image = await ring.screenshot()
  const line = await ring.evaluate((root) =>
    Number.parseFloat(
      getComputedStyle(root).getPropertyValue('--ghost-track-thickness-lg'),
    ),
  )
  return page.evaluate(
    async ({ source, shares, thickness }) => {
      const picture = new Image()
      picture.src = source
      await picture.decode()
      const canvas = document.createElement('canvas')
      canvas.width = picture.width
      canvas.height = picture.height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas is required to read a screenshot')
      context.drawImage(picture, 0, 0)
      const center = picture.width / 2
      const rem = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      )
      const radius = center - (thickness * rem * window.devicePixelRatio) / 2
      return shares.map((share) => {
        const angle = share * 2 * Math.PI
        const [red = 0, green = 0, blue = 0] = context.getImageData(
          Math.floor(center + radius * Math.sin(angle)),
          Math.floor(center - radius * Math.cos(angle)),
          1,
          1,
        ).data
        return [red, green, blue] as [number, number, number]
      })
    },
    {
      source: `data:image/png;base64,${image.toString('base64')}`,
      shares: [...turns],
      thickness: line,
    },
  )
}

function luminance(color: Rgb): number {
  const [red, green, blue] = color.map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }) as Rgb
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(a: Rgb, b: Rgb): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [
    number,
    number,
  ]
  return (high + 0.05) / (low + 0.05)
}

/** Makes the ring large enough that one percent of it covers some pixels. */
async function enlarge(ring: Locator): Promise<void> {
  await ring.evaluate((root: HTMLElement) => {
    root.style.setProperty('--ghost-progress-ring-size', '240px')
    root.setAttribute('data-size', 'lg')
  })
  await expect(ring).toHaveCSS('width', '240px')
  await expect(ring).toHaveCSS('height', '240px')
}

const setShare = (ring: Locator, share: number) =>
  ring.evaluate((root: HTMLElement, value) => {
    root.style.setProperty('--ghost-progress-value', String(value))
  }, share)

test.describe('GhostProgress ring', () => {
  test('reads the same as a bar with the same props', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, exampleId)
    // What the component renders without the attribute and the slot.
    await upload(preview).evaluate((ring) => {
      const bar = ring.cloneNode(true)
      if (!(bar instanceof HTMLElement)) throw new Error('Expected an element')
      bar.removeAttribute('data-shape')
      bar.querySelector('[data-part="value"]')?.remove()
      ring.after(bar)
    })
    const both = upload(preview)
    await expect(both).toHaveCount(2)
    await expect(both.first()).toContainText('38%')
    const [ring, bar] = [
      await both.nth(0).ariaSnapshot(),
      await both.nth(1).ariaSnapshot(),
    ]
    expect(ring).toBe(bar)
    expect(ring).not.toContain('38%')
    for (const one of await both.all()) {
      await expect(one).toHaveAttribute('aria-valuenow', '18')
      await expect(one).toHaveAttribute('aria-valuemax', '48')
      await expect(one).toHaveAttribute('aria-valuetext', '18 of 48 photos')
    }

    const results = await new AxeBuilder({ page })
      .include('[data-testid="ghost-example-preview"]')
      .analyze()
    expect(results.violations).toEqual([])
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`fills clockwise from the top to the exact value in ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        exampleId,
      )
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      const ring = upload(preview)
      await enlarge(ring)

      await setShare(ring, 0.5)
      const [fill, track] = await paint(page, ring, [0.25, 0.75])
      expect(fill).not.toEqual(track)

      // Just inside and just outside each end, half a percent of a turn away.
      for (const share of [0, 0.01, 0.5, 0.99, 1]) {
        await setShare(ring, share)
        const inside = share === 0 ? [] : [0.005, share - 0.005]
        const outside = share === 1 ? [] : [share + 0.005, 0.995]
        const colors = await paint(page, ring, [...inside, ...outside])
        expect(colors, String(share)).toEqual([
          ...inside.map(() => fill),
          ...outside.map(() => track),
        ])
      }
    })
  }

  test('follows the component up to its maximum and back to the start', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, exampleId)
    const ring = upload(preview)
    await enlarge(ring)
    const [, track] = await paint(page, ring, [0.1, 0.9])
    await expect(ring).toHaveCSS('--ghost-progress-value', '0.375')
    expect(await paint(page, ring, [0.385])).toEqual([track])

    // 28, 38, then 48 instead of 58.
    for (let press = 0; press < 3; press += 1) {
      await preview.getByRole('button', { name: 'Next batch' }).click()
    }
    await expect(ring).toHaveAttribute('aria-valuetext', '48 of 48 photos')
    await expect(ring).toContainText('100%')
    expect(await paint(page, ring, [0.001, 0.5, 0.999])).not.toContainEqual(
      track,
    )
    await preview.getByRole('button', { name: 'Start again' }).click()
    await expect(ring).toContainText('0%')
    expect(await paint(page, ring, [0.001, 0.5, 0.999])).toEqual([
      track,
      track,
      track,
    ])
  })

  for (const order of ['first', 'last'] as const) {
    test(`keeps its shape and sizes with its stylesheet imported ${order}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        exampleId,
      )
      await page.evaluate(async (where) => {
        const sheet = Array.from(document.styleSheets).find((candidate) =>
          Array.from(candidate.cssRules).some((rule) =>
            rule.cssText.includes('ghost-progress-ring-turn'),
          ),
        )
        const owner = sheet?.ownerNode
        if (!(owner instanceof HTMLElement)) {
          throw new Error('Expected the ring stylesheet')
        }
        const loaded = new Promise((resolve) => {
          if (owner instanceof HTMLLinkElement) owner.onload = resolve
          else resolve(undefined)
        })
        if (where === 'first') document.head.prepend(owner)
        else document.head.append(owner)
        await loaded
      }, order)

      const ring = upload(preview)
      for (const [size, pixels] of [
        ['sm', 32],
        ['md', 48],
        ['lg', 72],
      ] as const) {
        await ring.evaluate((root, value) => {
          if (value === 'md') root.removeAttribute('data-size')
          else root.setAttribute('data-size', value)
        }, size)
        for (const part of [ring, ring.locator('[data-part="indicator"]')]) {
          await expect(part).toHaveCSS('width', `${String(pixels)}px`)
          await expect(part).toHaveCSS('height', `${String(pixels)}px`)
        }
      }
      // The slot is in the middle of the ring.
      const offset = await ring.evaluate((root) => {
        const text = document.createRange()
        const value = root.querySelector('[data-part="value"]')
        if (!value) throw new Error('Expected the slot')
        text.selectNodeContents(value)
        const outer = root.getBoundingClientRect()
        const inner = text.getBoundingClientRect()
        return [
          inner.left + inner.width / 2 - (outer.left + outer.width / 2),
          inner.top + inner.height / 2 - (outer.top + outer.height / 2),
        ]
      })
      for (const distance of offset) {
        expect(Math.abs(distance)).toBeLessThanOrEqual(1)
      }

      const turning = unknown(preview).locator('[data-part="indicator"]')
      await expect(turning).toHaveCSS(
        'animation-name',
        'ghost-progress-ring-turn',
      )
      await expect(turning).toHaveCSS('animation-duration', '0.7s')
      await expect(ring.locator('[data-part="indicator"]')).toHaveCSS(
        'transition-duration',
        '0s',
      )
      // `active` does nothing on a ring.
      await ring.evaluate((root) => {
        root.setAttribute('data-active', '')
      })
      expect(
        await ring.evaluate(
          (root) => root.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0)
    })
  }

  test('an unknown value is a turning quarter, and a full ring that pulses under reduced motion', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const preview = await waitForExamplePreview(page, playgroundUrl, exampleId)
    const ring = unknown(preview)
    await enlarge(ring)
    await expect(ring).not.toHaveAttribute('aria-valuenow')
    const hold = (at: number) =>
      ring.evaluate((root, time) => {
        const names: string[] = []
        for (const animation of root.getAnimations({ subtree: true })) {
          animation.pause()
          animation.currentTime = time
          if (animation instanceof CSSAnimation) {
            names.push(animation.animationName)
          }
        }
        return names
      }, at)

    expect(await hold(0)).toEqual(['ghost-progress-ring-turn'])
    const [first, second, third, fourth] = await paint(
      page,
      ring,
      [0.125, 0.375, 0.625, 0.875],
    )
    expect(second).toEqual(third)
    expect(third).toEqual(fourth)
    expect(first).not.toEqual(second)
    // Half a turn later the quarter is on the opposite side.
    await hold(350)
    expect(await paint(page, ring, [0.125, 0.625])).toEqual([second, first])

    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await hold(0)).toEqual(['ghost-progress-active-pulse'])
    const quarters = [0.125, 0.375, 0.625, 0.875]
    expect(await paint(page, ring, quarters)).toEqual(quarters.map(() => first))
    // The band is over the ring halfway, and keeps away from the track color.
    const duration = await ring.evaluate((root) =>
      Number(
        root.getAnimations({ subtree: true })[0]?.effect?.getComputedTiming()
          .duration,
      ),
    )
    await hold(duration / 2)
    const pulsing = await paint(page, ring, quarters)
    expect(pulsing).not.toContainEqual(first)
    if (!second) throw new Error('Expected a track color')
    for (const color of pulsing) {
      expect(contrast(color, second)).toBeGreaterThanOrEqual(3)
    }
  })

  for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      test(`every tone keeps 3:1 against its track in ${theme} ${mode}`, async ({
        page,
        playgroundUrl,
      }) => {
        const preview = await waitForExamplePreview(
          page,
          playgroundUrl,
          exampleId,
          { theme, mode },
        )
        const ring = upload(preview)
        await enlarge(ring)
        await setShare(ring, 0.5)
        for (const tone of [
          'accent',
          'neutral',
          'danger',
          'success',
          'warning',
        ]) {
          await ring.evaluate((root, value) => {
            root.setAttribute('data-tone', value)
          }, tone)
          const [fill, track] = await paint(page, ring, [0.25, 0.75])
          if (!fill || !track) throw new Error('Expected two samples')
          expect
            .soft(contrast(fill, track), `${theme} ${mode} ${tone}`)
            .toBeGreaterThanOrEqual(3)
        }
      })
    }
  }

  test('is drawn in system colors in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await waitForExamplePreview(page, playgroundUrl, exampleId)
    const ring = upload(preview)
    const colors = await ring.evaluate((root) => {
      const indicator = root.querySelector('[data-part="indicator"]')
      if (!indicator) throw new Error('Expected a progress indicator')
      const probe = document.createElement('span')
      root.append(probe)
      const system = (color: string) => {
        probe.style.color = color
        return getComputedStyle(probe).color
      }
      const result = {
        ring: getComputedStyle(indicator).backgroundImage,
        fill: system('Highlight'),
        track: system('Canvas'),
      }
      probe.remove()
      return result
    })
    expect(colors.ring).toContain(colors.fill)
    expect(colors.ring).toContain(colors.track)
  })
})
