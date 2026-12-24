import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import GhostDiff from '../../packages/vue/src/GhostDiff.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

function fixture(before: string, after: string) {
  return defineComponent({
    setup: () => () => h(GhostDiff, { before, after, title: 'a.ts' }),
  })
}

describe('GhostDiff SSR and hydration', () => {
  it('renders every row on the server, without a tab stop', async () => {
    await expectSsrHydration(fixture('a\nb\n', 'a\n<b>\n'), {
      assertServerHtml(html) {
        expect(html).toContain('1 added, 1 removed')
        expect(html).toContain('&lt;b&gt;')
        expect(html).toContain('-webkit-user-select:none')
        expect(html).not.toContain('tabindex')
        expect(html).not.toContain('role="region"')
      },
      assertHydrated(container) {
        expect(container.querySelectorAll('[data-part="line"]')).toHaveLength(3)
      },
    })
  })

  it.each([
    ['equal texts', 'a\n', 'a\n'],
    ['a new file', '', 'a\n\n  b'],
    ['CRLF line endings', 'a\r\nb\r\n', 'a\nc\r\n'],
    // An HTML parser turns a lone carriage return into a line feed.
    ['a lone carriage return', 'a\rb', 'a\rc'],
  ])('hydrates %s without a mismatch', async (_name, before, after) => {
    await expectSsrHydration(fixture(before, after), {
      assertServerHtml(html) {
        expect(html).not.toContain('\r')
      },
    })
  })
})
