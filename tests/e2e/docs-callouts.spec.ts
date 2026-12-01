import { expect, test, type Locator } from '@playwright/test'

import { startStaticServer } from './static-server'

const FLAGSHIP_THEMES = ['default', 'calm', 'vibrant', 'mono'] as const
const MODES = ['light', 'dark'] as const

/** WCAG AA for body-size text; callout titles and links are body size. */
const AA = 4.5

interface CalloutColors {
  background: string
  border: string
  statusBg: string
  statusBorder: string
  statusFg: string
  title: [string, number]
  text: [string, number]
  link: [string, number]
  code: [string, number]
}

/**
 * Read the callout's resolved colours. Canvas resolves color-mix() and
 * oklch() to sRGB so token values and computed styles compare like for like.
 * The getting-started warning has no inline code, so a probe `<code>` is
 * appended to its body to measure that state too.
 */
async function readCallout(callout: Locator): Promise<CalloutColors> {
  return callout.evaluate((element) => {
    const toRgba = (css: string): number[] => {
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const context = canvas.getContext('2d')
      if (!context) throw new Error('2D canvas context is required')
      context.fillStyle = css
      context.fillRect(0, 0, 1, 1)
      return Array.from(context.getImageData(0, 0, 1, 1).data)
    }
    const hex = (css: string) =>
      toRgba(css)
        .map((channel) => channel.toString(16).padStart(2, '0'))
        .join('')
    const luminance = ([r = 0, g = 0, b = 0]: number[]) => {
      const [lr = 0, lg = 0, lb = 0] = [r, g, b].map((channel) => {
        const srgb = channel / 255
        return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
    }
    // Contrast against the first opaque background behind the text.
    const measure = (node: Element | null): [string, number] => {
      if (!node) throw new Error('callout part is missing')
      let background = [255, 255, 255, 255]
      for (let at: Element | null = node; at; at = at.parentElement) {
        const rgba = toRgba(getComputedStyle(at).backgroundColor)
        if (rgba[3] === 255) {
          background = rgba
          break
        }
      }
      const color = getComputedStyle(node).color
      const fg = luminance(toRgba(color))
      const bg = luminance(background)
      return [hex(color), (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)]
    }
    const body = element.querySelector('.custom-block-title ~ p')
    const probe = document.createElement('code')
    probe.textContent = 'probe'
    body?.append(probe)
    const root = getComputedStyle(document.documentElement)
    const style = getComputedStyle(element)
    const colors = {
      background: hex(style.backgroundColor),
      border: hex(style.borderTopColor),
      statusBg: hex(root.getPropertyValue('--ghost-status-warning-bg')),
      statusBorder: hex(root.getPropertyValue('--ghost-status-warning-border')),
      statusFg: hex(root.getPropertyValue('--ghost-status-warning-fg')),
      title: measure(element.querySelector('.custom-block-title')),
      text: measure(body),
      link: measure(element.querySelector('a')),
      code: measure(probe),
    }
    probe.remove()
    return colors
  })
}

test.describe('docs callouts', () => {
  for (const mode of MODES) {
    test(`the getting-started warning follows each flagship's status tokens at AA in ${mode} mode`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto(`${docs.url}/getting-started.html`)
        for (const theme of FLAGSHIP_THEMES) {
          await page.evaluate(
            ([nextTheme, nextMode]) => {
              localStorage.setItem('ghost-docs-theme', nextTheme)
              localStorage.setItem('vitepress-theme-appearance', nextMode)
            },
            [theme, mode] as const,
          )
          await page.reload()
          const html = page.locator('html')
          await expect(html).toHaveAttribute('data-ghost-theme', theme)
          await expect(html).toHaveAttribute('data-ghost-mode', mode)

          const callout = page.locator('.vp-doc .custom-block.warning').first()
          await expect(callout).toBeVisible()
          await expect(callout.locator('.custom-block-title')).toHaveText(
            'Warning',
          )
          await expect(callout.locator('.custom-block-title')).toHaveCSS(
            'text-transform',
            'none',
          )

          const colors = await readCallout(callout)
          const label = `${theme} ${mode}`
          expect(colors.background, `${label} fill`).toBe(colors.statusBg)
          expect(colors.border, `${label} border`).toBe(colors.statusBorder)
          expect(colors.title[0], `${label} title colour`).toBe(colors.statusFg)
          expect(colors.link[0], `${label} link colour`).toBe(colors.statusFg)
          for (const part of ['title', 'text', 'link', 'code'] as const) {
            expect(
              colors[part][1],
              `${label} ${part} contrast`,
            ).toBeGreaterThanOrEqual(AA)
          }
        }
      } finally {
        await docs.close()
      }
    })
  }
})
