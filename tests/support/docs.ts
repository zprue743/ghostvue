import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

import { startStaticServer } from '../e2e/static-server'

import { playgroundTest } from './playground'

interface DocsWorkerFixtures {
  /**
   * Base URL for the built VitePress docs static host. Worker-scoped so tests
   * share one HTTP server and warm browser caches across navigations.
   */
  docsUrl: string
}

/**
 * Extends `playgroundTest` so specs needing `docsUrl` (and optionally
 * `playgroundUrl`) share worker-scoped static servers lazily on demand.
 */
export const docsTest = playgroundTest.extend<object, DocsWorkerFixtures>({
  docsUrl: [
    // Fixture has no upstream dependencies; the empty destructure is intentional.
    // eslint-disable-next-line no-empty-pattern -- Playwright fixture with no deps
    async ({}, use) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await use(docs.url)
      } finally {
        await docs.close()
      }
    },
    { scope: 'worker' },
  ],
})

/**
 * Resolves once Vue has taken over the server-rendered page. Until then, up to
 * 2.5 s after the load event on a slow machine, the controls are visible but
 * have no handlers, so a key press or click is lost.
 */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    Boolean(
      (document.querySelector('#app') as { __vue_app__?: unknown } | null)
        ?.__vue_app__,
    ),
  )
}

export { expect }
