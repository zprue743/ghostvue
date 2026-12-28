import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * Pace of loops (docs/components/progress-spec.md, "Pace of loops"): the
 * spinner period, and every loop on it, is 700ms for any motion intensity above
 * 0 and nothing at 0, while the update of a progress value still scales.
 */

const themesSrc = resolve(process.cwd(), 'packages/themes/src')
const read = (path: string) =>
  readFile(resolve(themesSrc, path), 'utf8').then((css) =>
    css.replace(/^@import [^;]+;$/gm, ''),
  )

const brand = defineTheme({ name: 'brand', primary: 200, motionIntensity: 0.3 })
const themes = ['default', 'calm', 'vibrant', 'mono', 'brand'] as const

const parts = `
  <span class="ghost-spinner"></span>
  <div class="ghost-progress">
    <div data-part="indicator" style="inline-size: 60%"></div>
  </div>
  <div class="ghost-progress" data-state="indeterminate">
    <div data-part="indicator"></div>
  </div>
  <div class="ghost-progress" data-active style="inline-size: 200px">
    <div data-part="indicator" style="inline-size: 100%"></div>
  </div>`

async function load(page: Page, theme: string, style = '') {
  const sheets = await Promise.all(
    [
      'generated/tokens.css',
      'generated/calm.css',
      'generated/vibrant.css',
      'generated/mono.css',
      'recipes.css',
      'base.css',
      'ghost-spinner.css',
      'ghost-progress.css',
    ].map(read),
  )
  await page.setContent(
    `<div class="ghost-theme" data-ghost-theme="${theme}" style="${style}">
       <section data-testid="part">${parts}</section>
     </div>`,
  )
  for (const content of [...sheets, brand.css]) {
    await page.addStyleTag({ content })
  }
}

/** Durations of the spinner, the unknown value, the band and the update. */
function durations(page: Page) {
  return page.evaluate(() => {
    const [known, unknown, active] = [
      ...document.querySelectorAll('.ghost-progress > [data-part]'),
    ]
    const spinner = document.querySelector('.ghost-spinner')
    if (!spinner || !known || !unknown || !active) throw new Error('no parts')
    return {
      spinner: getComputedStyle(spinner, '::before').animationDuration,
      unknown: getComputedStyle(unknown).animationDuration,
      active: getComputedStyle(active, '::after').animationDuration,
      update: getComputedStyle(known).transitionDuration,
    }
  })
}

test.describe('pace of loops', () => {
  for (const theme of themes) {
    test(`is the same above 0 and stops at 0 in ${theme}`, async ({ page }) => {
      await load(page, theme)
      const part = page.getByTestId('part')
      const own = await durations(page)
      expect(own).toMatchObject({
        spinner: '0.7s',
        unknown: '0.7s',
        active: '1.4s',
        update: '0.12s',
      })
      for (const intensity of ['0.00001', '0.3', '0.5', '1', '0']) {
        await part.evaluate((element, value) => {
          element.style.setProperty('--ghost-motion-intensity', value)
        }, intensity)
        const loops = await durations(page)
        expect([loops.spinner, loops.unknown, loops.active]).toEqual(
          intensity === '0' ? ['0s', '0s', '0s'] : ['0.7s', '0.7s', '1.4s'],
        )
      }
    })
  }

  test("keeps an app's own duration, on the host and on a part", async ({
    page,
  }) => {
    await load(page, 'calm', '--ghost-action-spinner-duration: 2s')
    expect((await durations(page)).spinner).toBe('2s')
    await load(page, 'calm')
    await page.getByTestId('part').evaluate((element) => {
      element.style.setProperty('--ghost-action-spinner-duration', '3s')
      element.style.setProperty('--ghost-motion-intensity', '0.5')
    })
    expect((await durations(page)).spinner).toBe('3s')
  })

  test('still shortens the update of a value', async ({ page }) => {
    await load(page, 'default')
    await page.getByTestId('part').evaluate((element) => {
      element.style.setProperty('--ghost-motion-intensity', '0.5')
    })
    expect((await durations(page)).update).toBe('0.06s')
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`moves the band evenly, ${dir}`, async ({ page }) => {
      await load(page, 'default')
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      // The band's position at four equal steps of one pass.
      const positions = await page.evaluate(() => {
        const band = document.querySelector('[data-active] > [data-part]')
        if (!band) throw new Error('no band')
        const animation = document.getAnimations().find((entry) => {
          const effect = entry.effect as KeyframeEffect
          return effect.target === band && effect.pseudoElement === '::after'
        })
        if (!animation) throw new Error('no animation')
        animation.pause()
        return [0, 350, 700, 1050].map((time) => {
          animation.currentTime = time
          const style = getComputedStyle(band, '::after')
          const matrix = new DOMMatrix(style.transform)
          return matrix.m41
        })
      })
      const steps = positions.slice(1).map((x, i) => x - (positions[i] ?? 0))
      expect(Math.abs(steps[0] ?? 0)).toBeGreaterThan(1)
      for (const step of steps) expect(step).toBeCloseTo(steps[0] ?? 0, 0)
    })
  }
})
