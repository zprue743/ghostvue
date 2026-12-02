/** @vitest-environment jsdom */

import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import GhostScrollArea from '../../packages/vue/src/GhostScrollArea.vue'
import { GhostScrollArea as GhostThemedScrollArea } from '../../packages/themes/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

const Fixture = defineComponent({
  setup() {
    return () =>
      h(
        GhostScrollArea,
        { label: 'Feed', style: 'max-block-size: 4rem' },
        {
          default: () =>
            h('div', [
              h('p', 'Line one'),
              h('p', 'Line two'),
              h('p', 'Line three'),
            ]),
        },
      )
  },
})

const StickFixture = defineComponent({
  setup() {
    return () =>
      h('div', [
        h(
          GhostScrollArea,
          { label: 'Log', stickToBottom: true, style: 'max-block-size: 4rem' },
          {
            default: () =>
              h('ol', { role: 'list' }, [h('li', 'One'), h('li', 'Two')]),
          },
        ),
        h(
          GhostThemedScrollArea,
          { label: 'Chat', stickToBottom: true, stuck: false },
          { default: () => h('ol', { role: 'list' }, [h('li', 'Hi')]) },
        ),
      ])
  },
})

describe('GhostScrollArea SSR hydration', () => {
  it('hydrates without id or attribute mismatches', async () => {
    await expectSsrHydration(Fixture, {
      assertServerHtml: (html) => {
        expect(html).toContain('ghost-scroll-area')
        expect(html).toContain('data-overflow="none"')
        expect(html).not.toContain('tabindex')
        expect(html).not.toContain('data-stuck')
      },
    })
  })

  it('hydrates stick-to-bottom logs with data-stuck from the initial state', async () => {
    await expectSsrHydration(StickFixture, {
      assertServerHtml: (html) => {
        expect(html).toContain('data-stuck="true"')
        expect(html).toContain('data-stuck="false"')
        expect(html).not.toContain('tabindex')
      },
    })
  })
})
