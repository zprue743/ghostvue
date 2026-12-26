import { createApp, type Component } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'

import { applyExamplesHost, resolveExamplesHost } from './examples-host'
import LayoutCornerRecipe from './LayoutCornerRecipe.vue'
import LayoutFitRecipe from './LayoutFitRecipe.vue'
import LayoutRecipe from './LayoutRecipe.vue'

/*
 * Browser fixture for the opt-in layout utilities
 * (tests/e2e/layout-recipe.spec.ts). Token host attributes go on <body>
 * beside `.ghost-theme`, so a flagship palette named there wins over the
 * default tokens `.ghost-theme` hosts.
 *
 * The stylesheet loads after the theme unless `?recipe=manual`, which leaves
 * it out: `default.css` alone must not lay anything out. `?view=fit` renders
 * the `data-layout-fit` cases and `?view=corner` the `data-layout="corner"`
 * cases instead of the main page.
 */
const params = new URLSearchParams(window.location.search)
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (params.get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

const views = new Map<string, Component>([
  ['fit', LayoutFitRecipe],
  ['corner', LayoutCornerRecipe],
])

async function start(): Promise<void> {
  if (params.get('recipe') !== 'manual') await import('./layout-recipe-css')
  createApp(views.get(params.get('view') ?? '') ?? LayoutRecipe).mount('#app')
}

void start()
