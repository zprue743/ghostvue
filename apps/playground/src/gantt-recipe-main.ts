import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'
import '@ghostvue/themes/recipes/gantt.css'

import { applyExamplesHost, resolveExamplesHost } from './examples-host'
import GanttRecipe from './GanttRecipe.vue'

/*
 * Browser fixture for the opt-in Gantt recipe (tests/e2e/gantt-recipe.spec.ts).
 * Token host attributes go on <body> beside `.ghost-theme`, so a flagship
 * palette named there wins over the default tokens `.ghost-theme` hosts.
 */
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (new URLSearchParams(window.location.search).get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

createApp(GanttRecipe).mount('#app')
