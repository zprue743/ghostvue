import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'

import BoardRecipe from './BoardRecipe.vue'
import { applyExamplesHost, resolveExamplesHost } from './examples-host'

/*
 * Browser fixture for the opt-in board recipe (tests/e2e/board-recipe.spec.ts).
 * Token host attributes go on <body> beside `.ghost-theme`, so a flagship
 * palette named there wins over the default tokens `.ghost-theme` hosts.
 *
 * The recipe loads after the theme unless `?recipe=manual`, which leaves it
 * out so the import-order test can insert the source stylesheet before or
 * after every other sheet itself.
 */
const params = new URLSearchParams(window.location.search)
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (params.get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

async function start(): Promise<void> {
  if (params.get('recipe') !== 'manual') await import('./board-recipe-css')
  createApp(BoardRecipe).mount('#app')
}

void start()
