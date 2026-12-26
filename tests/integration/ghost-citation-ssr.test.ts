/** @vitest-environment jsdom */

import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it, vi } from 'vitest'

import GhostCitation from '../../packages/vue/src/GhostCitation.vue'
import { GhostCitation as GhostThemedCitation } from '../../packages/themes/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

function fixture(props: { href: string; title?: string }) {
  return defineComponent({
    setup: () => () =>
      h('p', [
        'Tall ',
        h(GhostCitation, { index: 1, ...props }),
        h(GhostThemedCitation, { index: 1, ...props }),
      ]),
  })
}

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html')
}

describe('GhostCitation SSR hydration', () => {
  it('has the named link and no preview in the server markup', async () => {
    await expectSsrHydration(
      fixture({ href: 'https://example.org', title: 'Tower facts' }),
      {
        assertServerHtml: (html) => {
          const links = [...parse(html).querySelectorAll('p > a')]
          expect(links).toHaveLength(2)
          for (const link of links) {
            expect(link.getAttribute('href')).toBe('https://example.org')
            expect(link.getAttribute('aria-label')).toBe(
              'Source 1: Tower facts',
            )
            expect(link.getAttribute('aria-expanded')).toBe('false')
          }
          expect(html).not.toContain('ghost-citation-preview')
        },
      },
    )
  })

  it('hydrates a plain link without a preview', async () => {
    await expectSsrHydration(fixture({ href: '#source-1' }), {
      assertServerHtml: (html) => {
        expect(parse(html).querySelectorAll('p > a')).toHaveLength(2)
        expect(html).not.toContain('aria-haspopup')
      },
    })
  })

  it.each(['javascript:alert(1)', 'java\nscript:alert(1)', '\u0001data:,x'])(
    'never sends %j to the browser',
    async (href) => {
      // The only message is the development warning, on both sides.
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const error = vi.spyOn(console, 'error')
      const Fixture = fixture({ href, title: 'Tower facts' })
      const html = await renderToString(createSSRApp(Fixture))
      expect(parse(html).querySelector('a, [href]')).toBeNull()
      expect(parse(html).querySelectorAll('[data-unlinked]')).toHaveLength(2)

      const container = document.createElement('div')
      container.innerHTML = html
      const app = createSSRApp(Fixture)
      app.mount(container)
      expect(container.textContent).toBe('Tall [1] Tower facts[1] Tower facts')
      app.unmount()
      for (const [message] of warn.mock.calls) {
        expect(message).toContain('GHOST180')
      }
      expect(error).not.toHaveBeenCalled()
      vi.restoreAllMocks()
    },
  )
})
