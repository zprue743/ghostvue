import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'

import { applyExamplesHost, resolveExamplesHost } from './examples-host'
import LayoutRecipe from './LayoutRecipe.vue'

/*
 * Browser fixture for the opt-in layout utilities
 * (tests/e2e/layout-recipe.spec.ts). Token host attributes go on <body>
 * beside `.ghost-theme`, so a flagship palette named there wins over the
 * default tokens `.ghost-theme` hosts.
 *
 * The stylesheet loads after the theme unless `?recipe=manual`, which leaves
 * it out: `default.css` alone must not lay anything out.
 */
const params = new URLSearchParams(window.location.search)
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (params.get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

async function start(): Promise<void> {
  if (params.get('recipe') !== 'manual') await import('./layout-recipe-css')
  createApp(LayoutRecipe).mount('#app')
}

void start()
