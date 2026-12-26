import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import GhostCodeBlock from '../../packages/vue/src/GhostCodeBlock.vue'
import GhostCodeLines from '../../packages/vue/src/GhostCodeLines.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

const twelve = Array.from(
  { length: 12 },
  (_, index) => `line ${String(index + 1)}`,
).join('\n')

function fixture(
  props: Record<string, unknown>,
  slot?: () => ReturnType<typeof h>[],
) {
  return defineComponent({
    setup: () => () =>
      h(
        GhostCodeBlock,
        { code: twelve, ...props },
        slot ? { default: slot } : undefined,
      ),
  })
}

describe('GhostCodeBlock SSR and hydration', () => {
  it('renders the header, an empty hidden status region and escaped code, with no viewport tab stop', async () => {
    await expectSsrHydration(
      fixture({ code: '<b>x</b>', title: 'app.ts', language: 'ts' }),
      {
        assertServerHtml(html) {
          expect(html).toContain('data-part="header"')
          expect(html).toMatch(
            /<span data-part="status" data-state="idle" role="status" aria-live="polite" aria-atomic="true" style="[^"]*position:absolute;[^"]*"><span><\/span><\/span>/,
          )
          expect(html).toContain('aria-label="Copy app.ts"')
          expect(html).toContain('&lt;b&gt;x&lt;/b&gt;')
          expect(html).toMatch(/<pre data-part="viewport" dir="ltr"/)
          expect(html).not.toContain('tabindex')
          expect(html).not.toContain('role="region"')
        },
        assertHydrated(container) {
          expect(
            container.querySelector('[data-part="code"]')?.textContent,
          ).toBe('<b>x</b>')
        },
      },
    )
  })

  it('hydrates an empty slot as the plain code', async () => {
    await expectSsrHydration(
      fixture({ code: 'plain' }, () => []),
      {
        assertHydrated(container) {
          expect(
            container.querySelector('[data-part="code"]')?.textContent,
          ).toBe('plain')
        },
      },
    )
  })

  it('hydrates a filled slot', async () => {
    await expectSsrHydration(
      fixture({ code: 'const a = 1', language: 'js' }, () => [
        h('span', { class: 'hljs-keyword' }, 'const'),
        h('span', ' a = 1'),
      ]),
      {
        assertServerHtml(html) {
          expect(html).toContain(
            '<code data-part="code" class="language-js" translate="no">',
          )
        },
      },
    )
  })

  it('renders numbered lines on the server, blank and highlighted ones included', async () => {
    const code = 'first\n\n  <b>\n'
    await expectSsrHydration(
      fixture({ code, wrap: true }, () => [
        h(GhostCodeLines, { startLine: 9, highlightedLines: [10] }),
      ]),
      {
        assertServerHtml(html) {
          expect(html.match(/data-part="line"/g)).toHaveLength(3)
          expect(html).toContain('&lt;b&gt;')
          expect(html).toContain('data-wrap')
        },
        assertHydrated(container) {
          expect(
            container.querySelector('[data-part="code"]')?.textContent,
          ).toBe('9 first\nHighlighted 10 \n11   <b>')
        },
      },
    )
  })

  it('renders the collapsed fold styles and toggle on the server', async () => {
    await expectSsrHydration(fixture({ foldLines: 4, title: 'log.txt' }), {
      assertServerHtml(html) {
        expect(html).toContain('data-fold="collapsed"')
        expect(html).toContain('--ghost-code-block-fold-lines:4')
        expect(html).toContain('overflow-y:clip')
        expect(html).toContain('Show all 12 lines')
      },
      assertHydrated(container) {
        expect(
          container.querySelector('[data-part="fold-toggle"]')?.textContent,
        ).toContain('Show all 12 lines')
      },
    })
  })
})
