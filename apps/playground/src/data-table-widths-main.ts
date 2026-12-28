import { createApp } from 'vue'

import '@ghostvue/themes/default.css'

import DataTableWidths from './DataTableWidths.vue'

// Browser fixture for tests/e2e/ghost-data-table-widths.spec.ts.
createApp(DataTableWidths).mount('#app')
