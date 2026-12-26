import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import {
  collectProblems,
  startNuxtServer,
  waitForHydration,
} from '../support/nuxt-server'
import { createPackedApp, type PackedApp } from '../support/themes-resolver-app'

/**
 * `theme.colorMode` and `links` of `@ghostvue/nuxt`
 * (docs/plans/nuxt-integration.md) in an application with the packed packages.
 * It is built once with each order of the two modules. The build without the
 * color mode module is in nuxt-css-auto.spec.ts.
 */

const orders = {
  'GhostVue first': ['@ghostvue/nuxt', '@nuxtjs/color-mode'],
  'color mode first': ['@nuxtjs/color-mode', '@ghostvue/nuxt'],
}
const names = Object.keys(orders) as (keyof typeof orders)[]

const BASE = '/base/'

const config = (modules: string[], variant: number) => `
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  modules: ${JSON.stringify(modules)},
  ghostvue: {
    components: 'themed',
    css: 'auto',
    theme: { palette: 'calm', colorMode: true },
    links: true,
  },
  app: { baseURL: '${BASE}', head: {
    htmlAttrs: { lang: 'en' },
    link: [{ rel: 'icon', href: 'data:,' }],
  } },
  buildDir: '.nuxt/${String(variant)}',
  nitro: { output: { dir: '.output/${String(variant)}' } },
  debug: { hydration: true },
  devtools: { enabled: false },
  telemetry: false,
})
`

/** The `href` in the server HTML: only `NuxtLink` adds the base. */
const links: [attributes: string, href: string | null][] = [
  ['href="/other"', '/base/other'],
  ['href="/other?a=1#part"', '/base/other?a=1#part'],
  ['href="/other" target="_self"', '/base/other'],
  ['href="/"', '/base/'],
  ['href="//example.com/other"', '//example.com/other'],
  ['href="https://example.com/"', 'https://example.com/'],
  ['href="mailto:team@example.com"', 'mailto:team@example.com'],
  ['href="other"', 'other'],
  ['href="#part"', '#part'],
  ['href="/base/plan.txt" as="a"', '/base/plan.txt'],
  ['href="/base/plan.txt" external', '/base/plan.txt'],
  ['href="/base/plan.txt" target="_blank"', '/base/plan.txt'],
  ['href="/base/plan.txt" download', '/base/plan.txt'],
  ['href="/other" disabled', null],
]

const files = {
  'app/app.vue': `<template>
  <nav>
    <GhostLink href="/other">Other</GhostLink>
    <GhostLink href="/base/plan.txt" as="a">Plan</GhostLink>
  </nav>
  <NuxtPage />
</template>
`,
  'app/pages/index.vue': `<script setup lang="ts">
const colorMode = useColorMode()
const plain = () => undefined
</script>
<template>
  <main>
    <GhostButton @click="colorMode.preference = 'light'">Light</GhostButton>
    <GhostConfigProvider :resolve-link="plain">
      <GhostLink href="/other" data-test="own">Own resolver</GhostLink>
    </GhostConfigProvider>
  </main>
</template>
`,
  'app/pages/other.vue': '<template><h1>Other page</h1></template>\n',
  'app/pages/links.vue': `<template>
  <main>
${links.map(([attributes], index) => `    <GhostLink data-test="${String(index)}" ${attributes}>Link</GhostLink>`).join('\n')}
  </main>
</template>
`,
  'app/pages/night.vue': `<script setup lang="ts">
definePageMeta({ colorMode: 'dark' })
</script>
<template><h1>Always dark</h1></template>
`,
  'public/plan.txt': 'plan',
  'package.json': '{ "name": "app", "private": true, "type": "module" }\n',
}

const htmlTag = async (url: string) =>
  /<html[^>]*>/u.exec(await (await fetch(url)).text())?.[0] ?? ''

/** Stores a choice and records each value `data-ghost-mode` ever has. */
async function recordModes(page: Page, stored?: string) {
  await page.addInitScript((choice) => {
    if (choice) localStorage.setItem('nuxt-color-mode', choice)
    const modes: (string | null)[] = []
    Object.assign(window, { modes })
    new MutationObserver(() => {
      modes.push(document.documentElement.getAttribute('data-ghost-mode'))
    }).observe(document, {
      attributes: true,
      attributeFilter: ['data-ghost-mode'],
      subtree: true,
    })
  }, stored)
}

const modesOf = (page: Page) =>
  page.evaluate(() => [
    ...new Set((window as unknown as { modes: string[] }).modes),
  ])

const background = (page: Page) =>
  page.evaluate(
    () => getComputedStyle(document.documentElement).backgroundColor,
  )

test.describe('color mode and links', () => {
  // One worker builds the application once.
  test.describe.configure({ mode: 'default' })

  let app: PackedApp
  const servers = new Map<string, Awaited<ReturnType<typeof startNuxtServer>>>()
  const urlOf = (name: string) => servers.get(name)?.url ?? ''

  test.beforeAll(async () => {
    test.setTimeout(300_000)
    app = await createPackedApp({ nuxt: true, colorMode: true })
    for (const [file, content] of Object.entries(files))
      await app.write(file, content)
    for (const [variant, name] of names.entries()) {
      await app.write('nuxt.config.ts', config(orders[name], variant))
      execFileSync('node', ['node_modules/nuxt/bin/nuxt.mjs', 'build'], {
        cwd: app.directory,
        stdio: 'pipe',
        env: { ...process.env, NUXT_TELEMETRY_DISABLED: '1' },
      })
      servers.set(
        name,
        await startNuxtServer(
          join(app.directory, `.output/${String(variant)}/server/index.mjs`),
          BASE,
        ),
      )
    }
  })

  test.afterAll(async () => {
    await Promise.all([...servers.values()].map((server) => server.close()))
    await app.remove()
  })

  for (const name of names) {
    for (const [stored, system, expected] of [
      ['light', 'dark', 'light'],
      ['dark', 'light', 'dark'],
      ['system', 'dark', 'dark'],
      [undefined, 'light', 'light'],
    ] as const) {
      test(`${name}: paints ${stored ?? 'no choice'} on a ${system} system first as ${expected}`, async ({
        page,
      }) => {
        const problems = collectProblems(page)
        await page.emulateMedia({ colorScheme: system })
        await recordModes(page, stored)
        // Hold the application back to see the page as it is first painted.
        let release: () => void = () => undefined
        const held = new Promise<void>((done) => {
          release = done
        })
        await page.route(/\/_nuxt\/.*\.js/u, async (route) => {
          await held
          await route.continue()
        })
        await page.goto(urlOf(name), { waitUntil: 'commit' })
        await expect(page.getByRole('button', { name: 'Light' })).toBeVisible()
        expect(await modesOf(page)).toEqual([expected])
        const first = await background(page)

        release()
        await waitForHydration(page)
        // Longer than the module waits before it follows the system.
        await page.waitForTimeout(300)
        expect(await modesOf(page)).toEqual([expected])
        expect(await background(page)).toBe(first)
        await expect(page.locator('html')).toHaveClass(/ghost-theme/u)
        await expect(page.locator('html')).toHaveAttribute(
          'data-ghost-theme',
          'calm',
        )

        await page.getByRole('button', { name: 'Light' }).click()
        await expect(page.locator('html')).toHaveAttribute(
          'data-ghost-mode',
          'light',
        )
        // The record above notices a mode that changes later.
        expect(await modesOf(page)).toEqual([...new Set([expected, 'light'])])
        expect((await background(page)) === first).toBe(expected === 'light')
        expect(problems).toEqual([])
      })
    }

    test(`${name}: leaves the mode out of the HTML unless the page forces it`, async () => {
      const tag = await htmlTag(urlOf(name))
      expect(tag).toContain('data-ghost-theme="calm"')
      expect(tag).not.toContain('data-ghost-mode')
      expect(await htmlTag(`${urlOf(name)}night`)).toContain(
        'data-ghost-mode="dark"',
      )
    })
  }

  const [name] = names as [string]

  test('routes only plain internal links, and adds the base once', async ({
    page,
  }) => {
    const problems = collectProblems(page)
    const hrefs = () =>
      page
        .locator('main a')
        .evaluateAll((found) => found.map((link) => link.getAttribute('href')))
    const expected = links.map(([, href]) => href)
    // The server HTML, then the same after hydration.
    await page.route(/\/_nuxt\/.*\.js/u, (route) => route.abort())
    await page.goto(`${urlOf(name)}links`)
    expect(await hrefs()).toEqual(expected)
    problems.length = 0
    await page.unroute(/\/_nuxt\/.*\.js/u)
    await page.reload()
    await waitForHydration(page)
    expect(await hrefs()).toEqual(expected)
    expect(problems).toEqual([])
  })

  test('loads a page only for links that are not routed', async ({ page }) => {
    let loads = 0
    page.on('request', (request) => {
      if (request.isNavigationRequest()) loads += 1
    })
    const open = async () => {
      await page.goto(urlOf(name))
      await waitForHydration(page)
      loads = 0
    }
    await open()
    await page.getByRole('link', { name: 'Other' }).click()
    await expect(
      page.getByRole('heading', { name: 'Other page' }),
    ).toBeVisible()
    await expect(page).toHaveURL(`${urlOf(name)}other`)
    expect(loads).toBe(0)

    await page.getByRole('link', { name: 'Plan' }).click()
    await expect(page.getByText('plan', { exact: true })).toBeVisible()
    expect(loads).toBe(1)

    // The nearest provider wins, so this one is a plain anchor without the base.
    await open()
    const own = page.locator('[data-test="own"]')
    await expect(own).toHaveAttribute('href', '/other')
    await page.route('**/other', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<h1>Loaded</h1>' }),
    )
    await own.click()
    await expect(page.getByRole('heading', { name: 'Loaded' })).toBeVisible()
    expect(loads).toBe(1)
  })
})
