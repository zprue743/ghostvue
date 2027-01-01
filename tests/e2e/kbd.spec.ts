import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

test.describe('GhostKbd', () => {
  test('combination example exposes native kbd text', async ({ page }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(`${playground.url}/examples.html?id=kbd/combination`)

      const preview = page.getByTestId('ghost-example-preview')
      await expect(preview).toBeVisible()

      const kbd = preview.locator('kbd.ghost-kbd')
      await expect(kbd).toBeVisible()
      await expect(kbd).toHaveAttribute('data-part', 'root')
      await expect(kbd).toContainText('Ctrl')
      await expect(kbd).toContainText('K')
      await expect(kbd.locator('[data-part="key"]')).toHaveCount(1)
      await expect(kbd.locator('[data-part="separator"]')).toHaveCount(1)

      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('explicit platform example shows Apple and PC labels together', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(`${playground.url}/examples.html?id=kbd/platform`)

      const preview = page.getByTestId('ghost-example-preview')
      await expect(preview.getByText('⌘', { exact: false })).toBeVisible()
      await expect(preview.getByText('Ctrl', { exact: false })).toBeVisible()
    } finally {
      await playground.close()
    }
  })

  test('a symbol with a title has no dotted line under it', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      // Only Apple platforms show symbols for `mod`.
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' })
        Object.defineProperty(navigator, 'userAgentData', {
          get: () => undefined,
        })
      })
      await page.goto(
        `${playground.url}/examples.html?id=command-palette/themed&theme=default`,
      )
      const symbol = page
        .getByTestId('ghost-example-preview')
        .locator('.ghost-kbd abbr')
        .first()
      await expect(symbol).toHaveText('⌘')
      await expect(symbol).toHaveCSS('text-decoration-line', 'none')
    } finally {
      await playground.close()
    }
  })

  test('themed keycaps have recipe chrome', async ({ page }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(`${playground.url}/examples.html?id=kbd/themed`)

      const key = page
        .getByTestId('ghost-example-preview')
        .locator('kbd[data-part="key"]')
        .first()
      await expect(key).toBeVisible()

      const styles = await key.evaluate((element) => {
        const computed = getComputedStyle(element)
        // Resolve the token through a probe so the comparison uses the same
        // rgb() serialization as the computed border color.
        const probe = document.createElement('span')
        probe.style.color = 'var(--ghost-border-strong)'
        element.append(probe)
        const borderStrong = getComputedStyle(probe).color
        probe.remove()
        return {
          backgroundColor: computed.backgroundColor,
          borderStrong,
          borderTopColor: computed.borderTopColor,
          borderTopWidth: computed.borderTopWidth,
          paddingInlineStart: computed.paddingInlineStart,
        }
      })

      expect(styles.backgroundColor).not.toMatch(/rgba?\(\s*0,\s*0,\s*0,\s*0/)
      expect(Number.parseFloat(styles.borderTopWidth)).toBeGreaterThan(0)
      expect(Number.parseFloat(styles.paddingInlineStart)).toBeGreaterThan(0)
      // The fill matches the page canvas, so the border alone draws the cap.
      expect(styles.borderTopColor).not.toMatch(/rgba?\(\s*0,\s*0,\s*0,\s*0/)
      expect(styles.borderTopColor).not.toBe(styles.backgroundColor)
      expect(styles.borderTopColor).toBe(styles.borderStrong)

      // A combination root drops its own chrome so each nested key is one cap.
      const root = page
        .getByTestId('ghost-example-preview')
        .locator('kbd.ghost-kbd:has(> [data-part="key"])')
        .first()
      await expect(root).toBeVisible()
      const rootBorderWidth = await root.evaluate(
        (element) => getComputedStyle(element).borderTopWidth,
      )
      expect(Number.parseFloat(rootBorderWidth)).toBe(0)
    } finally {
      await playground.close()
    }
  })

  test('a cap with one narrow character is at least as wide as it is tall', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(`${playground.url}/examples.html?id=kbd/themed`)
      const preview = page.getByTestId('ghost-example-preview')
      await expect(preview.locator('kbd').first()).toBeVisible()

      const caps = await preview.evaluate((element) => {
        const combination = element.querySelector('kbd:has(> kbd)')
        const single = element.querySelector('kbd:not(:has(kbd), kbd kbd)')
        const key = combination?.querySelector('[data-part="key"]')
        if (!combination || !single || !key) throw new Error('No key caps')
        const measure = (cap: Element) => {
          const { width, height } = cap.getBoundingClientRect()
          const { paddingInlineStart } = getComputedStyle(cap)
          return {
            width,
            height,
            padding: Number.parseFloat(paddingInlineStart),
          }
        }
        const result = []
        for (const fontSize of ['', '200%']) {
          document.documentElement.style.fontSize = fontSize
          for (const density of ['compact', 'comfortable', 'spacious']) {
            document.body.dataset['ghostDensity'] = density
            for (const size of ['sm', 'md', 'lg']) {
              for (const root of [combination, single]) {
                root.setAttribute('data-size', size)
              }
              for (const [cap, name] of [
                [key, 'in a combination'],
                [single, 'alone'],
              ] as const) {
                cap.textContent = '/'
                const narrow = measure(cap)
                cap.textContent = 'K'
                const letter = measure(cap)
                cap.textContent = 'Enter'
                const long = measure(cap)
                const range = document.createRange()
                range.selectNodeContents(cap)
                result.push({
                  name: `${size} ${name}, ${density} ${fontSize}`,
                  narrow,
                  letter,
                  long,
                  text: range.getBoundingClientRect().width,
                })
              }
            }
          }
        }
        return {
          result,
          root: getComputedStyle(combination).minInlineSize,
        }
      })

      expect(caps.result).toHaveLength(36)
      for (const { name, narrow, letter, long, text } of caps.result) {
        expect(narrow.height, name).toBeGreaterThan(0)
        expect(narrow.width, name).toBeGreaterThanOrEqual(narrow.height - 0.1)
        expect(long.height, name).toBeCloseTo(narrow.height, 1)
        // Compact density has no extra-small gap, so a small cap needs a floor.
        expect(long.padding, name).toBeGreaterThanOrEqual(3)
        if (name.startsWith('sm ') && name.includes('compact')) {
          expect(letter.width, name).toBeCloseTo(letter.height, 1)
        }
        // A long name is wider than the minimum, so its padding decides.
        expect(long.width, name).toBeGreaterThanOrEqual(text + 2 * long.padding)
      }
      expect(caps.root).toBe('0px')
    } finally {
      await playground.close()
    }
  })
})
