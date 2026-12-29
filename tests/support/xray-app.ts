import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import vue from '@vitejs/plugin-vue'
import { build, type Alias } from 'vite'

import playground from '../../apps/playground/vite.config'
import { startStaticServer } from '../e2e/static-server'

/*
 * A page to inspect: a dialog with a select in it, a theme inside another one,
 * a token that does not exist, a part in a shadow root, and one warning.
 */
const PAGE = `<script setup lang="ts">
import {
  GhostButton,
  GhostDialog,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'
import { GhostButton as PlainButton, GhostTabs, GhostTabsList, GhostTabsTrigger } from '@ghostvue/vue'
import { ref } from 'vue'

const outsidePresses = ref(0)
</script>

<template>
  <main @pointerdown="outsidePresses++">
    <GhostButton data-testid="save">Save</GhostButton>
    <section data-ghost-theme="vibrant">
      <GhostButton data-testid="nested">Publish</GhostButton>
    </section>
    <PlainButton data-testid="unnamed" />
    <GhostTabs default-value="a">
      <GhostTabsList aria-label="Views">
        <GhostTabsTrigger value="a" data-testid="tab">All</GhostTabsTrigger>
      </GhostTabsList>
    </GhostTabs>
    <p class="note" data-part="note" data-testid="note" data-state="open">Note</p>
    <p class="hooks" data-part="hooks" data-testid="hooks">Hooks</p>
    <GhostDialog>
      <GhostDialogTrigger data-testid="open">Edit</GhostDialogTrigger>
      <GhostDialogOverlay />
      <GhostDialogContent data-testid="dialog">
        <GhostDialogTitle>Edit profile</GhostDialogTitle>
        <GhostSelect default-value="a">
          <GhostSelectTrigger aria-label="Role" data-testid="role">
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent data-testid="roles">
            <GhostSelectOption value="a">Owner</GhostSelectOption>
            <GhostSelectOption value="b">Member</GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
      </GhostDialogContent>
    </GhostDialog>
    <output data-testid="presses">{{ outsidePresses }}</output>
  </main>
</template>

<style>
.note {
  color: var(--ghost-text-primary);
  padding: var(--ghost-not-there);
  .missing & {
    margin: var(--ghost-space-gap-md);
  }
  &[data-state='open'] {
    border: 1px solid var(--ghost-border-default);
  }
  --ghost-also-here: 1px;
  &::before {
    --ghost-only-here: 3px;
    --ghost-also-here: 4px;
    width: var(--ghost-only-here);
    height: var(--ghost-also-here);
    content: '';
  }
}
/* Tokens with and without a value and a fallback. */
.hooks {
  --ghost-hook-set: 2px;
  padding: var(--ghost-hook-set, 1px);
  color: var(--ghost-hook-outer, var(--ghost-hook-inner));
  margin: var(--ghost-hook-mixed, 1px);
  gap: var(--ghost-hook-empty,);
  width: var(--ghost-hook-comment /* a; b */, auto /* var(--ghost-hook-comment) */);
  height: var(--ghost-hook-before, auto);
  max-height: var(--ghost-hook-list, none);
}
.hooks[data-part] { margin-top: var(--ghost-hook-mixed); }
.hooks::before {
  --ghost-hook-before: 2px;
  height: var(--ghost-hook-before);
  width: var(--ghost-hook-set-nowhere);
  content: '';
}
.hooks, .hooks::after { min-height: var(--ghost-hook-list); }
.hooks, .hooks::before {
  &:not(.missing) { bottom: var(--ghost-hook-nested); }
}
.hooks { bottom: var(--ghost-hook-nested, 0); }
.hooks::before { left: var(--ghost-hook-pseudos, 0); }
.hooks::before, .hooks::after { right: var(--ghost-hook-pseudos); }
.hooks::after { left: var(--ghost-hook-other, 0); }
.hooks::before, .missing::after { right: var(--ghost-hook-other); }
.hooks { left: var(--ghost-hook-container, 0); }
@container (min-width: 99999px) { .hooks { left: var(--ghost-hook-container); } }
.hooks { inset: var(--ghost-hook-scope, 0); }
@scope (main) { :scope .hooks, :scope .hooks::before { top: var(--ghost-hook-scope); } }
@media (min-width: 1px) {
  @supports (color: red) {
    @layer page {
      .note { margin: var(--ghost-space-stack-sm); }
    }
  }
}
@media (max-width: 1px) {
  .note { gap: var(--ghost-space-gap-lg); }
}
@container (min-width: 1px) {
  .note { row-gap: var(--ghost-space-gap-sm); }
}
@scope (main) to (section) {
  .note { column-gap: var(--ghost-space-gap-xs); }
}
@scope (section) {
  .note { column-gap: var(--ghost-space-inset-lg); }
}
</style>
`

const MAIN = `import '@ghostvue/themes/default.css'
import '@ghostvue/themes/vibrant.css'
import { createApp } from 'vue'
import Page from './Page.vue'
import { startGhostXray } from '@ghostvue/vue/xray'

document.documentElement.classList.add('ghost-theme')
class XCard extends HTMLElement {
  constructor() {
    super()
    const root = this.attachShadow({ mode: 'open' })
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('p { color: var(--ghost-text-primary); height: 30px; margin: 0 } div { height: 40px; overflow: auto }')
    root.adoptedStyleSheets = [sheet]
    root.innerHTML = '<div><p data-part="body">Card</p><p>More</p><p>More</p></div>'
  }
}
customElements.define('x-card', XCard)
createApp(Page).mount('#app')
Object.assign(window, { startGhostXray })
`

const HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>X-Ray</title>
    <link rel="icon" href="data:," />
  </head>
  <body>
    <div id="app"></div>
    <x-card></x-card>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
`

export interface XrayApp {
  url: string
  close: () => Promise<void>
}

/** Serves the page above. */
export const serveXrayApp = (): Promise<XrayApp> =>
  serveSourceApp({ 'Page.vue': PAGE, 'main.ts': MAIN, 'index.html': HTML })

/**
 * Serves these files as a development build. The library comes from source,
 * because the browser jobs in CI have no built packages.
 */
export async function serveSourceApp(
  files: Record<string, string>,
): Promise<XrayApp> {
  const root = await mkdtemp(join(tmpdir(), 'ghostvue-xray-'))
  const remove = () => rm(root, { recursive: true, force: true })
  try {
    await mkdir(join(root, 'node_modules'))
    await symlink(resolve('node_modules/vue'), join(root, 'node_modules/vue'))
    for (const [file, content] of Object.entries(files)) {
      await writeFile(join(root, file), content)
    }
    const alias = playground.resolve?.alias as Alias[]
    await build({
      root,
      configFile: false,
      logLevel: 'error',
      mode: 'development',
      define: { 'process.env.NODE_ENV': '"development"' },
      plugins: [vue()],
      resolve: {
        alias: [
          {
            find: /^@ghostvue\/vue\/(xray|devtools)$/,
            replacement: resolve('packages/vue/src/$1.ts'),
          },
          {
            find: '@vue/devtools-kit',
            replacement: resolve('node_modules/@vue/devtools-kit'),
          },
          ...alias,
        ],
      },
      build: { minify: false, cssMinify: false },
    })
    const server = await startStaticServer(join(root, 'dist'))
    return {
      url: server.url,
      close: async () => {
        await server.close()
        await remove()
      },
    }
  } catch (error) {
    await remove()
    throw error
  }
}
