import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'

import { applyExamplesHost, resolveExamplesHost } from './examples-host'
import SchedulerRows from './SchedulerRows.vue'

/* Browser fixture for the row timeline (tests/e2e/scheduler-rows.spec.ts). */
const params = new URLSearchParams(window.location.search)
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (params.get('dir') === 'rtl') document.documentElement.dir = 'rtl'

/* After the whole recipe or after its base, and with `styles=none` without any. */
const styles = params.get('styles') ?? 'all'
if (styles === 'all') await import('@ghostvue/themes/recipes/scheduler.css')
if (styles === 'base')
  await import('@ghostvue/themes/recipes/scheduler-base.css')
if (styles !== 'none')
  await import('@ghostvue/themes/recipes/scheduler-rows.css')

createApp(SchedulerRows).mount('#app')
