import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

test.describe('GhostProgress', () => {
  test('keeps the upload queue at the same pace across bundled themes', async ({
    page,
    playgroundUrl,
  }) => {
    for (const theme of ['default', 'calm', 'mono', 'vibrant'] as const) {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const queue = await waitForExamplePreview(
        page,
        playgroundUrl,
        'progress/upload-queue',
        { theme },
      )
      const upload = queue.getByRole('progressbar', {
        name: 'Uploading tokens-bundle.tar.gz',
      })
      const fill = upload.locator('[data-part="indicator"]')
      const verifying = queue
        .getByRole('progressbar', {
          name: 'Verifying manifest-signatures.json',
        })
        .locator('[data-part="indicator"]')

      await expect(page.locator('html')).toHaveAttribute(
        'data-ghost-theme',
        theme,
      )
      await expect(verifying).toHaveCSS(
        'animation-name',
        'ghost-progress-indeterminate',
      )
      await expect(verifying).toHaveCSS('animation-duration', '0.7s')
      await queue.getByRole('button', { name: 'Advance +15%' }).click()
      await expect(upload).toHaveAttribute('aria-valuenow', '80')
      await expect(fill).toHaveCSS('transition-property', 'inline-size')
      await expect(fill).toHaveCSS('transition-duration', '0.12s')
      await queue.getByRole('button', { name: 'Reset' }).click()
      await expect(upload).toHaveAttribute('aria-valuenow', '65')

      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(verifying).toHaveCSS(
        'animation-name',
        'ghost-progress-pulse',
      )
      await expect(verifying).toHaveCSS('animation-duration', '0.7s')
      await expect(fill).toHaveCSS('transition-duration', '0.08s')

      await queue.evaluate((element) => {
        element.style.setProperty('--ghost-motion-intensity', '0')
      })
      await expect(verifying).toHaveCSS('animation-duration', '0s')
      await expect(fill).toHaveCSS('transition-duration', '0s')
    }
  })

  test('sweeps the indeterminate fill from inline-start to inline-end in LTR and RTL', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const queue = await waitForExamplePreview(
      page,
      playgroundUrl,
      'progress/upload-queue',
    )
    const verifying = queue.getByRole('progressbar', {
      name: 'Verifying manifest-signatures.json',
    })
    await expect(verifying).toHaveAttribute('data-state', 'indeterminate')

    // Freezes the sweep at points through its cycle and returns the fill's
    // center relative to the track's inline-start edge, as a fraction of the
    // track width (0 = inline-start, 1 = inline-end).
    const sweep = (dir: 'ltr' | 'rtl') =>
      verifying.evaluate((root, direction) => {
        root.closest('.upload-queue')?.setAttribute('dir', direction)
        const indicator = root.querySelector('[data-part="indicator"]')
        if (!(indicator instanceof HTMLElement))
          throw new Error('Expected a progress indicator')
        const animation = indicator
          .getAnimations()
          .find(
            (candidate) =>
              candidate instanceof CSSAnimation &&
              candidate.animationName === 'ghost-progress-indeterminate',
          )
        if (!animation) throw new Error('Expected the indeterminate sweep')
        animation.pause()
        const duration = Number(animation.effect?.getComputedTiming().duration)
        const track = root.getBoundingClientRect()
        return [0, 0.1, 0.2, 0.4, 0.7, 0.99].map((fraction) => {
          animation.currentTime = duration * fraction
          const fill = indicator.getBoundingClientRect()
          const center = fill.left + fill.width / 2 - track.left
          const fromStart = direction === 'rtl' ? track.width - center : center
          return fromStart / track.width
        })
      }, dir)

    for (const dir of ['ltr', 'rtl'] as const) {
      const positions = await sweep(dir)
      // Starts before inline-start, moves only toward inline-end, and ends
      // past it: under RTL a physical translateX ran the other way.
      expect(positions[0], dir).toBeLessThan(0)
      expect(positions.at(-1), dir).toBeGreaterThan(1)
      for (let index = 1; index < positions.length; index += 1) {
        expect(positions[index], dir).toBeGreaterThanOrEqual(
          positions[index - 1] ?? Number.POSITIVE_INFINITY,
        )
      }
    }
  })

  test('exposes determinate and indeterminate progressbars and has no axe violations', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const heading = page.getByRole('heading', {
        name: 'GhostProgress',
        level: 2,
      })
      await expect(heading).toBeVisible()

      const determinate = page.getByTestId('progress-determinate')
      await expect(determinate).toHaveRole('progressbar')
      await expect(determinate).toHaveAttribute('aria-valuenow', '40')
      await expect(determinate).toHaveAttribute('aria-valuemax', '100')
      await expect(determinate).toHaveAttribute('aria-valuetext', '40%')
      await expect(determinate).not.toHaveAttribute('data-state')

      const valued = page.getByTestId('progress-value-text')
      await expect(valued).toHaveAttribute('aria-valuenow', '3')
      await expect(valued).toHaveAttribute('aria-valuemax', '10')
      await expect(valued).toHaveAttribute('aria-valuetext', '3 of 10 files')

      const indeterminate = page.getByTestId('progress-indeterminate')
      await expect(indeterminate).toHaveRole('progressbar')
      await expect(indeterminate).toHaveAttribute('data-state', 'indeterminate')
      await expect(indeterminate).not.toHaveAttribute('aria-valuenow')
      await expect(indeterminate).not.toHaveAttribute('aria-valuetext')

      const themed = page.getByTestId('progress-themed')
      await expect(themed).toHaveAttribute('data-size', 'sm')
      await expect(themed).toHaveAttribute('data-tone', 'neutral')
      const box = await themed.boundingBox()
      expect(box).not.toBeNull()
      expect(box?.width).toBeGreaterThan(8)
      expect(box?.height).toBeGreaterThan(0)

      const sliding = await themed.evaluate((element) => {
        const indicator = element.querySelector('[data-part="indicator"]')
        if (!(indicator instanceof HTMLElement)) {
          return { animationName: 'missing' }
        }
        return { animationName: getComputedStyle(indicator).animationName }
      })
      expect(sliding.animationName).toBe('none')

      await page.emulateMedia({ reducedMotion: 'reduce' })
      const themedIndeterminate = page.getByTestId(
        'progress-themed-indeterminate',
      )
      expect(
        await themedIndeterminate.evaluate((element) => {
          const indicator = element.querySelector('[data-part="indicator"]')
          if (!(indicator instanceof HTMLElement)) return 'missing'
          return getComputedStyle(indicator).animationName
        }),
      ).toBe('ghost-progress-pulse')

      const results = await new AxeBuilder({ page })
        .include('[aria-labelledby="progress-heading"]')
        .analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      test(`status tone fills keep 3:1 against the track in ${theme} ${mode}`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const jobs = await waitForExamplePreview(
          page,
          playgroundUrl,
          'progress/status-tones',
          { theme, mode },
        )
        const bars = jobs.locator('.ghost-progress')
        await expect(bars).toHaveCount(4)

        const samples = await bars.evaluateAll((roots) => {
          const context = document.createElement('canvas').getContext('2d')
          if (!context)
            throw new Error('Canvas is required to resolve CSS colors')
          const rgba = (value: string) => {
            context.clearRect(0, 0, 1, 1)
            context.fillStyle = value
            context.fillRect(0, 0, 1, 1)
            return Array.from(context.getImageData(0, 0, 1, 1).data)
          }
          const luminance = (channels: number[]) => {
            const [r = 0, g = 0, b = 0] = channels.map((channel) => {
              const value = channel / 255
              return value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4
            })
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
          }
          return roots.map((root) => {
            const indicator = root.querySelector('[data-part="indicator"]')
            if (!(indicator instanceof HTMLElement))
              throw new Error('Expected a progress indicator')
            // Freeze the reduced-motion pulse at its trough (50% of the
            // cycle) so the sample cannot be taken at the full-opacity peak.
            const pulse = indicator
              .getAnimations()
              .find(
                (animation) =>
                  animation instanceof CSSAnimation &&
                  animation.animationName === 'ghost-progress-pulse',
              )
            if (pulse) {
              pulse.pause()
              const duration = Number(
                pulse.effect?.getComputedTiming().duration,
              )
              pulse.currentTime = duration / 2
            }
            const fill = rgba(getComputedStyle(indicator).backgroundColor)
            const track = rgba(getComputedStyle(root).backgroundColor)
            const opacity = Number(getComputedStyle(indicator).opacity)
            // The page composites the fill at its opacity over the track.
            const shown = fill
              .slice(0, 3)
              .map(
                (channel, index) =>
                  channel * opacity + (track[index] ?? 0) * (1 - opacity),
              )
            const fillLuminance = luminance(shown)
            const trackLuminance = luminance(track)
            return {
              tone: root.getAttribute('data-tone') ?? 'accent',
              state: root.getAttribute('data-state') ?? 'determinate',
              paused: Boolean(pulse),
              opacity,
              trackAlpha: track[3],
              ratio:
                (Math.max(fillLuminance, trackLuminance) + 0.05) /
                (Math.min(fillLuminance, trackLuminance) + 0.05),
            }
          })
        })

        expect(
          samples.map(({ tone, state }) => `${tone} ${state}`).sort(),
        ).toEqual([
          'success determinate',
          'success indeterminate',
          'warning determinate',
          'warning indeterminate',
        ])
        for (const sample of samples) {
          const description = `${theme} ${mode} ${sample.tone} ${sample.state}`
          test.info().annotations.push({
            type: description,
            description: JSON.stringify(sample),
          })
          expect.soft(sample.trackAlpha, `${description} track`).toBe(255)
          if (sample.state === 'indeterminate') {
            expect.soft(sample.paused, `${description} pulse`).toBe(true)
            expect.soft(sample.opacity, `${description} trough`).toBeLessThan(1)
          }
          expect
            .soft(sample.ratio, `${description} fill`)
            .toBeGreaterThanOrEqual(3)
        }
      })
    }
  }

  for (const mode of ['light', 'dark'] as const) {
    test(`status tones stay distinct from neutral and danger in mono ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      const jobs = await waitForExamplePreview(
        page,
        playgroundUrl,
        'progress/status-tones',
        { theme: 'mono', mode },
      )
      const bars = jobs.locator('.ghost-progress')
      await expect(bars).toHaveCount(4)

      // Reuse the example's bars in neutral, success, warning, danger order.
      const fills = await bars.evaluateAll((roots) => {
        const tones = ['neutral', 'success', 'warning', 'danger']
        return roots.map((root, index) => {
          const tone = tones[index] ?? 'neutral'
          root.setAttribute('data-tone', tone)
          const indicator = root.querySelector('[data-part="indicator"]')
          if (!indicator) throw new Error('Expected a progress indicator')
          return { tone, fill: getComputedStyle(indicator).backgroundColor }
        })
      })
      for (let index = 1; index < fills.length; index += 1) {
        const previous = fills[index - 1]
        const current = fills[index]
        if (!previous || !current) continue
        expect
          .soft(current.fill, `${previous.tone} and ${current.tone} fill`)
          .not.toBe(previous.fill)
      }
    })
  }

  test('status-tone bars say their status in text and pass axe', async ({
    page,
    playgroundUrl,
  }) => {
    const jobs = await waitForExamplePreview(
      page,
      playgroundUrl,
      'progress/status-tones',
    )

    // Read the status from the accessibility tree, never from the fill.
    const backup = jobs.getByRole('progressbar', { name: 'Nightly backup' })
    await expect(backup).toHaveAttribute('data-tone', 'success')
    await expect(backup).toHaveAttribute('aria-valuetext', /on track/)

    const checksums = jobs.getByRole('progressbar', {
      name: 'Verifying checksums',
    })
    await expect(checksums).toHaveAttribute('data-state', 'indeterminate')
    await expect(checksums).toHaveAttribute('data-tone', 'success')
    await expect(checksums).toHaveAccessibleDescription(/healthy/i)

    const files = jobs.getByRole('progressbar', { name: 'Syncing files' })
    await expect(files).toHaveAttribute('data-tone', 'warning')
    await expect(files).toHaveAccessibleDescription(/behind schedule/i)

    const storage = jobs.getByRole('progressbar', {
      name: 'Reconnecting to storage, retrying',
    })
    await expect(storage).toHaveAttribute('data-state', 'indeterminate')
    await expect(storage).toHaveAttribute('data-tone', 'warning')

    await expect(jobs.locator('.ghost-progress[data-tone]')).toHaveCount(4)

    const results = await new AxeBuilder({ page })
      .include('[data-testid="ghost-example-preview"]')
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('crosses the active fill from inline-start to inline-end in every tone and size', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const run = await waitForExamplePreview(
      page,
      playgroundUrl,
      'progress/active',
    )
    const bar = run.getByRole('progressbar', { name: 'Release 2.4.0' })
    await expect(bar).toHaveAttribute('data-active', '')
    await expect(bar).toHaveAttribute('aria-valuenow', '2')

    const results = await bar.evaluate((root) => {
      const indicator = root.querySelector('[data-part="indicator"]')
      if (!(indicator instanceof HTMLElement))
        throw new Error('Expected a progress indicator')
      const boxes = () =>
        [root, indicator].map((element) => {
          const { width, height } = element.getBoundingClientRect()
          return [width, height]
        })
      const samples = []
      for (const dir of ['ltr', 'rtl']) {
        root.closest('.release-run')?.setAttribute('dir', dir)
        for (const tone of [
          'accent',
          'neutral',
          'danger',
          'success',
          'warning',
        ]) {
          for (const size of ['sm', 'md', 'lg']) {
            root.setAttribute('data-tone', tone)
            root.setAttribute('data-size', size)
            root.removeAttribute('data-active')
            const still = boxes()
            root.setAttribute('data-active', '')
            const band = indicator
              .getAnimations({ subtree: true })
              .find(
                (animation) =>
                  animation instanceof CSSAnimation &&
                  animation.animationName === 'ghost-progress-active',
              )
            if (!band) throw new Error('Expected the active band')
            band.pause()
            const duration = Number(band.effect?.getComputedTiming().duration)
            const sign = dir === 'rtl' ? -1 : 1
            const offsets = [0, 0.25, 0.5, 0.75, 0.999].map((fraction) => {
              band.currentTime = duration * fraction
              const { transform } = getComputedStyle(indicator, '::after')
              // Band offset in fill widths, positive toward inline-end.
              return (
                (sign * new DOMMatrix(transform).m41) / indicator.clientWidth
              )
            })
            samples.push({
              name: `${dir} ${tone} ${size}`,
              offsets,
              still,
              moving: boxes(),
            })
          }
        }
      }
      return samples
    })

    expect(results).toHaveLength(30)
    for (const { name, offsets, still, moving } of results) {
      expect(offsets[0], name).toBeCloseTo(-1, 2)
      expect(offsets.at(-1), name).toBeCloseTo(1, 1)
      expect(
        [...offsets].sort((a, b) => a - b),
        name,
      ).toEqual(offsets)
      expect(moving, name).toEqual(still)
    }
  })

  test('stops the active motion on pause and at completion', async ({
    page,
    playgroundUrl,
  }) => {
    const run = await waitForExamplePreview(
      page,
      playgroundUrl,
      'progress/active',
    )
    const bar = run.getByRole('progressbar', { name: 'Release 2.4.0' })
    await expect(bar).toHaveAttribute('aria-valuetext', /Running checks/)

    await run.getByRole('button', { name: 'Pause' }).click()
    await expect(bar).not.toHaveAttribute('data-active')
    await expect(bar).toHaveAttribute('aria-valuetext', /Paused/)
    await run.getByRole('button', { name: 'Resume' }).click()
    await expect(bar).toHaveAttribute('data-active', '')

    const finish = run.getByRole('button', { name: 'Finish step' })
    await finish.click()
    await finish.click()
    await expect(bar).toHaveAttribute('aria-valuenow', '4')
    await expect(bar).not.toHaveAttribute('data-active')

    const results = await new AxeBuilder({ page })
      .include('[data-testid="ghost-example-preview"]')
      .analyze()
    expect(results.violations).toEqual([])
  })

  for (const theme of ['default', 'calm', 'vibrant', 'mono'] as const) {
    test(`pulses the active fill in place and keeps its contrast in ${theme}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      for (const mode of ['light', 'dark'] as const) {
        const run = await waitForExamplePreview(
          page,
          playgroundUrl,
          'progress/active',
          { theme, mode },
        )
        const samples = await run
          .getByRole('progressbar', { name: 'Release 2.4.0' })
          .evaluate((root) => {
            const indicator = root.querySelector('[data-part="indicator"]')
            if (!(indicator instanceof HTMLElement))
              throw new Error('Expected a progress indicator')
            // Isolates paint: a width change would move the sampled points.
            indicator.style.transition = 'none'
            const context = document.createElement('canvas').getContext('2d')
            if (!context)
              throw new Error('Canvas is required to resolve CSS colors')
            const luminance = (channels: number[]) => {
              const [r = 0, g = 0, b = 0] = channels.map((channel) => {
                const value = channel / 255
                return value <= 0.04045
                  ? value / 12.92
                  : ((value + 0.055) / 1.055) ** 2.4
              })
              return 0.2126 * r + 0.7152 * g + 0.0722 * b
            }
            const contrast = (a: number[], b: number[]) => {
              const [low = 0, high = 0] = [luminance(a), luminance(b)].sort(
                (x, y) => x - y,
              )
              return (high + 0.05) / (low + 0.05)
            }
            const rgba = (color: string) => {
              context.clearRect(0, 0, 1, 1)
              context.fillStyle = color
              context.fillRect(0, 0, 1, 1)
              const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(
                0,
                0,
                1,
                1,
              ).data
              return { rgb: [r, g, b], alpha: a / 255 }
            }

            return ['accent', 'neutral', 'danger', 'success', 'warning'].map(
              (tone) => {
                root.setAttribute('data-tone', tone)
                const pulse = indicator
                  .getAnimations({ subtree: true })
                  .find(
                    (animation) =>
                      animation instanceof CSSAnimation &&
                      animation.animationName === 'ghost-progress-active-pulse',
                  )
                if (!pulse) throw new Error('Expected the active pulse')
                pulse.pause()
                pulse.currentTime =
                  Number(pulse.effect?.getComputedTiming().duration) / 2

                const band = getComputedStyle(indicator, '::after')
                const opacity = Number(band.opacity)
                const stops = (
                  band.backgroundImage.match(/(?:rgba?|color)\([^)]*\)/g) ?? []
                ).map(rgba)
                const track = rgba(getComputedStyle(root).backgroundColor).rgb
                const resting = rgba(
                  getComputedStyle(indicator).backgroundColor,
                ).rgb
                // Composite the gradient over the fill as the page does. CSS
                // interpolates premultiplied colors; a canvas gradient does not.
                const points = stops.slice(1).flatMap((to, index) => {
                  const from = stops[index] ?? to
                  return Array.from({ length: 21 }, (_, step) => {
                    const t = step / 20
                    const alpha = from.alpha * (1 - t) + to.alpha * t
                    return resting.map(
                      (channel, c) =>
                        channel * (1 - alpha * opacity) +
                        opacity *
                          ((from.rgb[c] ?? 0) * from.alpha * (1 - t) +
                            (to.rgb[c] ?? 0) * to.alpha * t),
                    )
                  })
                })
                return {
                  tone,
                  stops: stops.length,
                  opacity,
                  transform: band.transform,
                  resting: contrast(resting, track),
                  lowest: Math.min(
                    ...points.map((point) => contrast(point, track)),
                  ),
                  shown: Math.max(
                    ...points.map((point) => contrast(point, resting)),
                  ),
                }
              },
            )
          })

        for (const sample of samples) {
          const description = `${theme} ${mode} ${sample.tone} ${JSON.stringify(sample)}`
          expect.soft(sample.stops, description).toBe(5)
          expect.soft(sample.transform, description).toBe('none')
          expect.soft(sample.opacity, description).toBeCloseTo(0.5)
          // Dark accent and danger rest under 3:1; the band must not lower them.
          expect
            .soft(sample.lowest, description)
            .toBeGreaterThanOrEqual(Math.min(3, sample.resting) - 0.01)
          // The pulse stays visible even on a text-colored fill.
          expect.soft(sample.shown, description).toBeGreaterThan(1.15)
        }
      }
    })
  }

  test('draws the active band from system colors in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const run = await waitForExamplePreview(
      page,
      playgroundUrl,
      'progress/active',
    )
    const colors = await run
      .getByRole('progressbar', { name: 'Release 2.4.0' })
      .evaluate((root) => {
        const indicator = root.querySelector('[data-part="indicator"]')
        if (!indicator) throw new Error('Expected a progress indicator')
        const probe = document.createElement('span')
        root.append(probe)
        const system = (color: string) => {
          probe.style.color = color
          return getComputedStyle(probe).color
        }
        const result = {
          fill: getComputedStyle(indicator).backgroundColor,
          highlight: system('Highlight'),
          band: getComputedStyle(indicator, '::after').backgroundImage,
          canvasText: system('CanvasText'),
        }
        probe.remove()
        return result
      })
    expect(colors.fill).toBe(colors.highlight)
    expect(colors.band).toContain(colors.canvasText)
  })

  test('animates the headless indeterminate example in both directions and pulses under reduced motion', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'progress/indeterminate',
    )
    const bar = preview.getByRole('progressbar', { name: 'Preparing export' })
    const sample = (dir: 'ltr' | 'rtl') =>
      bar.evaluate((root, direction) => {
        root.parentElement?.setAttribute('dir', direction)
        const indicator = root.querySelector('[data-part="indicator"]')
        const animation = indicator?.getAnimations()[0]
        if (!indicator || !animation)
          throw new Error('Expected an animated indicator')
        animation.pause()
        const duration = Number(animation.effect?.getComputedTiming().duration)
        const track = root.getBoundingClientRect()
        return [0, 0.25, 0.5, 0.75, 0.999].map((fraction) => {
          animation.currentTime = duration * fraction
          const fill = indicator.getBoundingClientRect()
          const start =
            direction === 'rtl'
              ? track.right - fill.right
              : fill.left - track.left
          return {
            start: start / track.width,
            width: fill.width / track.width,
            opacity: Number(getComputedStyle(indicator).opacity),
          }
        })
      }, dir)

    for (const dir of ['ltr', 'rtl'] as const) {
      const starts = (await sample(dir)).map(({ start }) => start)
      expect(starts[0], dir).toBeLessThan(-0.3)
      expect(starts.at(-1), dir).toBeGreaterThan(0.9)
      expect(
        [...starts].sort((a, b) => a - b),
        dir,
      ).toEqual(starts)
    }

    await page.emulateMedia({ reducedMotion: 'reduce' })
    const pulse = await sample('ltr')
    expect(new Set(pulse.map(({ start }) => start.toFixed(2))).size).toBe(1)
    expect(pulse[2]?.width).toBeGreaterThan(0.9)
    expect(pulse[0]?.opacity).toBeCloseTo(1)
    expect(pulse[2]?.opacity).toBeCloseTo(0.6)
  })
})
