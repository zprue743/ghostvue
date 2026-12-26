import { createApp } from 'vue'

import '@ghostvue/themes/default.css'

import DataTableColumns from './DataTableColumns.vue'

/*
 * Browser fixture for hiding columns of a virtualized GhostDataTablePreset
 * (tests/e2e/ghost-data-table-column-layout.spec.ts).
 *
 * The page has no theme host, so the stylesheet paints nothing here. Every
 * fixture imports it first, because the pages share one build: a page without
 * it makes the bundler load the opt-in recipes before `default.css` on other
 * pages, and then the base recipes win over them.
 */
createApp(DataTableColumns).mount('#app')
