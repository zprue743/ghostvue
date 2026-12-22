import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'

/**
 * Neutral soft fills mix the neutral tone into the page surface. Every shipped
 * palette has a blue-grey (default, vibrant), teal-grey (calm) or pure grey
 * (mono) surface and neutral tone, so a correct mix never paints more red
 * than blue. Mixing in OKLCH broke this in dark mode: Chromium treats both
 * near-grey inputs as having no hue, keeps their small chroma at hue 0 and
 * paints a pink-brown fill and border.
 */
const themes = ['default', 'calm', 'vibrant', 'mono'] as const
const appearances = ['light', 'dark'] as const

// Themed examples whose named instance renders the soft variant and the
// neutral tone, whether by default (Badge) or explicitly (InlineAlert).
const cases = [
  {
    name: 'Badge',
    exampleId: 'badge/themed',
    selector: '.ghost-badge',
    text: 'Draft',
  },
  {
    name: 'InlineAlert',
    exampleId: 'inline-alert/status-tones',
    selector: '.ghost-inline-alert',
    text: 'Maintenance window on Sunday',
  },
] as const

for (const { name, exampleId, selector, text } of cases) {
  for (const theme of themes) {
    for (const mode of appearances) {
      test(`neutral soft ${name} keeps the surface hue in ${theme} ${mode}`, async ({
        page,
      }) => {
        const playground = await startStaticServer('apps/playground/dist')
        try {
          await page.emulateMedia({ reducedMotion: 'reduce' })
          await page.goto(
            `${playground.url}/examples.html?id=${exampleId}&theme=${theme}&mode=${mode}`,
          )
          const element = page.locator(selector).filter({ hasText: text })
          await expect(element).toBeVisible()
          await expect(element).not.toHaveAttribute(
            'data-tone',
            /^(?!neutral$).+/,
          )
          await expect(element).not.toHaveAttribute(
            'data-variant',
            /^(?!soft$).+/,
          )
          // Read settled colors even if a token host still animates a change.
          await page.addStyleTag({
            content: `${selector} { transition: none !important; }`,
          })

          const painted = await element.evaluate((root) => {
            const context = document
              .createElement('canvas')
              .getContext('2d', { willReadFrequently: true })
            if (!context)
              throw new Error('Canvas is required to resolve CSS colors')
            // Paint each computed color so the channels are what Chromium
            // draws, whatever color space it serializes the mix in.
            const paint = (value: string) => {
              context.clearRect(0, 0, 1, 1)
              context.fillStyle = value
              context.fillRect(0, 0, 1, 1)
              const [red = 0, green = 0, blue = 0, alpha = 0] =
                context.getImageData(0, 0, 1, 1).data
              return { red, green, blue, alpha }
            }
            const style = getComputedStyle(root)
            return {
              background: paint(style.backgroundColor),
              border: paint(style.borderTopColor),
            }
          })

          for (const [part, rgba] of Object.entries(painted)) {
            const context = `${theme} ${mode} ${name} ${part} rgb(${String(rgba.red)}, ${String(rgba.green)}, ${String(rgba.blue)})`
            expect(rgba.alpha, context).toBe(255)
            expect(rgba.blue, context).toBeGreaterThanOrEqual(rgba.red)
          }
        } finally {
          await playground.close()
        }
      })
    }
  }
}
