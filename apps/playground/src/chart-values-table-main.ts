import { createApp, h, shallowRef } from 'vue'
import { createRouter, createWebHashHistory, RouterLink } from 'vue-router'

import { GhostConfigProvider, type GhostLinkResolver } from '@ghostvue/vue'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/bar-chart.css'
import '@ghostvue/themes/recipes/line-chart.css'

import ChartValuesTable from './ChartValuesTable.vue'

/*
 * Browser fixture for the values table of the charts
 * (tests/e2e/chart-values-table.spec.ts). The page names every navigation, so
 * a test sees that a press navigates once.
 */
const params = new URLSearchParams(window.location.search)
const useRouter = params.has('router')

const visits = shallowRef<readonly string[]>([])
const page = { render: () => null }
// Hash history, because the test server only serves files.
const router = createRouter({
  history: createWebHashHistory(),
  routes: [{ path: '/:path(.*)*', component: page }],
})
router.afterEach((to) => {
  if (to.path !== '/') visits.value = [...visits.value, to.path]
})

const resolveLink: GhostLinkResolver = (href) =>
  href.startsWith('#/') ? { as: RouterLink, to: href.slice(1) } : undefined

const chart = () =>
  h(ChartValuesTable, {
    chart: params.get('chart') ?? 'line',
    visits: visits.value,
    onOpen: (path: string) => void router.push(path),
  })

createApp({
  render: () =>
    useRouter ? h(GhostConfigProvider, { resolveLink }, chart) : chart(),
})
  .use(router)
  .mount('#app')
