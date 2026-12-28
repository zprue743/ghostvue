import { createApp } from 'vue'

import '@ghostvue/themes/default.css'

import DataTableReport from './DataTableReport.vue'

// Browser fixture for tests/e2e/ghost-data-table-report.spec.ts.
createApp(DataTableReport).mount('#app')
