import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'

import PrintPreview from '../../../examples/gantt/print-preview.vue'
import {
  EXAMPLES_HOST_DENSITIES,
  EXAMPLES_HOST_MODES,
  EXAMPLES_HOST_THEMES,
} from './examples-host'

/*
 * Browser fixture for the Gantt print amendment (tests/e2e/gantt-print.spec.ts,
 * docs/components/gantt-spec.md#gantt-print-tests): the worked example rendered
 * through the `gantt/print-preview` example, which imports
 * `@ghostvue/themes/recipes/gantt.css` and carries no consumer CSS for the
 * chart except a `@media screen` cap of the treegrid at 12 rows.
 *
 * Unlike the examples host, an attribute is written only when its query
 * parameter names it, so by default no `data-ghost-mode` is set and print
 * uses the theme print default (the light palette).
 */
const params = new URLSearchParams(window.location.search)
const hosts = [
  ['data-ghost-theme', 'theme', EXAMPLES_HOST_THEMES],
  ['data-ghost-density', 'density', EXAMPLES_HOST_DENSITIES],
  ['data-ghost-mode', 'mode', EXAMPLES_HOST_MODES],
] as const
for (const [attribute, param, allowed] of hosts) {
  const value = params.get(param)
  if (value && (allowed as readonly string[]).includes(value)) {
    document.body.setAttribute(attribute, value)
  }
}
if (params.get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

createApp(PrintPreview).mount('#app')
