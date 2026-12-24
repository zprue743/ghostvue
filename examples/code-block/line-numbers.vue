<script setup lang="ts">
import { GhostVisuallyHidden } from '@ghostvue/vue'
import { GhostCodeBlock } from '@ghostvue/themes'

/*
 * Quote lines 40 to 53 of a file, numbered from 40, with lines 47 to 49
 * highlighted. `lines` has the shape Shiki's `codeToTokens` returns in
 * `tokens`: one array of tokens per line, an empty array for a blank line.
 * Rendering each line as its own element is what makes numbers and
 * highlights possible; `codeToHtml` with `structure: 'inline'` separates
 * lines with `<br>` and has no per-line element to style.
 *
 * Numbers are drawn from `data-line` in `::before`, so they are never in the
 * text, and Copy writes `code` anyway. Token colors are the app's own classes
 * on semantic tokens, standing in for Shiki's `htmlStyle`.
 */
type TokenKind = 'keyword' | 'string' | 'function' | 'comment' | 'plain'

interface Token {
  kind: TokenKind
  content: string
}

const k = (content: string): Token => ({ kind: 'keyword', content })
const s = (content: string): Token => ({ kind: 'string', content })
const f = (content: string): Token => ({ kind: 'function', content })
const c = (content: string): Token => ({ kind: 'comment', content })
const p = (content: string): Token => ({ kind: 'plain', content })

const startLine = 40
const highlightedLines = new Set([47, 48, 49])

const lines: Token[][] = [
  [k('export async function'), p(' '), f('fetchWithRetry'), p('(')],
  [p('  url: string,')],
  [p('  { attempts = 4, baseDelayMs = 250, maxDelayMs = 4_000 } = {},')],
  [p('): Promise<Response> {')],
  [p('  '), k('for'), p(' ('), k('let'), p(' attempt = 1; ; attempt++) {')],
  [
    p('    '),
    k('const'),
    p(' response = '),
    k('await'),
    p(' '),
    f('fetch'),
    p('(url)'),
  ],
  [
    p('    '),
    k('if'),
    p(' (response.ok || attempt === attempts) '),
    k('return'),
    p(' response'),
  ],
  [
    p('    '),
    c(
      '// Double the wait after each failure, but never past maxDelayMs, so a long outage does not stall the queue.',
    ),
  ],
  [
    p('    '),
    k('const'),
    p(' delay = Math.'),
    f('min'),
    p('(baseDelayMs * 2 ** (attempt - 1), maxDelayMs)'),
  ],
  [
    p('    '),
    k('await new'),
    p(' Promise(('),
    f('resolve'),
    p(') => '),
    f('setTimeout'),
    p('(resolve, delay))'),
  ],
  [p('  }')],
  [p('}')],
  [],
  [k('export const'), p(' DEFAULT_ENDPOINT = '), s("'/api/reports'")],
]

const lastLine = startLine + lines.length - 1

const code = `${lines
  .map((line) => line.map((token) => token.content).join(''))
  .join('\n')}\n`

// Names the range for the visible caption; assumes one contiguous range.
function lineRange(numbers: ReadonlySet<number>): string {
  const sorted = [...numbers].sort((a, b) => a - b)
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  return first === last
    ? `line ${String(first)}`
    : `lines ${String(first)} to ${String(last)}`
}
</script>

<template>
  <figure class="line-quote">
    <GhostCodeBlock
      :code="code"
      :title="`retry.ts, lines ${String(startLine)} to ${String(lastLine)}`"
      language="ts"
      :fold-lines="11"
      ><span class="line-quote__lines"
        ><template v-for="(line, index) in lines" :key="index"
          ><span
            class="line-quote__line"
            :class="{
              'line-quote__line--highlighted': highlightedLines.has(
                startLine + index,
              ),
            }"
            :data-line="startLine + index"
            ><GhostVisuallyHidden
              v-if="highlightedLines.has(startLine + index)"
              class="line-quote__marker"
              >Highlighted: </GhostVisuallyHidden
            ><span
              v-for="(token, position) in line"
              :key="position"
              :class="`line-quote__token--${token.kind}`"
              >{{ token.content }}</span
            ></span
          >{{ index < lines.length - 1 ? '\n' : '' }}</template
        ></span
      ></GhostCodeBlock
    >
    <figcaption class="line-quote__caption">
      Highlighted: {{ lineRange(highlightedLines) }}, where the retry waits for
      a delay capped at maxDelayMs.
    </figcaption>
  </figure>
</template>

<style scoped>
/*
 * `minmax(0, 1fr)` keeps the block as wide as the preview, so the long
 * comment scrolls inside the code viewport instead of widening the page.
 */
.line-quote {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-xs);
  margin: 0;
}

/*
 * One grid column as wide as the longest line, and at least as wide as the
 * viewport, so a highlight spans the full scroll width. Grid containers do
 * not render whitespace-only text, so the `\n` between lines stays in the
 * text for a manual selection without adding blank rows. `vertical-align`
 * drops the baseline gap under the grid, so the fold clips whole lines.
 */
.line-quote__lines {
  display: inline-grid;
  min-inline-size: 100%;
  vertical-align: top;
}

.line-quote__line {
  /* Anchors the visually hidden marker to its own line. */
  position: relative;
  border-inline-start: var(--ghost-focus-ring-width) solid transparent;
}

/*
 * Numbers come from `data-line`, so any start line works without a CSS
 * counter, and `user-select: none` keeps them out of a manual selection.
 */
.line-quote__line::before {
  display: inline-block;
  min-inline-size: 3ch;
  margin-inline-end: 2ch;
  color: var(--ghost-text-muted);
  content: attr(data-line);
  text-align: end;
  user-select: none;
}

/*
 * Highlighted lines differ in three ways besides color: a bar at the line
 * start, a bold number, and a "Highlighted:" prefix for screen readers. The
 * bar is a border, so it stays visible in forced colors, where backgrounds
 * are dropped.
 */
.line-quote__line--highlighted {
  background-color: var(--ghost-surface-muted-bg);
  border-inline-start-color: var(--ghost-border-primary);
}

.line-quote__line--highlighted::before {
  color: var(--ghost-text-default);
  font-weight: var(--ghost-type-weight-bold);
}

.line-quote__marker {
  user-select: none;
}

.line-quote__caption {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

.line-quote__token--keyword {
  color: var(--ghost-text-primary);
}

.line-quote__token--string {
  color: var(--ghost-text-success);
}

.line-quote__token--function {
  color: var(--ghost-text-info);
}

.line-quote__token--comment {
  color: var(--ghost-text-muted);
  font-style: italic;
}

@media (forced-colors: active) {
  .line-quote__line--highlighted {
    border-inline-start-color: Highlight;
  }
}
</style>
