import type { GhostLinkResolver } from '@ghostvue/vue'
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  RouterLink,
} from 'vue-router'

import RouterLinksPage from './RouterLinksPage.vue'

/** Page links are native anchors with `?native`, and every page a document. */
export const native = new URLSearchParams(window.location.search).has('native')

/**
 * Hash history, because the test server only serves files. It would write its
 * own address over the one of a native link.
 */
export const fixtureRouter = createRouter({
  history: native ? createMemoryHistory() : createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/reports' },
    { path: '/:path(.*)*', component: RouterLinksPage },
  ],
})

export const resolveLink: GhostLinkResolver = (href) =>
  href.startsWith('/') ? { as: RouterLink, to: href } : undefined
