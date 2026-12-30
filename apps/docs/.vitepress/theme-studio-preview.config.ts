import { fileURLToPath } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

import { packageAliases } from './package-aliases'
import { THEME_PREVIEW_PATH } from './theme/theme-studio/preview-theme'

/*
 * Builds the app that Theme Studio shows in a frame, into the docs output.
 *
 * It is an app of its own and not a VitePress page, so that it looks the way it
 * would in a reader's project. A VitePress page would bring the site's resets,
 * its typefaces and the script that restores the site's saved theme. It also
 * keeps the app out of the sidebar, the search index and the `llms.txt` files,
 * and no other page downloads any of it.
 *
 * Runs after `vitepress build`, which empties the output folder first.
 */
export default defineConfig({
  root: fileURLToPath(new URL('theme/theme-studio/preview', import.meta.url)),
  base: THEME_PREVIEW_PATH,
  publicDir: false,
  plugins: [vue()],
  resolve: { alias: packageAliases },
  build: {
    outDir: fileURLToPath(
      new URL(`dist${THEME_PREVIEW_PATH}`, import.meta.url),
    ),
    emptyOutDir: true,
    // The Components view is one page with every component.
    chunkSizeWarningLimit: 1_000,
  },
  server: {
    // The screens, examples and packages are outside this app's folder.
    fs: { allow: [fileURLToPath(new URL('../../..', import.meta.url))] },
  },
})
