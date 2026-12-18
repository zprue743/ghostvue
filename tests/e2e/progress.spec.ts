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
})
