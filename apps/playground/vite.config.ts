import { fileURLToPath } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  build: {
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        examples: fileURLToPath(new URL('./examples.html', import.meta.url)),
        fieldsetLegend: fileURLToPath(
          new URL('./fieldset-legend.html', import.meta.url),
        ),
        controlWidths: fileURLToPath(
          new URL('./control-widths.html', import.meta.url),
        ),
        controlSizes: fileURLToPath(
          new URL('./control-sizes.html', import.meta.url),
        ),
        switchSizes: fileURLToPath(
          new URL('./switch-sizes.html', import.meta.url),
        ),
        listbox: fileURLToPath(new URL('./listbox.html', import.meta.url)),
        prose: fileURLToPath(new URL('./prose.html', import.meta.url)),
        lineChartBench: fileURLToPath(
          new URL('./line-chart-bench.html', import.meta.url),
        ),
        builtinControls: fileURLToPath(
          new URL('./builtin-controls.html', import.meta.url),
        ),
        ganttRecipe: fileURLToPath(
          new URL('./gantt-recipe.html', import.meta.url),
        ),
        boardRecipe: fileURLToPath(
          new URL('./board-recipe.html', import.meta.url),
        ),
        queryBuilderRecipe: fileURLToPath(
          new URL('./query-builder-recipe.html', import.meta.url),
        ),
      },
    },
  },
  resolve: {
    // Browser tests build the playground without `pnpm build`, so resolve the
    // Vue package to source instead of a possibly missing dist bundle. Keep
    // tsconfig.app.json `paths` in sync with this alias.
    alias: [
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
