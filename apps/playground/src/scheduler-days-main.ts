import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/scheduler.css'

import { applyExamplesHost, resolveExamplesHost } from './examples-host'
import SchedulerDays from './SchedulerDays.vue'

/* Browser fixture for day columns (tests/e2e/scheduler-days.spec.ts). */
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (new URLSearchParams(window.location.search).get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

createApp(SchedulerDays).mount('#app')
