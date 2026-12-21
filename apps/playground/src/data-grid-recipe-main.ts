import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'
import '@ghostvue/themes/recipes/data-grid.css'

import DataGridRecipe from './DataGridRecipe.vue'
import { applyExamplesHost, resolveExamplesHost } from './examples-host'

/*
 * Browser fixture for the opt-in data grid recipe
 * (tests/e2e/data-grid-recipe.spec.ts). Token host attributes go on <body>
 * beside `.ghost-theme`, so a flagship palette named there wins over the
 * default tokens `.ghost-theme` hosts. The recipe is imported after
 * `default.css`, which carries the table recipe it builds on.
 */
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (new URLSearchParams(window.location.search).get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

createApp(DataGridRecipe).mount('#app')
