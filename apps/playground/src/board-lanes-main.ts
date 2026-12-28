import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'
import '@ghostvue/themes/recipes/board.css'

import BoardLanes from './BoardLanes.vue'
import { applyExamplesHost, resolveExamplesHost } from './examples-host'

/* Browser fixture for board lanes (tests/e2e/board-lanes.spec.ts). */
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (new URLSearchParams(window.location.search).get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

createApp(BoardLanes).mount('#app')
