import { createApp, h, ref } from 'vue'

import { chartToPng, chartToSvg } from '@ghostvue/vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'
import '@ghostvue/themes/recipes/bar-chart.css'
import '@ghostvue/themes/recipes/bullet-chart.css'
import '@ghostvue/themes/recipes/combo-chart.css'
import '@ghostvue/themes/recipes/heatmap.css'
import '@ghostvue/themes/recipes/line-chart.css'
import '@ghostvue/themes/recipes/pie-chart.css'
import '@ghostvue/themes/recipes/scatter-chart.css'
import '@ghostvue/themes/recipes/sparkline.css'

import ChartRecipe from './ChartRecipe.vue'
import { applyExamplesHost, resolveExamplesHost } from './examples-host'

/*
 * Browser fixture for the opt-in chart recipes
 * (tests/e2e/chart-recipe.spec.ts) and the image export
 * (tests/e2e/chart-export.spec.ts), which calls the two functions on `window`.
 * Token host attributes go on <body> beside
 * `.ghost-theme`, so a flagship palette named there wins over the default
 * tokens `.ghost-theme` hosts. The hash multiplies the values, and changes the
 * data of a chart that is already on the page.
 */
Object.assign(window, { chartToPng, chartToSvg })

const params = new URLSearchParams(window.location.search)
applyExamplesHost(document.body, resolveExamplesHost(window.location.search))
if (params.get('dir') === 'rtl') {
  document.documentElement.dir = 'rtl'
}

const readFactor = () => Number(window.location.hash.slice(1) || 1)
const factor = ref(readFactor())
window.addEventListener('hashchange', () => {
  factor.value = readFactor()
})

createApp(() =>
  h(ChartRecipe, {
    chart: params.get('chart') ?? 'line',
    factor: factor.value,
  }),
).mount('#app')
