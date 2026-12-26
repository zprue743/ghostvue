import { mkdir, readdir, readFile, symlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'
import { build, createServer, type ViteDevServer } from 'vite'

import type { GhostXray } from '../../packages/vue/src/xray'
import { startStaticServer } from '../e2e/static-server'
import {
  createPackedApp,
  viteConfig,
  type PackedApp,
} from '../support/themes-resolver-app'

/*
 * Ghost X-Ray as an application installs it (docs/tooling/x-ray.md). The
 * library and the inspector are two bundles, which only the packed packages
 * show; tests/e2e/xray.spec.ts builds both from source.
 */

declare global {
  interface Window {
    __GHOST_XRAY__?: GhostXray
  }
}

let app: PackedApp

test.describe.configure({ mode: 'default' })

test.beforeAll(async () => {
  test.setTimeout(120_000)
  app = await createPackedApp()
  await app.write(
    'Page.vue',
    `<script setup>
import {
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostDialog,
  GhostDialogContent,
  GhostDialogTitle,
  GhostDialogTrigger,
  useGhostToast,
} from '@ghostvue/vue'

const { toast } = useGhostToast()
</script>

<template>
  <GhostCheckboxGroup aria-label="Days">
    <GhostCheckbox id="member" value="mon" form="other" aria-label="Monday" />
    <GhostCheckbox id="other-member" value="tue" aria-label="Tuesday" />
  </GhostCheckboxGroup>
  <button id="event" @click="toast({ title: '' })">Notify</button>
  <GhostDialog>
    <GhostDialogTrigger>Edit</GhostDialogTrigger>
    <GhostDialogContent id="dialog">
      <GhostDialogTitle>Edit</GhostDialogTitle>
      <button>Save</button>
    </GhostDialogContent>
  </GhostDialog>
</template>
`,
  )
  const mountPage = `import { GhostToastProvider } from '@ghostvue/vue'
import { createApp, h } from 'vue'
import Page from './Page.vue'

createApp(() => h(GhostToastProvider, () => h(Page))).mount('#app')
`
  // The start of docs/tooling/x-ray.md, after the page so that it is late.
  await app.write(
    'main.js',
    `${mountPage}
if (import.meta.env.DEV) {
  void import('@ghostvue/vue/xray').then(({ startGhostXray }) => {
    startGhostXray()
  })
}
`,
  )
  await app.write(
    'mistake.js',
    `${mountPage}
void import('@ghostvue/vue/xray').then(({ startGhostXray }) => {
  startGhostXray()
})
`,
  )
  // The start of docs/tooling/devtools.md.
  await app.write(
    'devtools.js',
    `import { connectGhostDevtools } from '@ghostvue/vue/devtools'
import { createApp } from 'vue'
import Page from './Page.vue'

const app = createApp(Page)
connectGhostDevtools(app)
app.mount('#app')
`,
  )
  for (const name of ['main', 'mistake', 'devtools']) {
    await app.write(
      `${name}.html`,
      `<!doctype html><html lang="en"><head><title>App</title><link rel="icon" href="data:,"></head><body><div id="app"></div><script type="module" src="/${name}.js"></script></body></html>`,
    )
  }
})

test.afterAll(() => app.remove())

const codesOf = (page: Page, selector?: string) =>
  page.evaluate((selector) => {
    const xray = window.__GHOST_XRAY__
    const element = selector && document.querySelector(selector)
    const list = element
      ? xray?.describe(element)?.diagnostics
      : xray?.diagnostics()
    return list?.map(({ code }) => code)
  }, selector)

test('knows every warning and the focus trap of the packed library', async ({
  page,
}) => {
  const server: ViteDevServer = await createServer({
    ...viteConfig(app),
    server: { port: 0, host: '127.0.0.1' },
  })
  try {
    await server.listen()
    const [url = ''] = server.resolvedUrls?.local ?? []
    await page.goto(`${url}main.html`)
    await page.waitForFunction(() => '__GHOST_XRAY__' in window)

    // Raised in setup, before the inspector started.
    expect(await codesOf(page)).toEqual(['GHOST015'])
    expect(await codesOf(page, '#member')).toEqual(['GHOST015'])
    expect(await codesOf(page, '#other-member')).toEqual([])

    // An event belongs to no component, so it is listed for the page only.
    await page.locator('#event').click()
    expect(await codesOf(page)).toEqual(['GHOST011', 'GHOST015'])
    expect(await codesOf(page, '#member')).toEqual(['GHOST015'])

    const trapId = () =>
      page.evaluate(() => window.__GHOST_XRAY__?.focusTrap()?.id)
    expect(await trapId()).toBeUndefined()
    await page.getByRole('button', { name: 'Edit' }).click()
    await expect.poll(trapId).toBe('dialog')
    await page.keyboard.press('Escape')
    await expect.poll(trapId).toBeUndefined()
  } finally {
    await server.close()
  }
})

/** What only the inspector and the records for it contain. */
const MARKERS = /ghostvue\.xray|__GHOST_XRAY__|X-Ray|x-ray|data-ghost-xray/

async function buildFor(
  entry: string,
  mode: 'production' | 'development' = 'production',
): Promise<string> {
  // A development server in the same process leaves its own value.
  process.env.NODE_ENV = mode
  const outDir = join(app.directory, `dist-${entry}`)
  await build({
    ...viteConfig(app),
    mode,
    build: {
      outDir,
      rolldownOptions: { input: join(app.directory, `${entry}.html`) },
    },
  })
  const files = await readdir(outDir, { recursive: true })
  const scripts = files.filter((file) => file.endsWith('.js'))
  const sources = scripts.map((file) => readFile(join(outDir, file), 'utf8'))
  return (await Promise.all(sources)).join('\n')
}

test('is not in a production build', async () => {
  const production = await buildFor('main')
  expect(production).toContain('data-part')
  expect(production).not.toMatch(MARKERS)
})

test('says so when a production build starts it', async ({ page }) => {
  // The same search finds an import that is not in a development branch.
  expect(await buildFor('mistake')).toMatch(MARKERS)

  const server = await startStaticServer(join(app.directory, 'dist-mistake'))
  try {
    const message = page.waitForEvent('console')
    await page.goto(`${server.url}/mistake.html`)
    expect((await message).type()).toBe('error')
    expect((await message).text()).toContain('startGhostXray() does nothing')
    await page.keyboard.press('Alt+Shift+G')
    await expect(page.locator('[data-ghost-xray]')).toHaveCount(0)
    expect(await page.evaluate(() => '__GHOST_XRAY__' in window)).toBe(false)
  } finally {
    await server.close()
  }
})

test('connects to Vue DevTools only in development', async () => {
  // The peer is optional, so nothing but the build tells that it is missing.
  await expect(buildFor('devtools')).rejects.toThrow('@vue/devtools-api')

  await mkdir(join(app.directory, 'node_modules/@vue'))
  await symlink(
    resolve('packages/vue/node_modules/@vue/devtools-api'),
    join(app.directory, 'node_modules/@vue/devtools-api'),
  )
  const DEVTOOLS_MARKERS = /inspectComponent|__VUE_DEVTOOLS_KIT/
  const production = await buildFor('devtools')
  expect(production).toContain('data-part')
  expect(production).not.toMatch(DEVTOOLS_MARKERS)
  expect(production).not.toMatch(MARKERS)
  expect(await buildFor('devtools', 'development')).toMatch(DEVTOOLS_MARKERS)
})
