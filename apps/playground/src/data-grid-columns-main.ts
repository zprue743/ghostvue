import { createApp } from 'vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/data-grid.css'

import DataGridColumns from './DataGridColumns.vue'

/*
 * Browser fixture for the data grid column hooks
 * (tests/e2e/data-grid-recipe.spec.ts). It has its own page so it never moves
 * the recipe page's visual baselines.
 */
createApp(DataGridColumns).mount('#app')
