import type { MarkdownRenderer } from 'vitepress'

/** The longest word that always fits the title of a page on a 375px phone. */
const LONGEST_WORD = 16

/**
 * Let a long component name in a page title break between its parts.
 *
 * `GhostSegmentedControl` is wider than a phone at the size of a title, and the
 * browser would break it at any letter. `<wbr>` offers the places between the
 * parts first. It adds no text, so the title of the page, its anchor and the
 * search index stay the same.
 */
export function useTitleBreaks(md: MarkdownRenderer): void {
  md.core.ruler.push('ghost-title-breaks', (state) => {
    state.tokens.forEach((token, index) => {
      const open = state.tokens[index - 1]
      if (open?.type !== 'heading_open' || open.tag !== 'h1') return

      token.children = (token.children ?? []).flatMap((child) => {
        if (
          child.type !== 'text' ||
          !child.content.split(' ').some((word) => word.length > LONGEST_WORD)
        ) {
          return [child]
        }

        return child.content
          .split(/(?<=[a-z])(?=[A-Z])/)
          .flatMap((part, position) => {
            const text = new state.Token('text', '', 0)
            text.content = part
            if (position === 0) return [text]
            const chance = new state.Token('html_inline', '', 0)
            chance.content = '<wbr>'
            return [chance, text]
          })
      })
    })
  })
}
