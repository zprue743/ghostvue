import { CalendarDate } from '@internationalized/date'
import { defineComponent, h, shallowRef } from 'vue'
import { expect, it } from 'vitest'

import { createDateTimeline } from '../../packages/core/src/timeline'
import { useGhostTimeline } from '../../packages/vue/src/use-ghost-timeline'
import { expectSsrHydration } from '../support/ssr-hydration'

it('starts on the server and in the browser with the same 60 days', async () => {
  const root = defineComponent(() => {
    const scroller = shallowRef<HTMLElement | null>(null)
    const { headers, xOf } = useGhostTimeline({
      timeline: createDateTimeline({
        start: new CalendarDate(2025, 1, 1),
        finish: new CalendarDate(2034, 12, 31),
      }),
      scroller,
    })
    return () =>
      h(
        'div',
        { ref: scroller },
        headers.value.bottom.map(({ start }) =>
          h('i', { style: `left: ${String(xOf(start))}px` }, start.toString()),
        ),
      )
  })
  const { html } = await expectSsrHydration(root, {
    assertHydrated(container) {
      // jsdom has no layout, so nothing is measured and the ticks stay.
      expect(container.querySelectorAll('i')).toHaveLength(60)
    },
  })
  expect(html.match(/<i /g)).toHaveLength(60)
  expect(html).toContain('2025-01-01')
  expect(html).toContain('2025-03-01')
  expect(html).not.toContain('2025-03-02')
})
