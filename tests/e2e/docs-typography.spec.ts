import { expect, test, type Locator, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'

/*
 * Docs-site typography: Schibsted Grotesk for headings and the landing
 * display, IBM Plex Mono for code and part labels, both self-hosted, on a
 * 1.25 scale (13, 16, 20, 25, 31, 39px; landing display up to 61px). Body
 * text and component demos keep the flagship's `--ghost-type-family-sans`.
 */

const DISPLAY = 'Schibsted Grotesk Variable'
const MONO = 'IBM Plex Mono'

/** First family in a computed `font-family`, without quotes. */
async function primaryFamily(locator: Locator): Promise<string> {
  const family = await locator.evaluate(
    (element) => getComputedStyle(element).fontFamily,
  )
  return (family.split(',')[0] ?? '').trim().replace(/^["']|["']$/g, '')
}

function fontSize(locator: Locator): Promise<string> {
  return locator.evaluate((element) => getComputedStyle(element).fontSize)
}

/** The flagship sans stack as `<body>` resolves it on this page. */
function flagshipSans(page: Page): Promise<string> {
  return page.evaluate(() => {
    const probe = document.createElement('span')
    probe.style.fontFamily = 'var(--ghost-type-family-sans)'
    document.body.append(probe)
    const family = getComputedStyle(probe).fontFamily
    probe.remove()
    return family
  })
}

test.describe('docs typography', () => {
  test('doc pages set headings and code in the docs faces on the scale', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto(`${docs.url}/getting-started`)

      // The above-the-fold heading face is preloaded, and VitePress's own
      // Inter (and its preload) is gone now that nothing uses it.
      await expect(
        page.locator(
          'head link[rel="preload"][as="font"][href*="schibsted-grotesk-latin-wght-normal"]',
        ),
      ).toHaveCount(1)
      await expect(
        page.locator('head link[rel="preload"][href*="inter-"]'),
      ).toHaveCount(0)

      const article = page.locator('.vp-doc')
      const h1 = article.locator('h1').first()
      const h2 = article.locator('h2').first()
      const h3 = article.locator('h3').first()
      const code = article.locator('div[class*="language-"] pre code').first()
      await expect(h1).toBeVisible()

      expect(await primaryFamily(h1)).toBe(DISPLAY)
      expect(await primaryFamily(h2)).toBe(DISPLAY)
      expect(await primaryFamily(h3)).toBe(DISPLAY)
      expect(await primaryFamily(code)).toBe(MONO)
      expect(await fontSize(h1)).toBe('39px')
      expect(await fontSize(h2)).toBe('25px')
      expect(await fontSize(h3)).toBe('20px')

      // Body copy stays on the flagship stack, not a docs web font.
      const paragraph = article.locator('p').first()
      expect(
        await paragraph.evaluate(
          (element) => getComputedStyle(element).fontFamily,
        ),
      ).toBe(await flagshipSans(page))

      // The faces actually load, rather than silently falling back.
      await page.evaluate(() => document.fonts.ready)
      expect(
        await page.evaluate(
          ([display, mono]) =>
            [
              document.fonts.check(`700 39px "${display}"`),
              document.fonts.check(`400 13px "${mono}"`),
            ] as const,
          [DISPLAY, MONO] as const,
        ),
      ).toEqual([true, true])

      // The scale steps down on phones: the page title drops one step.
      await page.setViewportSize({ width: 375, height: 800 })
      await expect.poll(() => fontSize(h1)).toBe('31px')
      expect(await fontSize(h2)).toBe('25px')
    } finally {
      await docs.close()
    }
  })

  test('the examples page steps from its title through the scale', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto(`${docs.url}/examples/billing`)
      const title = page.getByRole('heading', {
        level: 1,
        name: 'Billing & Invoices',
      })
      await expect(title).toBeVisible()
      expect(await primaryFamily(title)).toBe(DISPLAY)
      expect(await fontSize(title)).toBe('39px')

      const builtWith = page.getByRole('heading', {
        level: 2,
        name: 'Built with',
      })
      expect(await primaryFamily(builtWith)).toBe(MONO)
      expect(await fontSize(builtWith)).toBe('13px')

      // The app is a demo: on the scale, but in the flagship's own face.
      const appHeading = page.getByRole('heading', {
        level: 2,
        name: 'Invoices',
      })
      expect(await fontSize(appHeading)).toBe('20px')
      expect(
        await appHeading.evaluate(
          (element) => getComputedStyle(element).fontFamily,
        ),
      ).toBe(await flagshipSans(page))
    } finally {
      await docs.close()
    }
  })

  test('the landing display caps at 61px and section headings follow the scale', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(docs.url)
      const title = page.locator('.ghost-landing__title')
      const sectionHeading = page.locator('.ghost-landing__header h2').first()
      await expect(title).toBeVisible()
      expect(await primaryFamily(title)).toBe(DISPLAY)
      expect(await primaryFamily(sectionHeading)).toBe(DISPLAY)
      expect(await fontSize(title)).toBe('61px')
      expect(await fontSize(sectionHeading)).toBe('39px')

      await page.setViewportSize({ width: 375, height: 800 })
      await expect.poll(() => fontSize(title)).toBe('39px')
      expect(await fontSize(sectionHeading)).toBe('31px')
    } finally {
      await docs.close()
    }
  })

  test('every font the docs load comes from the docs origin', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      const origin = new URL(docs.url).origin
      const fontRequests: string[] = []
      const fontHosts =
        /fonts\.(googleapis|gstatic)\.com|use\.typekit\.net|fonts\.bunny\.net/
      page.on('request', (request) => {
        if (
          request.resourceType() === 'font' ||
          fontHosts.test(request.url())
        ) {
          fontRequests.push(request.url())
        }
      })
      for (const path of ['/', '/getting-started', '/examples/']) {
        await page.goto(`${docs.url}${path}`)
        await page.evaluate(() => document.fonts.ready)
      }
      // Guard against a vacuous pass: the docs faces were requested.
      expect(
        fontRequests.some((url) => url.includes('schibsted-grotesk')),
      ).toBe(true)
      expect(fontRequests.some((url) => url.includes('ibm-plex-mono'))).toBe(
        true,
      )
      for (const url of fontRequests) {
        expect(new URL(url).origin, url).toBe(origin)
      }
    } finally {
      await docs.close()
    }
  })
})
