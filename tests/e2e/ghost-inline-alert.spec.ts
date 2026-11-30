import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'

const themes = ['default', 'calm', 'vibrant', 'mono'] as const
const appearances = ['light', 'dark'] as const
const variants = ['solid', 'soft', 'outline', 'ghost'] as const

for (const theme of themes) {
  for (const mode of appearances) {
    test(`danger alert actions meet contrast in ${theme} ${mode}`, async ({
      page,
    }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto(
          `${playground.url}/examples.html?id=inline-alert/billing-notices&theme=${theme}&mode=${mode}`,
        )
        // Measure the settled variants, even when the token host still
        // animates a color change under prefers-reduced-motion.
        await page.addStyleTag({
          content:
            '.ghost-inline-alert, .ghost-inline-alert * { transition: none !important; animation: none !important; }',
        })
        const action = page.getByRole('button', { name: 'Retry charge' })
        const alert = page
          .locator('.ghost-inline-alert')
          .filter({ has: action })
        await expect(action).toBeVisible()
        await page.keyboard.press('Tab')
        await action.focus()
        await expect(action).toBeFocused()
        await expect(action).toHaveCSS('outline-style', 'solid')

        for (const variant of variants) {
          // Exercise the recipe hooks emitted by the public variants while
          // keeping the published action and its surrounding surface intact.
          await alert.evaluate((root, treatment) => {
            if (treatment === 'soft') root.removeAttribute('data-variant')
            else root.setAttribute('data-variant', treatment)
          }, variant)

          for (const buttonVariant of ['outline', 'ghost'] as const) {
            await action.evaluate((button, treatment) => {
              button.setAttribute('data-variant', treatment)
            }, buttonVariant)
            const ratios = await alert.evaluate((root) => {
              const context = document.createElement('canvas').getContext('2d')
              if (!context)
                throw new Error('Canvas is required to resolve CSS colors')
              const color = (value: string) => {
                context.clearRect(0, 0, 1, 1)
                context.fillStyle = value
                context.fillRect(0, 0, 1, 1)
                return context.getImageData(0, 0, 1, 1).data
              }
              const luminance = (rgba: Uint8ClampedArray) => {
                const [r, g, b] = Array.from(rgba.slice(0, 3), (channel) => {
                  const value = channel / 255
                  return value <= 0.04045
                    ? value / 12.92
                    : ((value + 0.055) / 1.055) ** 2.4
                })
                return 0.2126 * r + 0.7152 * g + 0.0722 * b
              }
              let surface: Element | null = root
              while (
                surface &&
                color(getComputedStyle(surface).backgroundColor)[3] === 0
              ) {
                surface = surface.parentElement
              }
              if (!surface) throw new Error('Expected an opaque alert surface')
              const style = getComputedStyle(surface)
              // Shipped alert gradients use color functions for their stops.
              // Check every stop as well as the fallback fill.
              const backgrounds = [
                style.backgroundColor,
                ...(style.backgroundImage.match(
                  /(?:rgba?|oklch|oklab|color)\([^()]+\)/g,
                ) ?? []),
              ].map((value) => luminance(color(value)))
              const ratio = (value: string) => {
                const foreground = luminance(color(value))
                return Math.min(
                  ...backgrounds.map(
                    (background) =>
                      (Math.max(foreground, background) + 0.05) /
                      (Math.min(foreground, background) + 0.05),
                  ),
                )
              }
              const title = root.querySelector('[data-part="title"]')
              const message = root.querySelector('[data-part="message"]')
              const button = root.querySelector('button')
              if (!title || !message || !button) {
                throw new Error('Expected a visible title, message and action')
              }
              const buttonStyle = getComputedStyle(button)
              return {
                title: ratio(getComputedStyle(title).color),
                message: ratio(getComputedStyle(message).color),
                action: ratio(buttonStyle.color),
                border: ratio(buttonStyle.borderTopColor),
                focus: ratio(buttonStyle.outlineColor),
                borderAlpha: color(buttonStyle.borderTopColor)[3],
              }
            })
            const description = `${theme} ${mode} ${variant} alert, ${buttonVariant} button`
            test.info().annotations.push({
              type: description,
              description: JSON.stringify(ratios),
            })
            expect
              .soft(ratios.title, `${description} title`)
              .toBeGreaterThanOrEqual(4.5)
            expect
              .soft(ratios.message, `${description} message`)
              .toBeGreaterThanOrEqual(4.5)
            expect
              .soft(ratios.action, `${description} label`)
              .toBeGreaterThanOrEqual(4.5)
            expect
              .soft(ratios.focus, `${description} focus ring`)
              .toBeGreaterThanOrEqual(3)
            if (buttonVariant === 'outline') {
              expect
                .soft(ratios.borderAlpha, `${description} border opacity`)
                .toBe(255)
              expect
                .soft(ratios.border, `${description} border`)
                .toBeGreaterThanOrEqual(3)
            } else {
              expect
                .soft(ratios.borderAlpha, `${description} border opacity`)
                .toBe(0)
            }
          }
        }
      } finally {
        await playground.close()
      }
    })
  }
}

test('GhostInlineAlert table-error example passes axe', async ({ page }) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(
      `${playground.url}/examples.html?id=inline-alert/table-error`,
    )
    await expect(page.getByTestId('table-load-error')).toBeVisible()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})

test('GhostInlineAlert live example mounts alert and keeps retry focusable', async ({
  page,
}) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(`${playground.url}/examples.html?id=inline-alert/live`)
    await page.getByRole('button', { name: 'Simulate save failure' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByRole('button', { name: 'Retry save' }).focus()
    await expect(page.getByRole('button', { name: 'Retry save' })).toBeFocused()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})
