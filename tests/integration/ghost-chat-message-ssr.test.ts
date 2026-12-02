/** @vitest-environment jsdom */

import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import type { GhostChatMessageStatus } from '../../packages/vue/src/ghost-chat-message'
import GhostChatMessage from '../../packages/vue/src/GhostChatMessage.vue'
import { GhostChatMessage as GhostThemedChatMessage } from '../../packages/themes/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

const statuses: GhostChatMessageStatus[] = ['complete', 'typing', 'streaming']

function fixture(status: GhostChatMessageStatus, withHeader: boolean) {
  return defineComponent({
    setup() {
      return () =>
        h('ol', { role: 'list' }, [
          h('li', [
            h(
              GhostChatMessage,
              { status, typingLabel: 'Ada is typing' },
              {
                ...(withHeader ? { header: () => 'Ada, 10:42' } : {}),
                default: () => 'The standup starts at nine.',
              },
            ),
          ]),
          h('li', [
            h(
              GhostThemedChatMessage,
              { status, side: 'end' },
              {
                ...(withHeader ? { header: () => 'You, 10:43' } : {}),
                default: () => 'Thanks!',
              },
            ),
          ]),
        ])
    },
  })
}

describe('GhostChatMessage SSR hydration', () => {
  for (const status of statuses) {
    for (const withHeader of [true, false]) {
      it(`hydrates ${status} ${withHeader ? 'with' : 'without'} a header`, async () => {
        await expectSsrHydration(fixture(status, withHeader), {
          assertServerHtml: (html) => {
            expect(html).toContain(`data-status="${status}"`)
            expect(html).not.toContain('aria-busy')
            expect(html.includes('aria-labelledby')).toBe(withHeader)
          },
        })
      })
    }
  }
})
