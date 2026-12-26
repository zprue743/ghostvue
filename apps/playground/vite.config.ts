import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

import { sortedSelectorsPlugin } from '../../packages/themes/scripts/lib/sorted-selectors.js'

const playgroundDir = fileURLToPath(new URL('.', import.meta.url))

/**
 * Every `*.html` page at the playground root is a build entry, so adding a page
 * needs no edit here (parallel component PRs used to conflict on a hand-kept
 * list). Keys stay what that list used: `main` for `index.html`, otherwise the
 * camelCased file name (`gantt-recipe.html` -> `ganttRecipe`). Sorting keeps the
 * input order stable across file systems.
 */
function playgroundInputs(): Record<string, string> {
  return Object.fromEntries(
    readdirSync(playgroundDir)
      .filter((file) => file.endsWith('.html'))
      .sort()
      .map((file) => {
        const name = file.slice(0, -'.html'.length)
        const key =
          name === 'index'
            ? 'main'
            : name.replace(/-([a-z0-9])/g, (_, char: string) =>
                char.toUpperCase(),
              )
        return [key, join(playgroundDir, file)]
      }),
  )
}

export default defineConfig({
  plugins: [vue()],
  // The theme sources below, with the selectors that the package publishes.
  css: { postcss: { plugins: [sortedSelectorsPlugin] } },
  build: {
    rolldownOptions: {
      input: playgroundInputs(),
    },
  },
  resolve: {
    // Browser tests build the playground without `pnpm build`, so resolve the
    // Vue package to source instead of a possibly missing dist bundle. Keep
    // tsconfig.app.json `paths` in sync with this alias.
    alias: [
      {
        find: /^@ghostvue\/core\/([\w-]+)$/,
        replacement: fileURLToPath(
          new URL('../../packages/core/src/$1.ts', import.meta.url),
        ),
      },
      // Opt-in recipes (`@ghostvue/themes/recipes/gantt.css`) resolve to
      // their `src/ghost-<slug>.css` source, as copy-css.mjs publishes them.
      {
        find: /^@ghostvue\/themes\/recipes\/([\w-]+)\.css$/,
        replacement: fileURLToPath(
          new URL('../../packages/themes/src/ghost-$1.css', import.meta.url),
        ),
      },
      {
        find: '@ghostvue/themes/default.css',
        replacement: fileURLToPath(
          new URL('../../packages/themes/src/default.css', import.meta.url),
        ),
      },
      {
        find: '@ghostvue/themes/calm.css',
        replacement: fileURLToPath(
          new URL(
            '../../packages/themes/src/generated/calm.css',
            import.meta.url,
          ),
        ),
      },
      {
        find: '@ghostvue/themes/vibrant.css',
        replacement: fileURLToPath(
          new URL(
            '../../packages/themes/src/generated/vibrant.css',
            import.meta.url,
          ),
        ),
      },
      {
        find: '@ghostvue/themes/mono.css',
        replacement: fileURLToPath(
          new URL(
            '../../packages/themes/src/generated/mono.css',
            import.meta.url,
          ),
        ),
      },
      {
        find: '@ghostvue/themes',
        replacement: fileURLToPath(
          new URL('../../packages/themes/src/index.ts', import.meta.url),
        ),
      },
      {
        find: '@ghostvue/vue',
        replacement: fileURLToPath(
          new URL('../../packages/vue/src/index.ts', import.meta.url),
        ),
      },
    ],
  },
})
