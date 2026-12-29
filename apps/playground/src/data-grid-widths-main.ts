import { createApp } from 'vue'

/* The recipe loads after the theme, as its guide says. */
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/data-grid.css'

import DataGridWidths from './DataGridWidths.vue'

/*
 * Browser fixture for column widths and pins of the data grid
 * (tests/e2e/data-grid-widths.spec.ts).
 */
createApp(DataGridWidths).mount('#app')
