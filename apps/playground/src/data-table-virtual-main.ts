import { createApp } from 'vue'

import '@ghostvue/themes/default.css'

import DataTableVirtual from './DataTableVirtual.vue'
import { applyExamplesHost, resolveExamplesHost } from './examples-host'

/*
 * Browser fixture for `virtualization` on the themed data table preset
 * (tests/e2e/ghost-data-table-virtual-preset.spec.ts). The theme host is on
 * <body>; DataTableVirtual.vue reads the rest of the query string.
 */
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))

createApp(DataTableVirtual).mount('#app')
