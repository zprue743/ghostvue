import { createApp } from 'vue'

import DataTableColumns from './DataTableColumns.vue'

/*
 * Browser fixture for hiding columns of a virtualized GhostDataTablePreset
 * (tests/e2e/ghost-data-table-column-layout.spec.ts).
 */
createApp(DataTableColumns).mount('#app')
