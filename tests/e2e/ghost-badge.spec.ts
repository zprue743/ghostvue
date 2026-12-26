import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Evidence for the badge dot (docs/components/badge-spec.md#badge-dot). The
 * corner placement is covered in layout-recipe.spec.ts.
 */

const themes = ['default', 'calm', 'vibrant', 'mono'] as const
const modes = ['light', 'dark'] as const
const tones = ['neutral', 'accent', 'danger', 'success', 'warning'] as const

async function openExample(
  page: Page,
  playgroundUrl: string,
  id: string,
  host: Record<string, string> = {},
): Promise<void> {
  const query = new URLSearchParams({ id, ...host })
  await page.goto(
    new URL(`/examples.html?${query.toString()}`, playgroundUrl).href,
  )
  await expect(page.locator('.ghost-badge').first()).toBeVisible()
}

/** Contrast of an element's fill against the surface token. */
async function fillContrast(dot: Locator): Promise<number> {
  return dot.evaluate((element) => {
    const context = document.createElement('canvas').getContext('2d')
    if (!context) throw new Error('Canvas is required to resolve CSS colors')
    const luminance = (value: string) => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = value
      context.fillRect(0, 0, 1, 1)
      const [red = 0, green = 0, blue = 0, alpha] = context.getImageData(
        0,
        0,
        1,
        1,
      ).data
      if (alpha !== 255) throw new Error(`Expected an opaque color: ${value}`)
      const linear = (channel: number) => {
        const part = channel / 255
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
      }
      return (
        0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue)
      )
    }
    const probe = document.createElement('div')
    probe.style.backgroundColor = 'var(--ghost-surface-bg)'
    element.parentElement?.append(probe)
    const surface = luminance(getComputedStyle(probe).backgroundColor)
    probe.remove()
    const fill = luminance(getComputedStyle(element).backgroundColor)
    return (Math.max(fill, surface) + 0.05) / (Math.min(fill, surface) + 0.05)
  })
}

for (const theme of themes) {
  for (const mode of modes) {
    test(`every dot stands out from the surface in ${theme} ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      await openExample(page, playgroundUrl, 'badge/corner', { theme, mode })
      const dot = page.locator('.ghost-badge[data-dot]')
      for (const tone of tones) {
        const fills = new Set<string>()
        for (const variant of ['solid', 'soft', 'outline', 'ghost']) {
          await dot.evaluate(
            (element, [nextTone, nextVariant]) => {
              element.setAttribute('data-tone', nextTone)
              element.setAttribute('data-variant', nextVariant)
            },
            [tone, variant] as const,
          )
          expect
            .soft(await fillContrast(dot), `${tone} ${variant}`)
            .toBeGreaterThanOrEqual(3)
          fills.add(
            await dot.evaluate((element) => {
              const style = getComputedStyle(element)
              return `${style.backgroundColor} ${style.backgroundImage} ${style.borderWidth}`
            }),
          )
        }
        // `variant` has no effect on a dot.
        expect.soft(fills.size, tone).toBe(1)
      }
    })
  }
}

test('a dot is 8px, or 10px at md, and hides its text only visually', async ({
  page,
  playgroundUrl,
}) => {
  await openExample(page, playgroundUrl, 'badge/corner')
  const dot = page.locator('.ghost-badge[data-dot]')
  await expect(dot).toHaveCSS('width', '8px')
  await expect(dot).toHaveCSS('height', '8px')
  await dot.evaluate((element) => {
    element.setAttribute('data-size', 'md')
  })
  await expect(dot).toHaveCSS('width', '10px')
  await expect(dot).toHaveCSS('height', '10px')

  const build = page.locator('.corner-demo__build')
  expect(await build.ariaSnapshot()).toBe('- text: "Passing: Build 1204"')
  // An empty dot is decoration.
  await dot.evaluate((element) => {
    element.replaceChildren()
  })
  expect(await build.ariaSnapshot()).toBe('- text: Build 1204')
})

test('a count beside a named button is read once', async ({
  page,
  playgroundUrl,
}) => {
  await openExample(page, playgroundUrl, 'badge/corner')
  const corner = page.locator('[data-layout="corner"]')
  expect(await corner.ariaSnapshot()).toBe('- button "Notifications, 3 unread"')
  await page.getByRole('button', { name: 'Notifications, 3 unread' }).click()
  expect(await corner.ariaSnapshot()).toBe('- button "Notifications"')
})

test('forced colors keep the dot visible', async ({ page, playgroundUrl }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await openExample(page, playgroundUrl, 'badge/corner')
  const colors = await page
    .locator('.ghost-badge[data-dot]')
    .evaluate((element) => {
      const probe = document.createElement('div')
      probe.style.backgroundColor = 'CanvasText'
      element.after(probe)
      return [element, probe].map(
        (one) => getComputedStyle(one).backgroundColor,
      )
    })
  expect(colors[0]).toBe(colors[1])
})
