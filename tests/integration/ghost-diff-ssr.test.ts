import { defineComponent, h, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  GhostDiffHunk,
  GhostDiffLine,
} from '../../packages/vue/src/ghost-diff'
import GhostDiff from '../../packages/vue/src/GhostDiff.vue'
import GhostDiffSideBySide from '../../packages/vue/src/GhostDiffSideBySide.vue'
import GhostDiffWords from '../../packages/vue/src/GhostDiffWords.vue'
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

  it.each([
    ['GhostDiff', GhostDiff],
    ['GhostDiffSideBySide', GhostDiffSideBySide],
  ])('hydrates %s with every line of equal texts', async (_name, component) => {
    const view = defineComponent({
      setup: () => () =>
        h(component, {
          before: 'a\n\nb',
          after: 'a\n\nb',
          contextLines: Infinity,
        }),
    })
    await expectSsrHydration(view, {
      assertServerHtml(html) {
        expect(html).toContain('No changed lines')
        expect(html.match(/<tr data-part="line"/g)).toHaveLength(3)
      },
      assertHydrated(container) {
        expect(container.querySelectorAll('[data-part="line"]')).toHaveLength(3)
      },
    })
  })

  it('marks the same words and rows on the server and in the browser', async () => {
    const before =
      'Hello  \u6771\u4EAC \u{1F44B}\u{1F3FF}!\n\nsame\nlast  word\n'
    const after =
      'Hello  \u6771\u90FD \u{1F44B}\u{1F3FB}!\n\nsame\nlast\tword\nnew\n'
    const review = defineComponent({
      setup: () => () =>
        h(
          GhostDiff,
          { before, after },
          {
            line: ({ line }: { line: GhostDiffLine }) =>
              h(GhostDiffWords, { line }),
            belowLine: ({ hunk }: { hunk: GhostDiffHunk | undefined }) =>
              hunk ? h('button', 'Accept') : [],
          },
        ),
    })
    await expectSsrHydration(review, {
      assertServerHtml(html) {
        expect(html).toContain('<mark data-part="word">\u4EAC</mark>')
        expect(html.match(/data-part="below-row"/g)).toHaveLength(2)
        // Without a measured width the content is as wide as the table.
        expect(html).not.toContain('--_ghost-diff-visible-width:')
      },
      assertHydrated(container) {
        const texts = [...container.querySelectorAll('[data-part="text"]')]
        expect(texts.map((text) => text.textContent)).toEqual([
          'Hello  \u6771\u4EAC \u{1F44B}\u{1F3FF}!',
          'Hello  \u6771\u90FD \u{1F44B}\u{1F3FB}!',
          '',
          'same',
          'last  word',
          'last\tword',
          'new',
        ])
      },
    })
  })
})

describe('GhostDiffSideBySide SSR and hydration', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    [390, 'one-column', 1],
    [1200, 'side-by-side', 2],
  ])(
    'hydrates the two sides from the server at %i px, then shows its layout',
    async (width, layout, copies) => {
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(
        width,
      )
      const view = defineComponent({
        setup: () => () =>
          h(
            GhostDiffSideBySide,
            { before: 'same\na\nb\n', after: 'same\nc\n\n', title: 'a.ts' },
            {
              line: ({ line }: { line: GhostDiffLine }) =>
                h(GhostDiffWords, { line }),
              belowLine: ({ hunk }: { hunk: GhostDiffHunk | undefined }) =>
                hunk ? h('button', 'Accept') : [],
            },
          ),
      })
      await expectSsrHydration(view, {
        assertServerHtml(html) {
          expect(html).toContain('data-layout="side-by-side"')
          expect(html).toContain('-webkit-user-select:var(')
          expect(html).toContain('--_ghost-diff-select-before:text')
          expect(html.match(/data-part="below-row"/g)).toHaveLength(1)
        },
        async assertHydrated(container) {
          await nextTick()
          const root = container.querySelector('[data-part="root"]')
          expect(root?.getAttribute('data-layout')).toBe(layout)
          const texts = [...container.querySelectorAll('[data-part="text"]')]
          expect(
            texts.filter((text) => text.textContent === 'same'),
          ).toHaveLength(copies)
        },
      })
    },
  )
})
