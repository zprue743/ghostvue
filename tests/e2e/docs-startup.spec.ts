import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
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
 * Getting Started load 3.66 MB of JavaScript.
 */
const DIST = 'apps/docs/.vitepress/dist'

/*
 * Startup JavaScript budgets in bytes, decoded (what the browser parses) and
 * gzipped (about what it transfers). Measured 2026-12-25 on Getting Started:
 * 1,302,599 decoded and 375,011 gzipped, almost all of it the component
 * packages, so the headroom of about 20% is for new components. Before raising
 * a budget, check that the growth is component code every page needs.
 */
const STARTUP_BUDGET = { decoded: 1_570_000, gzip: 450_000 }

/** Opens every example SFC, and never survives compilation or highlighting. */
const RAW_SFC_MARKER = '<script setup'

/**
 * Loads a page in a fresh context and returns its startup scripts: everything
 * fetched for this page, without the `<link rel="prefetch">` requests
 * VitePress makes for the pages it links to.
 */
async function startupScripts(
  page: Page,
  url: string,
): Promise<{ url: string; body: Buffer }[]> {
  const responses: Response[] = []
  page.on('response', (response) => {
    const request = response.request()
    if (
      request.resourceType() === 'script' &&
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

/** Text of highlighted markup: tags dropped, each entity decoded once. */
function markupText(html: string): string {
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
  }
  return html
    .replace(/<[^>]+>/g, '')
    .replace(
      /&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot));/gi,
      (_entity, hex?: string, decimal?: string, name?: string) =>
        name
          ? (named[name] ?? '')
          : String.fromCodePoint(
              hex ? Number.parseInt(hex, 16) : Number(decimal),
            ),
    )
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
      const scripts = await startupScripts(page, `${docsUrl}${path}`)
      // The entry, the framework, the theme and the page itself at least.
      expect(scripts.length).toBeGreaterThanOrEqual(4)

      const decoded = scripts.reduce((sum, { body }) => sum + body.length, 0)
      const gzip = scripts.reduce(
        (sum, { body }) => sum + gzipSync(body).length,
        0,
      )
      test.info().annotations.push({
        type: 'startup-js',
        description: `${path}: ${String(decoded)} B decoded, ${String(gzip)} B gzipped`,
      })
      expect(decoded).toBeLessThanOrEqual(STARTUP_BUDGET.decoded)
      expect(gzip).toBeLessThanOrEqual(STARTUP_BUDGET.gzip)
    })
  }

  test('raw example files reach only the page that prints them', async ({
    page,
    docsUrl,
  }) => {
    const rawFiles = async (path: string): Promise<number> => {
      const scripts = await startupScripts(page, `${docsUrl}${path}`)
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

  test('every example in the built docs shows its whole file, which is what Copy writes', () => {
    const wrong: string[] = []
    const shown = new Set<string>()
    const pages = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
    for (const file of pages.filter((name) => name.endsWith('.html'))) {
      const html = readFileSync(join(DIST, file), 'utf8')
      for (const frame of html.split('data-example-id="').slice(1)) {
        const id = frame.slice(0, frame.indexOf('"'))
        const region = frame.indexOf('data-testid="ghost-example-source"')
        const code =
          region === -1
            ? undefined
            : /<pre[^>]*><code[^>]*>([\s\S]*?)<\/code>/.exec(
                frame.slice(region),
              )?.[1]
        shown.add(id)
        if (code === undefined || `${markupText(code)}\n` !== exampleFile(id)) {
          wrong.push(`${file}: ${id}`)
        }
      }
    }
    expect(shown.size).toBeGreaterThan(300)
    expect(wrong).toEqual([])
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
