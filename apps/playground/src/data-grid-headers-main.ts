import { createApp } from 'vue'

/*
 * The theme gives the comparison table its look. The import also keeps the
 * build's order of shared style sheets, as in data-grid-controls-main.ts.
 */
import '@ghostvue/themes/default.css'

import DataGridHeaders from './DataGridHeaders.vue'

/*
 * Browser fixture for controls in data grid headers
 * (tests/e2e/data-grid-headers.spec.ts).
 */
createApp(DataGridHeaders).mount('#app')
