import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

const themes = ['default', 'calm', 'vibrant', 'mono'] as const
const appearances = ['light', 'dark'] as const
const variants = ['solid', 'soft', 'outline', 'ghost'] as const

// Each case is a registered example alert with one outline or ghost action.
// `shown` is the tone the example ships; the other tones reuse its alert.
const actionCases = [
  {
    tone: 'neutral',
    shown: 'danger',
    exampleId: 'inline-alert/billing-notices',
    action: 'Retry charge',
  },
  {
    tone: 'accent',
    shown: 'danger',
    exampleId: 'inline-alert/billing-notices',
    action: 'Retry charge',
  },
  {
    tone: 'danger',
    shown: 'danger',
    exampleId: 'inline-alert/billing-notices',
    action: 'Retry charge',
  },
  {
    tone: 'success',
    shown: 'success',
    exampleId: 'inline-alert/status-tones',
    action: 'View uptime report',
  },
  {
    tone: 'warning',
    shown: 'warning',
    exampleId: 'inline-alert/status-tones',
    action: 'Review replicas',
  },
] as const

for (const { tone, shown, exampleId, action: actionName } of actionCases) {
  for (const theme of themes) {
    for (const mode of appearances) {
      test(`${tone} alert actions meet contrast in ${theme} ${mode}`, async ({
        page,
      }) => {
        const playground = await startStaticServer('apps/playground/dist')
        try {
          await page.emulateMedia({ reducedMotion: 'reduce' })
          await page.goto(
            `${playground.url}/examples.html?id=${exampleId}&theme=${theme}&mode=${mode}`,
          )
          // Measure the settled variants, even when the token host still
          // animates a color change under prefers-reduced-motion.
          await page.addStyleTag({
            content:
              '.ghost-inline-alert, .ghost-inline-alert * { transition: none !important; animation: none !important; }',
          })
          const action = page.getByRole('button', { name: actionName })
          const alert = page
            .locator('.ghost-inline-alert')
            .filter({ has: action })
          await expect(action).toBeVisible()
          await expect(alert).toHaveAttribute('data-tone', shown)
          await alert.evaluate((root, value) => {
            if (value === 'neutral') root.removeAttribute('data-tone')
            else root.setAttribute('data-tone', value)
          }, tone)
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
                const context = document
                  .createElement('canvas')
                  .getContext('2d')
                if (!context)
                  throw new Error('Canvas is required to resolve CSS colors')
                const color = (value: string) => {
                  context.clearRect(0, 0, 1, 1)
                  context.fillStyle = value
                  context.fillRect(0, 0, 1, 1)
                  return context.getImageData(0, 0, 1, 1).data
                }
                const luminance = (rgba: Uint8ClampedArray) => {
                  const linear = (channel = 0) => {
                    const value = channel / 255
                    return value <= 0.04045
                      ? value / 12.92
                      : ((value + 0.055) / 1.055) ** 2.4
                  }
                  return (
                    0.2126 * linear(rgba[0]) +
                    0.7152 * linear(rgba[1]) +
                    0.0722 * linear(rgba[2])
                  )
                }
                let surface: Element | null = root
                while (
                  surface &&
                  color(getComputedStyle(surface).backgroundColor)[3] === 0
                ) {
                  surface = surface.parentElement
                }
                if (!surface)
                  throw new Error('Expected an opaque alert surface')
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
                  throw new Error(
                    'Expected a visible title, message and action',
                  )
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
              const description = `${theme} ${mode} ${tone} ${variant} alert, ${buttonVariant} button`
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
}

for (const mode of appearances) {
  test(`status tones stay distinct from neutral and danger in mono ${mode}`, async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(
        `${playground.url}/examples.html?id=inline-alert/status-tones&theme=mono&mode=${mode}`,
      )
      const alerts = page.locator('.ghost-inline-alert')
      await expect(alerts).toHaveCount(4)
      await page.addStyleTag({
        content:
          '.ghost-inline-alert, .ghost-inline-alert * { transition: none !important; animation: none !important; }',
      })

      // Mono has a grey accent, so only the status tokens can tell these apart.
      const resolved = await alerts.evaluateAll((roots) =>
        roots.map((root) => {
          const title = root.querySelector('[data-part="title"]')
          if (!title) throw new Error('Expected an alert title')
          return {
            tone: root.getAttribute('data-tone') ?? 'neutral',
            text: getComputedStyle(title).color,
            fill: getComputedStyle(root).backgroundColor,
          }
        }),
      )
      expect(resolved.map(({ tone }) => tone)).toEqual([
        'neutral',
        'success',
        'warning',
        'danger',
      ])
      for (let index = 1; index < resolved.length; index += 1) {
        const previous = resolved[index - 1]
        const current = resolved[index]
        if (!previous || !current) continue
        const pair = `${previous.tone} and ${current.tone}`
        expect.soft(current.text, `${pair} text`).not.toBe(previous.text)
        expect.soft(current.fill, `${pair} fill`).not.toBe(previous.fill)
      }
    } finally {
      await playground.close()
    }
  })
}

test('GhostInlineAlert status-tones example passes axe', async ({ page }) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(
      `${playground.url}/examples.html?id=inline-alert/status-tones`,
    )
    await expect(page.locator('.ghost-inline-alert')).toHaveCount(4)
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})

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
