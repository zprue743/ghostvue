/** @vitest-environment node */

import { expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { defineChartFeatures } from './chart-features'

it('leaves no feature in use after a render on a server', async () => {
  const { create, use } = defineChartFeatures<'GhostGantt', null, string>(
    'GhostGantt',
  )
  // At module level, a feature is the same object for every request.
  const feature = create('usePlan', {}, () => 'plan')
  const render = () =>
    renderToString(
      createSSRApp({
        setup() {
          const hooks = use([feature], null)
          return () => hooks.join(' ')
        },
      }),
    )
  expect(await render()).toBe('plan')
  expect(await render()).toBe('plan')
})
