import { createApp } from 'vue'

/* The recipe loads after the theme, as its guide says. */
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/data-grid.css'

import DataGridRanges from './DataGridRanges.vue'

/*
 * Browser fixture for cell ranges, copy and paste of the data grid
 * (tests/e2e/data-grid-ranges.spec.ts).
 */
createApp(DataGridRanges).mount('#app')
