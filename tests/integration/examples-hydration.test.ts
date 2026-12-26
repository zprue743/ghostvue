import type { Component } from 'vue'
import { beforeAll, afterAll, describe, it, vi } from 'vitest'

import { stubObjectUrls } from '../support/object-urls'
import { expectSsrHydration } from '../support/ssr-hydration'

const examples = Object.entries(
  import.meta.glob<{ default: Component }>('../../examples/*/*.vue'),
).map(
  ([path, load]) =>
    [path.replace('../../examples/', '').replace('.vue', ''), load] as const,
)

/* People copy the examples into server-rendered apps, so each must hydrate. */
describe('examples hydrate without warnings', () => {
  beforeAll(() => {
    // jsdom has no matchMedia; spotlight cards read reduced motion on mount.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    stubObjectUrls()
  })
  afterAll(() => {
    vi.unstubAllGlobals()
  })

  // The first example also loads the whole library, which is slow on CI.
  it.each(examples)(
    '%s',
    async (_id, load) => {
      await expectSsrHydration((await load()).default)
    },
    30_000,
  )
})
