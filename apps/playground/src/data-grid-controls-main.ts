import { createApp } from 'vue'

/*
 * The fixture needs no theme. The import keeps the build's order of shared
 * style sheets: without it, the recipe pages load `default.css` after their
 * recipe, and its table rules win.
 */
import '@ghostvue/themes/default.css'

import DataGridControls from './DataGridControls.vue'

/*
 * Browser fixture for controls inside data grid cells
 * (tests/e2e/data-grid-controls.spec.ts). It has its own page so it never
 * moves the reference page's visual baselines.
 */
createApp(DataGridControls).mount('#app')
