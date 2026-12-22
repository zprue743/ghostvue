import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'

import { applyExamplesHost, resolveExamplesHost } from './examples-host'
import QueryBuilderRecipe from './QueryBuilderRecipe.vue'

/*
 * Browser fixture for the opt-in query builder recipe
 * (tests/e2e/query-builder-recipe.spec.ts). Token host attributes go on
 * <body> beside `.ghost-theme`, so a flagship palette named there wins over
 * the default tokens `.ghost-theme` hosts.
 *
 * The recipe loads after the theme unless `?recipe=manual`, which leaves it
 * out so a test can compare against the headless output.
 */
const params = new URLSearchParams(window.location.search)
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (params.get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

async function start(): Promise<void> {
  if (params.get('recipe') !== 'manual')
    await import('./query-builder-recipe-css')
  createApp(QueryBuilderRecipe, {
    disabled: params.has('disabled'),
    dates: params.has('dates'),
  }).mount('#app')
}

void start()
