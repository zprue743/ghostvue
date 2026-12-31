import { readdirSync, readFileSync } from 'node:fs'
import { sep } from 'node:path'
import { gzipSync } from 'node:zlib'

import type { Page, Response } from '@playwright/test'

import { docsTest as test, expect } from '../support/docs'
import { exampleSourceToggle, openExampleSource } from './docs-example-source'

/*
 * What a docs page downloads before a reader does anything, and what happens
 * to its examples when that download is slow or part of it fails.
 *
 * Every page loads the theme chunk, so anything imported from the docs theme
 * is paid for by every page. Bundling the text of all examples there once made
 * Getting Started load 3.66 MB of JavaScript, and later every component was in
 * it (see `apps/docs/.vitepress/direct-package-imports.ts`).
 */
const DIST = 'apps/docs/.vitepress/dist'

/*
 * Startup JavaScript budgets in bytes, decoded (what the browser parses) and
 * gzipped (about what it transfers). Measured 2026-12-26 on the home page, the
 * larger of the two: 599,641 decoded and 202,814 gzipped, plus about 10%. A new
 * component does not count unless the page uses it, so before raising a budget
 * check what the docs theme started to import. A new example counts with the
 * few bytes of its loader; its title and description are on its own page.
 */
const STARTUP_BUDGET = { decoded: 660_000, gzip: 224_000 }

/*
 * Startup stylesheet budgets, counted the same way. Measured 2026-12-31 on the
 * home page and Getting Started, which load the same files: 1,722,956 decoded
 * and 191,324 gzipped, plus about 10%. Every page carries every recipe and every
 * example's styles, so both new recipes and new examples count.
 */
const STYLE_BUDGET = { decoded: 1_895_000, gzip: 210_000 }

function sizes(files: readonly { body: Buffer }[]) {
  return {
    decoded: files.reduce((sum, { body }) => sum + body.length, 0),
    gzip: files.reduce((sum, { body }) => sum + gzipSync(body).length, 0),
  }
}

/** The measures that are over their budget. */
function overBudget(
  files: readonly { body: Buffer }[],
  budget: { decoded: number; gzip: number },
): ('decoded' | 'gzip')[] {
  const size = sizes(files)
  return (['decoded', 'gzip'] as const).filter(
    (measure) => size[measure] > budget[measure],
  )
}

/** Opens every example SFC, and never survives compilation or highlighting. */
const RAW_SFC_MARKER = '<script setup'

/**
 * Loads a page in a fresh context and returns its startup files of one type:
 * everything fetched for this page, without the `<link rel="prefetch">`
 * requests VitePress makes for the pages it links to.
 */
async function startupFiles(
  page: Page,
  url: string,
  type: 'script' | 'stylesheet',
): Promise<{ url: string; body: Buffer }[]> {
  const responses: Response[] = []
  page.on('response', (response) => {
    const request = response.request()
    if (
      request.resourceType() === type &&
      request.headers()['sec-purpose'] !== 'prefetch'
    ) {
      responses.push(response)
    }
  })
  await page.goto(url, { waitUntil: 'networkidle' })
  return Promise.all(
    responses.map(async (response) => ({
      url: response.url(),
      body: await response.body(),
    })),
  )
}

/** The code each example shows on each built page, as a browser reads it. */
async function shownSources(
  page: Page,
  docsUrl: string,
): Promise<{ file: string; id: string; code: string | null }[]> {
  const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.html'))
    .map((file) => file.split(sep).join('/'))
  await page.goto(`${docsUrl}/404.html`)
  return page.evaluate(async (paths) => {
    const parser = new DOMParser()
    const sources: { file: string; id: string; code: string | null }[] = []
    for (const file of paths) {
      const html = await (await fetch(`/${file}`)).text()
      const built = parser.parseFromString(html, 'text/html')
      for (const frame of built.querySelectorAll('[data-example-id]')) {
        const code = frame.querySelector(
          '[data-testid="ghost-example-source"] pre code',
        )
        sources.push({
          file,
          id: frame.getAttribute('data-example-id') ?? '',
          code: code?.textContent ?? null,
        })
      }
    }
    return sources
  }, files)
}

function exampleFile(id: string): string {
  return readFileSync(`examples/${id}.vue`, 'utf8')
}

test.describe('docs startup', () => {
  for (const path of ['/getting-started', '/']) {
    test(`${path} stays inside the startup JavaScript budget`, async ({
      page,
      docsUrl,
    }) => {
      const scripts = await startupFiles(page, `${docsUrl}${path}`, 'script')
      // The entry, the framework, the theme and the page itself at least.
      expect(scripts.length).toBeGreaterThanOrEqual(4)

      const { decoded, gzip } = sizes(scripts)
      test.info().annotations.push({
        type: 'startup-js',
        description: `${path}: ${String(decoded)} B decoded, ${String(gzip)} B gzipped`,
      })
      expect(overBudget(scripts, STARTUP_BUDGET)).toEqual([])
    })

    test(`${path} stays inside the startup stylesheet budget`, async ({
      page,
      docsUrl,
    }) => {
      const styles = await startupFiles(page, `${docsUrl}${path}`, 'stylesheet')
      const { decoded, gzip } = sizes(styles)
      // The site's own sheet is far above this, so an empty list cannot pass.
      expect(decoded).toBeGreaterThan(500_000)
      test.info().annotations.push({
        type: 'startup-css',
        description: `${path}: ${String(decoded)} B decoded, ${String(gzip)} B gzipped`,
      })
      expect(overBudget(styles, STYLE_BUDGET)).toEqual([])
    })
  }

  test('a sample over a budget is reported', () => {
    const sample = [{ body: Buffer.from('a'.repeat(1_000)) }]
    expect(overBudget(sample, { decoded: 999, gzip: 1_000 })).toEqual([
      'decoded',
    ])
    expect(overBudget(sample, { decoded: 1_000, gzip: 1 })).toEqual(['gzip'])
  })

  test('raw example files reach only the page that prints them', async ({
    page,
    docsUrl,
  }) => {
    const rawFiles = async (path: string): Promise<number> => {
      const scripts = await startupFiles(page, `${docsUrl}${path}`, 'script')
      page.removeAllListeners('response')
      return scripts.reduce(
        (count, { body }) =>
          count + body.toString('utf8').split(RAW_SFC_MARKER).length - 1,
        0,
      )
    }
    // The landing page prints four files, which also proves the marker works.
    expect(await rawFiles('/')).toBe(4)
    expect(await rawFiles('/getting-started')).toBe(0)
    expect(await rawFiles('/components/button')).toBe(0)
  })

  test('every example in the built docs shows its whole file, which is what Copy writes', async ({
    page,
    docsUrl,
  }) => {
    const sources = await shownSources(page, docsUrl)
    expect(new Set(sources.map(({ id }) => id)).size).toBeGreaterThan(300)
    expect(
      sources
        .filter(({ id, code }) => `${code ?? ''}\n` !== exampleFile(id))
        .map(({ file, id }) => `${file}: ${id}`),
    ).toEqual([])
  })
})

test.describe('example source after startup', () => {
  test('Copy writes each page’s own files across client navigation and fetches nothing twice', async ({
    browser,
    docsUrl,
  }) => {
    const context = await browser.newContext()
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const page = await context.newPage()
    const requested: string[] = []
    page.on('request', (request) => {
      if (request.resourceType() === 'script') requested.push(request.url())
    })

    /** Opens Code and copies with the keyboard only. */
    const copied = async (id: string): Promise<string> => {
      const toggle = exampleSourceToggle(page, id)
      const example = page.locator(`[data-example-id="${id}"]`)
      const copy = example.getByRole('button', { name: /^Copy .* source$/ })
      await expect(async () => {
        await toggle.focus()
        if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
          await page.keyboard.press('Enter')
        }
        await expect(toggle).toHaveAttribute('aria-expanded', 'true', {
          timeout: 500,
        })
      }).toPass()
      await expect(toggle).toBeFocused()
      await copy.focus()
      await page.keyboard.press('Enter')
      await expect(example.locator('.ghost-example__copy-status')).toHaveText(
        'Copied',
      )
      await expect(copy).toBeFocused()
      return page.evaluate(() => navigator.clipboard.readText())
    }

    try {
      await page.goto(`${docsUrl}/components/input`)
      expect(await copied('input/themed')).toBe(exampleFile('input/themed'))

      // Actions is closed while the page shown is in another group.
      await page
        .locator('.VPSidebar')
        .getByRole('heading', { name: 'Actions', exact: true })
        .click()
      await page
        .locator('.VPSidebar a[href="/components/button"]')
        .first()
        .click()
      await expect(page).toHaveURL(/\/components\/button$/)
      expect(await copied('button/themed')).toBe(exampleFile('button/themed'))

      await page.goBack()
      await expect(page).toHaveURL(/\/components\/input$/)
      expect(await copied('input/themed')).toBe(exampleFile('input/themed'))

      // The first page starts from its smaller hydration build, so coming
      // back may fetch its full one. Nothing is fetched a second time.
      expect(requested).toEqual([...new Set(requested)])
    } finally {
      await context.close()
    }
  })

  test('an example whose demo cannot load still shows and copies its source', async ({
    browser,
    docsUrl,
  }) => {
    const context = await browser.newContext()
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const page = await context.newPage()
    const id = 'button/themed'
    const example = page.locator(`[data-example-id="${id}"]`)

    try {
      await page.goto(`${docsUrl}/components/input`, {
        waitUntil: 'networkidle',
      })
      // Turn off the stale-deploy reload so the failure stays on screen.
      await page.evaluate(() => {
        sessionStorage.setItem(
          'ghost-docs-stale-chunk-reload-at',
          String(Date.now() + 60_000),
        )
      })
      await page.route('**/assets/chunks/*.js', (route) => route.abort())
      // Actions is closed while the page shown is in another group.
      await page
        .locator('.VPSidebar')
        .getByRole('heading', { name: 'Actions', exact: true })
        .click()
      await page
        .locator('.VPSidebar a[href="/components/button"]')
        .first()
        .click()
      await expect(example).toContainText('This example could not load')

      await openExampleSource(page, id)
      await example.getByRole('button', { name: /^Copy .* source$/ }).click()
      await expect(example.locator('.ghost-example__copy-status')).toHaveText(
        'Copied',
      )
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        exampleFile(id),
      )
    } finally {
      await context.close()
    }
  })

  test('examples are readable before the JavaScript arrives and work once it does', async ({
    page,
    docsUrl,
  }) => {
    let release: () => void = () => undefined
    const released = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route('**/assets/**/*.js', async (route) => {
      await released
      await route.continue()
    })
    const id = 'button/themed'
    const example = page.locator(`[data-example-id="${id}"]`)

    await page.goto(`${docsUrl}/components/button`, { waitUntil: 'commit' })
    await expect(example.locator('.ghost-example__stage')).toContainText(
      'Delete',
    )
    await expect(example).not.toContainText('could not load')

    release()
    await openExampleSource(page, id)
    await expect(example.getByTestId('ghost-example-source')).toBeVisible()
  })
})

test.describe('home page layout', () => {
  test('a client-side visit goes straight to the linked section', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/getting-started`, { waitUntil: 'networkidle' })
    await page.evaluate(() => {
      const link = document.createElement('a')
      link.href = '/#theming'
      link.textContent = 'Theming on the home page'
      document.querySelector('.vp-doc')?.prepend(link)
    })
    await page.getByRole('link', { name: 'Theming on the home page' }).click()
    await expect(page).toHaveURL(/\/#theming$/)
    await expect(
      page.getByRole('heading', { name: 'Retheme without rewrites' }),
    ).toBeInViewport()
  })
})
