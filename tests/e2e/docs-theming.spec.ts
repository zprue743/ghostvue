import { expect, test, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'

/*
 * The Theming pages show the themes they describe: /themes/default opens with
 * a live sheet on the default theme, /themes/define-theme compares the four
 * built-in themes and renders the defineTheme sample's real output, and the
 * token catalog keeps each group collapsed under a heading the outline links.
 */

const flagships = ['default', 'calm', 'vibrant', 'mono'] as const

async function primaryBackground(page: Page, selector: string) {
  return page
    .locator(selector)
    .first()
    .evaluate((element) =>
      getComputedStyle(element)
        .getPropertyValue('--ghost-action-primary-bg')
        .trim(),
    )
}

async function expectNoPageOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test.describe('docs theming pages', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('default theme page opens with a live themed sheet', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/themes/default.html`)
      const sheet = page.getByTestId('theme-sheet')
      await expect(sheet).toBeVisible()
      await expect(sheet).toHaveAttribute('data-ghost-theme', 'default')

      // The sheet comes before the first section heading.
      const sheetFirst = await page.evaluate(() => {
        const sheetElement = document.querySelector(
          '[data-testid="theme-sheet"]',
        )
        const heading = document.querySelector('.vp-doc h2')
        if (!sheetElement || !heading) return false
        return Boolean(
          sheetElement.compareDocumentPosition(heading) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        )
      })
      expect(sheetFirst).toBe(true)

      // Real themed components with recipe paint, not unstyled markup.
      const solid = sheet.locator('.ghost-button').first()
      await expect(solid).toBeVisible()
      expect(
        await solid.evaluate(
          (element) => getComputedStyle(element).backgroundImage,
        ),
      ).not.toBe('none')
      await expect(sheet.locator('.ghost-input')).toHaveCount(1)
      await expect(sheet.getByRole('switch')).toHaveCount(1)
      await expect(sheet.getByRole('checkbox')).toHaveCount(1)

      // Formerly code-only sections now carry live previews.
      for (const id of [
        'button/icon-only',
        'button/loading',
        'button/themed',
        'kbd/themed',
      ]) {
        await expect(page.locator(`[data-example-id="${id}"]`)).toHaveCount(1)
      }
    } finally {
      await docs.close()
    }
  })

  test('define-theme page compares the four flagships in light and dark', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/themes/define-theme.html`)

      // The page leads with the comparison; packaging detail comes last.
      const headings = await page
        .locator('.vp-doc h2')
        .evaluateAll((elements) =>
          elements.map((element) => element.id || element.textContent),
        )
      expect(headings[0]).toBe('compare-the-flagships')
      expect(headings.at(-1)).toBe('packaging-notes')

      const comparison = page.getByTestId('flagship-comparison')
      await comparison.scrollIntoViewIfNeeded()
      const pairs = comparison.getByTestId('theme-preview-pair')
      await expect(pairs).toHaveCount(flagships.length)

      const colors = new Map<string, string>()
      for (const theme of flagships) {
        const pair = comparison.locator(`[data-preview-theme="${theme}"]`)
        const panes = pair.getByTestId('theme-preview-pane')
        await expect(panes).toHaveCount(2)
        await expect(panes.nth(0)).toHaveAttribute('data-ghost-mode', 'light')
        await expect(panes.nth(1)).toHaveAttribute('data-ghost-mode', 'dark')
        await expect(panes.nth(0)).toHaveAttribute('data-ghost-theme', theme)
        await expect(panes.nth(0).locator('.ghost-button')).toHaveCount(2)

        const light = await primaryBackground(
          page,
          `[data-preview-theme="${theme}"] [data-ghost-mode="light"]`,
        )
        const dark = await primaryBackground(
          page,
          `[data-preview-theme="${theme}"] [data-ghost-mode="dark"]`,
        )
        expect(light).not.toBe('')
        expect(dark).not.toBe(light)
        colors.set(theme, light)
      }
      // Each flagship paints its own accent, so the panes are not one theme.
      expect(new Set(colors.values()).size).toBe(flagships.length)
    } finally {
      await docs.close()
    }
  })

  test('defineTheme sample renders its generated sheet', async ({ page }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/themes/define-theme.html`)
      const result = page.getByTestId('define-theme-result')
      await result.scrollIntoViewIfNeeded()
      const pair = result.locator('[data-preview-theme="acme"]')
      await expect(pair).toBeVisible()
      await expect(
        page.locator('style#ghost-define-theme-example'),
      ).toHaveCount(1)

      const acme = await primaryBackground(
        page,
        '[data-preview-theme="acme"] [data-ghost-mode="light"]',
      )
      const fallback = await primaryBackground(
        page,
        '[data-preview-theme="default"] [data-ghost-mode="light"]',
      )
      expect(acme).not.toBe('')
      expect(acme).not.toBe(fallback)
    } finally {
      await docs.close()
    }
  })

  test('token catalog collapses each group under an outlined heading', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/themes/tokens.html`)
      const groups = page.locator('.vp-doc details.custom-block')
      expect(await groups.count()).toBeGreaterThan(10)
      for (const open of await groups.evaluateAll((elements) =>
        elements.map((element) => (element as HTMLDetailsElement).open),
      )) {
        expect(open).toBe(false)
      }

      // The outline still reaches a group, and its table opens in place.
      const outlineLink = page.locator(
        '.VPDocAsideOutline a.outline-link[href="#action"]',
      )
      await expect(outlineLink).toBeAttached()
      const action = page.locator('#action + details')
      await action.locator('summary').click()
      await expect(action.locator('table')).toBeVisible()
      await expect(
        action.getByText('--ghost-action-primary-bg', { exact: true }),
      ).toBeVisible()
    } finally {
      await docs.close()
    }
  })

  test('theming previews fit a 390px screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      for (const path of [
        '/themes/default.html',
        '/themes/define-theme.html',
      ]) {
        await page.goto(`${docs.url}${path}`)
        await expect(
          page.getByTestId(
            path.includes('default') ? 'theme-sheet' : 'flagship-comparison',
          ),
        ).toBeVisible()
        await expectNoPageOverflow(page)
      }
    } finally {
      await docs.close()
    }
  })
})

test.describe('docs theming visual baselines', { tag: '@visual' }, () => {
  const screenshotOptions = {
    animations: 'disabled' as const,
    maxDiffPixelRatio: 0.03,
  }

  // A capture taller than the viewport scrolls under the sticky docs nav
  // bars, which would otherwise be painted over the top of the preview.
  async function hideStickyNav(page: Page): Promise<void> {
    await page.addStyleTag({
      content: '.VPNav, .VPLocalNav { visibility: hidden !important; }',
    })
  }

  for (const width of [390, 1280] as const) {
    test(`flagship comparison at ${String(width)}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.goto(`${docs.url}/themes/define-theme.html`)
        await page.evaluate(() => document.fonts.ready)
        const comparison = page.getByTestId('flagship-comparison')
        await comparison.scrollIntoViewIfNeeded()
        await page.mouse.move(0, 0)
        await hideStickyNav(page)
        // Panes pin their own mode, so one docs appearance covers both.
        await expect(comparison).toHaveScreenshot(
          `docs-flagship-comparison-${String(width)}.png`,
          screenshotOptions,
        )
      } finally {
        await docs.close()
      }
    })
  }

  for (const mode of ['light', 'dark'] as const) {
    test(`default theme sheet at 390px (${mode})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.addInitScript((appearance) => {
        localStorage.setItem('vitepress-theme-appearance', appearance)
      }, mode)
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.goto(`${docs.url}/themes/default.html`)
        await expect(page.locator('html')).toHaveAttribute(
          'data-ghost-mode',
          mode,
        )
        await page.evaluate(() => document.fonts.ready)
        const sheet = page.getByTestId('theme-sheet')
        await sheet.scrollIntoViewIfNeeded()
        await page.mouse.move(0, 0)
        await hideStickyNav(page)
        await expect(sheet).toHaveScreenshot(
          `docs-theme-sheet-390-${mode}.png`,
          screenshotOptions,
        )
      } finally {
        await docs.close()
      }
    })
  }
})
