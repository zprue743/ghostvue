import { describe, expect, it } from 'vitest'

import ReleaseNotes from '../../examples/prose/release-notes.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * Prose is CSS only (docs/components/code-block-spec.md#ssr-and-hydration):
 * the server renders the consumer's article as written, with nothing for the
 * client to add, so hydration must be silent and the markup identical.
 */
describe('prose SSR and hydration', () => {
  it('server-renders the sample article and hydrates without mismatch', async () => {
    await expectSsrHydration(ReleaseNotes, {
      assertServerHtml(html) {
        expect(html).toMatch(/<article class="ghost-prose[^"]*"/)
        for (const tag of [
          '<h2',
          '<h3',
          '<ul',
          '<ol',
          '<code',
          '<kbd',
          '<table',
          '<caption',
          '<pre',
          '<blockquote',
        ]) {
          expect(html).toContain(tag)
        }
        // The only component root is the embedded alert; prose adds no
        // hooks of its own to the article's elements.
        expect(html.match(/data-part="root"/g)).toHaveLength(1)
      },
      assertHydrated(container) {
        const article = container.querySelector('article.ghost-prose')
        expect(article).not.toBeNull()
        expect(article?.querySelectorAll('tbody tr')).toHaveLength(3)
      },
    })
  })
})
