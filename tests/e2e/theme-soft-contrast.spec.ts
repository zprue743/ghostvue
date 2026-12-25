import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import type { Locator, Page } from '@playwright/test'

import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'
import { paintedColor } from '../support/painted-color'
import { expect, playgroundTest as test } from '../support/playground'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * Hover and press add a layer of the text color behind soft, outline and ghost
 * Button text, and soft text also sits on a tint of its own tone. No token
 * holds those colors, so the token contrast check cannot see them. These read
 * what the browser composes, on the shipped palettes and three brand colors
 * that pass every token pair but failed here.
 */
const palettes = [
  'default',
  'calm',
  'vibrant',
  'mono',
  '#0f766e',
  '#767676',
  '#e11d48',
] as const
const modes = ['light', 'dark'] as const
const tones = ['accent', 'neutral', 'danger'] as const

async function paletteCss(palette: (typeof palettes)[number]): Promise<string> {
  if (palette.startsWith('#')) {
    return defineTheme({ name: 'brand', primary: palette }).css
  }
  // The page already loads the default palette.
  if (palette === 'default') return ''
  return readFile(
    resolve(process.cwd(), `packages/themes/src/generated/${palette}.css`),
    'utf8',
  )
}

/** Text contrast on the surface, the fill and the state layer together. */
async function textContrast(control: Locator): Promise<number> {
  const style = await control.evaluate((element) => {
    const own = getComputedStyle(element)
    const layer = getComputedStyle(element, '::after')
    return {
      surface: own.getPropertyValue('--ghost-surface-bg'),
      fill: own.backgroundColor,
      text: own.color,
      layer:
        layer.content === 'none'
          ? null
          : { color: layer.backgroundColor, opacity: Number(layer.opacity) },
    }
  })
  const background = [
    { color: style.surface },
    { color: style.fill },
    ...(style.layer ? [style.layer] : []),
  ]
  return wcagContrastRatio(
    await paintedColor(control, [{ color: style.text }]),
    await paintedColor(control, background),
  )
}

async function layerOpacity(control: Locator): Promise<number> {
  return control.evaluate((element) =>
    Number(getComputedStyle(element, '::after').opacity),
  )
}

async function openTreatments(page: Page, url: string): Promise<Locator> {
  await page.goto(`${url}/theme-states.html`)
  // Read final colors: states change through short transitions.
  await page.addStyleTag({
    content: '*, ::before, ::after { transition: none !important; }',
  })
  return page.getByTestId('treatments')
}

test.describe('Rendered contrast of soft, outline and ghost treatments', () => {
  for (const palette of palettes) {
    for (const mode of modes) {
      test(`${palette} ${mode} text stays at 4.5:1 in every state`, async ({
        page,
        playgroundUrl,
      }) => {
        const css = await paletteCss(palette)
        const host = await openTreatments(page, playgroundUrl)
        if (css) await page.addStyleTag({ content: css })
        await host.evaluate(
          (element, [theme, value]) => {
            element.setAttribute('data-ghost-theme', theme)
            element.setAttribute('data-ghost-mode', value)
          },
          [palette.startsWith('#') ? 'brand' : palette, mode] as const,
        )

        for (const tone of tones) {
          const badge = host.getByText(`${tone} badge`)
          expect
            .soft(await textContrast(badge), `${tone} badge`)
            .toBeGreaterThanOrEqual(4.5)

          for (const variant of ['button', 'outline', 'ghost']) {
            const name = `${tone} ${variant}`
            const button = host.getByRole('button', { name })
            await page.mouse.move(0, 0)
            expect(await layerOpacity(button)).toBe(0)
            expect
              .soft(await textContrast(button), `${name} at rest`)
              .toBeGreaterThanOrEqual(4.5)

            await button.hover()
            const hover = await layerOpacity(button)
            expect(hover).toBeGreaterThan(0)
            expect
              .soft(await textContrast(button), `${name} on hover`)
              .toBeGreaterThanOrEqual(4.5)

            await page.mouse.down()
            expect(await layerOpacity(button)).toBeGreaterThan(hover)
            expect
              .soft(await textContrast(button), `${name} pressed`)
              .toBeGreaterThanOrEqual(4.5)
            await page.mouse.up()

            await page.mouse.move(0, 0)
            for (const state of ['aria-pressed', 'aria-grabbed']) {
              await button.evaluate((element, attribute) => {
                element.setAttribute(attribute, 'true')
              }, state)
              expect(await layerOpacity(button)).toBeGreaterThan(0)
              expect
                .soft(await textContrast(button), `${name} with ${state}`)
                .toBeGreaterThanOrEqual(4.5)
              await button.evaluate((element, attribute) => {
                element.removeAttribute(attribute)
              }, state)
            }
          }
        }
      })
    }
  }

  test('the tone alone as text fails on hover while the token pairs pass', async ({
    page,
    playgroundUrl,
  }) => {
    // `defineTheme` throws when a token pair is below 4.5:1, so this passes.
    const css = await paletteCss('#0f766e')
    const host = await openTreatments(page, playgroundUrl)
    await page.addStyleTag({ content: css })
    await host.evaluate((element) => {
      element.setAttribute('data-ghost-theme', 'brand')
      element.setAttribute('data-ghost-mode', 'light')
    })
    const button = host.getByRole('button', { name: 'accent button' })
    await button.evaluate((element) => {
      element.style.setProperty(
        '--_ghost-button-color',
        'var(--_ghost-button-tone-color)',
      )
    })
    expect(await textContrast(button)).toBeGreaterThanOrEqual(4.5)
    await button.hover()
    expect(await textContrast(button)).toBeLessThan(4.5)
  })

  test('outline and ghost buttons keep the plain tone at rest', async ({
    page,
    playgroundUrl,
  }) => {
    const host = await openTreatments(page, playgroundUrl)
    for (const variant of ['outline', 'ghost']) {
      const button = host.getByRole('button', { name: `accent ${variant}` })
      const colors = () =>
        button.evaluate((element) => {
          const style = getComputedStyle(element)
          return {
            text: style.color,
            tone: style.getPropertyValue('--ghost-action-primary-bg'),
          }
        })
      const rest = await colors()
      const tone = await paintedColor(button, [{ color: rest.tone }])
      expect(await paintedColor(button, [{ color: rest.text }])).toBe(tone)
      await button.hover()
      const hover = await colors()
      expect(await paintedColor(button, [{ color: hover.text }])).not.toBe(tone)
    }
  })
})
