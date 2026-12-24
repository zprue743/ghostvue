import { defineComponent, h, nextTick, type Component } from 'vue'
import { describe, expect, it } from 'vitest'

import GhostHoverCard from '../../packages/vue/src/GhostHoverCard.vue'
import GhostHoverCardContent from '../../packages/vue/src/GhostHoverCardContent.vue'
import GhostHoverCardTrigger from '../../packages/vue/src/GhostHoverCardTrigger.vue'
import GhostTooltip from '../../packages/vue/src/GhostTooltip.vue'
import GhostTooltipContent from '../../packages/vue/src/GhostTooltipContent.vue'
import GhostTooltipTrigger from '../../packages/vue/src/GhostTooltipTrigger.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

const ids = ['a', 'b', 'c']

function createFixture(
  parts: { root: Component; trigger: Component; content: Component },
  options: { defaultOpen: boolean; contentFirst: boolean },
) {
  return defineComponent({
    name: 'SharedHoverTriggersFixture',
    setup: () => () =>
      h(
        parts.root,
        { defaultOpen: options.defaultOpen },
        {
          default: ({ activeValue }: { activeValue: string | undefined }) => {
            const triggers = ids.map((id) =>
              h(
                parts.trigger,
                { key: id, triggerValue: id, 'data-cell': id },
                () => id,
              ),
            )
            const content = h(
              parts.content,
              { key: 'content', portal: false },
              {
                default: ({ value }: { value: string | undefined }) =>
                  h('span', { 'data-value': '' }, `About ${String(value)}`),
              },
            )
            return [
              h('output', { key: 'active' }, String(activeValue)),
              ...(options.contentFirst
                ? [content, ...triggers]
                : [...triggers, content]),
            ]
          },
        },
      ),
  })
}

const card = {
  root: GhostHoverCard,
  trigger: GhostHoverCardTrigger,
  content: GhostHoverCardContent,
}
const tooltip = {
  root: GhostTooltip,
  trigger: GhostTooltipTrigger,
  content: GhostTooltipContent,
}

function text(container: HTMLElement, selector: string): string | undefined {
  return container.querySelector(selector)?.textContent
}

describe.each([
  ['GhostHoverCard', card],
  ['GhostTooltip', tooltip],
])('%s with shared triggers', (name, parts) => {
  it.each([false, true])(
    'hydrates closed (content first: %s)',
    async (contentFirst) => {
      await expectSsrHydration(
        createFixture(parts, { defaultOpen: false, contentFirst }),
        {
          assertServerHtml(html) {
            expect(html).toContain('<output>undefined</output>')
            expect(html).not.toContain('About')
            expect(html).not.toContain('aria-controls')
            expect(html).not.toContain('aria-describedby')
          },
        },
      )
    },
  )

  it('hydrates defaultOpen on the first trigger', async () => {
    await expectSsrHydration(
      createFixture(parts, { defaultOpen: true, contentFirst: false }),
      {
        assertServerHtml(html) {
          // The root slot renders before any trigger registers.
          expect(html).toContain('<output>undefined</output>')
          expect(html).toContain('About a')
          expect(html.match(/data-state="open"/g)).toHaveLength(2)
        },
        async assertHydrated(container) {
          await nextTick()
          expect(text(container, 'output')).toBe('a')
          expect(text(container, '[data-value]')).toBe('About a')
        },
      },
    )
  })

  it('fills in the value after mount when the content comes first', async () => {
    await expectSsrHydration(
      createFixture(parts, { defaultOpen: true, contentFirst: true }),
      {
        assertServerHtml(html) {
          expect(html).toContain('About undefined')
          expect(html).not.toContain('aria-labelledby')
        },
        async assertHydrated(container) {
          await nextTick()
          expect(text(container, '[data-value]')).toBe('About a')
          if (name === 'GhostHoverCard') {
            const trigger = container.querySelector('[data-cell="a"]')
            const surface = container.querySelector('[role="dialog"]')
            expect(surface?.getAttribute('aria-labelledby')).toBe(trigger?.id)
          }
        },
      },
    )
  })
})
