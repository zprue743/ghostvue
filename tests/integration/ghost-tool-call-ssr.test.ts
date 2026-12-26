/** @vitest-environment jsdom */

import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import type { GhostToolCallStatus } from '../../packages/vue/src/ghost-tool-call'
import GhostToolCall from '../../packages/vue/src/GhostToolCall.vue'
import { GhostToolCall as GhostThemedToolCall } from '../../packages/themes/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

const HTML = '<img src=x onerror="alert(1)">\r\nrm \u202E\u200B\u{E0041} \u2028'

function fixture(props: Record<string, unknown>) {
  const all = { callId: 'a', name: 'run_command', ...props }
  return defineComponent({
    setup: () => () =>
      h('div', [h(GhostToolCall, all), h(GhostThemedToolCall, all)]),
  })
}

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html')
}

describe('GhostToolCall SSR hydration', () => {
  it.each<GhostToolCallStatus>([
    'pending',
    'awaiting-approval',
    'running',
    'complete',
    'failed',
    'rejected',
    'cancelled',
  ])('hydrates %s, open only when it awaits approval', async (status) => {
    const awaiting = status === 'awaiting-approval'
    await expectSsrHydration(
      fixture({ status, input: { path: 'a' }, output: 1n }),
      {
        assertServerHtml: (html) => {
          const page = parse(html)
          const calls = [...page.querySelectorAll('.ghost-tool-call')]
          expect(calls).toHaveLength(2)
          for (const call of calls) {
            expect(call.getAttribute('data-status')).toBe(status)
            const trigger = call.querySelector("[data-part='trigger']")
            expect(trigger?.getAttribute('aria-expanded')).toBe(
              String(awaiting),
            )
            expect(call.querySelectorAll('code')).toHaveLength(awaiting ? 2 : 0)
            expect(call.querySelectorAll('[role=group] button')).toHaveLength(
              awaiting ? 2 : 0,
            )
          }
        },
      },
    )
  })

  it('hydrates a call with nothing to show', async () => {
    await expectSsrHydration(fixture({ status: 'pending' }), {
      assertServerHtml: (html) => {
        expect(parse(html).querySelector('button')).toBeNull()
      },
    })
  })

  it('sends payloads as escaped text, the same on both sides', async () => {
    await expectSsrHydration(
      fixture({ input: HTML, output: HTML, defaultOpen: true }),
      {
        assertServerHtml: (html) => {
          const page = parse(html)
          expect(page.querySelector('img')).toBeNull()
          expect(page.querySelector('code')?.textContent).toBe(
            '<img src=x onerror="alert(1)">\nrm \\u202e\\u200b\\u{e0041} \\u2028',
          )
        },
      },
    )
  })
})
