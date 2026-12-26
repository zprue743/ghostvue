import { execFileSync } from 'node:child_process'
import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'

import { expect, test } from '@playwright/test'
import { build, createServer } from 'vite'

import {
  createPackedApp,
  viteConfig,
  type PackedApp,
} from '../support/themes-resolver-app'

/*
 * The Vite application of docs/auto-imports.md on a server and in a small
 * page. No test needs a browser; they are here for the packages this job builds.
 */

let app: PackedApp

test.describe.configure({ mode: 'default' })

test.beforeAll(async () => {
  test.setTimeout(120_000)
  app = await createPackedApp()
  await app.write(
    'Page.vue',
    `<template>
  <GhostDatePicker><ghost-date-picker-input aria-label="Due" /></GhostDatePicker>
  <GhostBadge tone="success">Paid</GhostBadge>
</template>`,
  )
  await app.write(
    'server.js',
    `import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Page from './Page.vue'

export const render = () => renderToString(createSSRApp(Page))
`,
  )
})

test.afterAll(() => app.remove())

const expectPage = (html: string) => {
  expect(html).toContain('ghost-date-picker-input')
  expect(html).toContain('data-tone="success"')
}

test('renders in the Vite development server', async () => {
  const server = await createServer({
    ...viteConfig(app),
    appType: 'custom',
    server: { middlewareMode: true, ws: false },
  })
  try {
    const { render } = (await server.ssrLoadModule('/server.js')) as {
      render: () => Promise<string>
    }
    expectPage(await render())
    const page = await server.transformRequest('/Page.vue')
    const loaded = [
      ...(page?.code ?? '').matchAll(/themes\/dist\/([\w/-]+)\.css/gu),
    ].map(([, file]) => file)
    // The plugin decides which tag comes first.
    expect(
      [...new Set(loaded)].filter((file) => file !== 'recipes/badge'),
    ).toEqual([
      'base',
      'recipes/dialog',
      'recipes/calendar',
      'recipes/date-picker',
    ])
  } finally {
    await server.close()
  }
})

test('renders from a production build without ssr.noExternal', async () => {
  await build({
    ...viteConfig(app),
    build: { ssr: join(app.directory, 'server.js'), outDir: 'dist-server' },
  })
  const files = await readdir(join(app.directory, 'dist-server'))
  const entry = files.find((file) => /^server\.m?js$/u.test(file)) ?? ''
  // Plain Node, which cannot load a stylesheet.
  const html = execFileSync(
    'node',
    [
      '--input-type=module',
      '--eval',
      `const { render } = await import('./dist-server/${entry}')
console.log(await render())`,
    ],
    { cwd: app.directory, encoding: 'utf8' },
  )
  expectPage(html)
})

test('loads the styles of one badge for a page with one badge', async () => {
  await app.write(
    'One.vue',
    '<template><GhostBadge>Paid</GhostBadge></template>',
  )
  await app.write(
    'main.js',
    `import { createApp } from 'vue'
import '@ghostvue/themes/calm.css'
import One from './One.vue'

createApp(One).mount('#app')
`,
  )
  await app.write(
    'index.html',
    '<div id="app"></div><script type="module" src="./main.js"></script>',
  )
  await build({
    ...viteConfig(app),
    build: { outDir: 'dist-one', cssMinify: false },
  })
  const assets = join(app.directory, 'dist-one/assets')
  const [sheet = ''] = (await readdir(assets)).filter((file) =>
    file.endsWith('.css'),
  )
  const css = await readFile(join(assets, sheet), 'utf8')
  expect(css).toContain('.ghost-badge')
  expect(css).not.toContain('.ghost-calendar')

  const themes = join(app.directory, 'node_modules/@ghostvue/themes/dist')
  const sizes = await Promise.all(
    ['calm.css', 'base.css', 'recipes/badge.css'].map(
      async (file) => (await stat(join(themes, file))).size,
    ),
  )
  expect(css.length).toBeLessThanOrEqual(
    sizes.reduce((total, size) => total + size, 0),
  )
})
