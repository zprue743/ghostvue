/** @vitest-environment jsdom */

import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import type { GhostReasoningStatus } from '../../packages/vue/src/ghost-reasoning'
import GhostReasoning from '../../packages/vue/src/GhostReasoning.vue'
import { GhostReasoning as GhostThemedReasoning } from '../../packages/themes/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

const statuses: GhostReasoningStatus[] = ['streaming', 'complete']

describe('GhostReasoning SSR hydration', () => {
  for (const status of statuses) {
    for (const filled of [true, false]) {
      it(`hydrates ${status} ${filled ? 'with' : 'without'} content`, async () => {
        const slots = {
          default: () => (filled ? h('p', 'Searched the docs') : null),
        }
        const Fixture = defineComponent({
          setup: () => () =>
            h('div', [
              h(GhostReasoning, { status }, slots),
              h(GhostThemedReasoning, { status }, slots),
            ]),
        })
        await expectSsrHydration(Fixture, {
          assertServerHtml: (html) => {
            const page = new DOMParser().parseFromString(html, 'text/html')
            const buttons = [...page.querySelectorAll('button')]
            expect(buttons).toHaveLength(filled ? 2 : 0)
            for (const button of buttons) {
              const id = button.getAttribute('aria-controls') ?? ''
              const content = page.getElementById(id)
              expect(content?.textContent).toBe('Searched the docs')
              expect(content?.hidden).toBe(status === 'complete')
            }
          },
        })
      })
    }
  }
})
