import { test as base, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

import { startStaticServer } from '../e2e/static-server'

interface PlaygroundWorkerFixtures {
  /**
   * Base URL for the built playground static host. Worker-scoped so all
   * tests in a worker share one HTTP server and keep browser caches warm.
   */
  playgroundUrl: string
}

export const playgroundTest = base.extend<object, PlaygroundWorkerFixtures>({
  playgroundUrl: [
    // Fixture has no upstream dependencies; the empty destructure is intentional.
    // eslint-disable-next-line no-empty-pattern -- Playwright fixture with no deps
    async ({}, use) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await use(playground.url)
      } finally {
        await playground.close()
      }
    },
    { scope: 'worker' },
  ],
})

/** Navigates to the composite playground home used by component section tests. */
export async function gotoPlayground(
  page: Page,
  playgroundUrl: string,
): Promise<void> {
  await page.goto(playgroundUrl)
}

/**
 * Opens one section of the playground home on its own page: `'Dialog'` shows
 * `DialogReference.vue`. Prefer it to {@link gotoPlayground} for a test that
 * stays inside one section. The home renders every component, which makes
 * WebKit so slow on a busy CI runner that tests miss their timeouts.
 */
export async function gotoPlaygroundSection(
  page: Page,
  playgroundUrl: string,
  name: string,
): Promise<void> {
  await page.goto(`${playgroundUrl}/section.html?name=${name}`)
  // The section arrives in its own chunk, after the load event.
  await expect(page.locator('#main > :nth-child(2)')).toBeAttached()
}

/**
 * Axe `include` selectors for one component's section of the playground home:
 * the `<section aria-labelledby="<component>-heading">` plus every
 * `<component>-*-content` and `<component>-*-overlay` test id, because overlay
 * panels portal to `<body>` and sit outside the section.
 *
 * Scan the playground home with this scope, never the whole page. The home
 * renders every component's section (over 10,000 nodes), so one full-page
 * scan takes about 8s on an idle machine and two or three of them overran the
 * 30s test budget on loaded CI runners. Each section is scanned by its own spec.
 */
export function playgroundAxeScope(component: string): readonly string[] {
  return [
    `section[aria-labelledby="${component}-heading"]`,
    `[data-testid^="${component}-"][data-testid$="-content"]`,
    `[data-testid^="${component}-"][data-testid$="-overlay"]`,
  ]
}

export { expect }
