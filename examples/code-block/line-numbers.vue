<script setup lang="ts">
import { GhostCodeBlock, GhostCodeLines } from '@ghostvue/themes'

/*
 * Quote lines 40 to 53 of a file, numbered from 40, with lines 47 to 49
 * highlighted. `tokens` has the shape Shiki's `codeToTokens` returns: one
 * array of tokens per line, an empty array for a blank line. The `line` slot
 * replaces only the text of a line, so numbers and highlights stay the
 * component's.
 *
 * Token colors are the app's own classes on semantic tokens, standing in for
 * Shiki's `htmlStyle`.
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
const highlightedLines = [47, 48, 49]

const tokens: Token[][] = [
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

const lastLine = startLine + tokens.length - 1

const code = `${tokens
  .map((line) => line.map((token) => token.content).join(''))
  .join('\n')}\n`
</script>

<template>
  <figure class="line-quote">
    <GhostCodeBlock
      :code="code"
      :title="`retry.ts, lines ${String(startLine)} to ${String(lastLine)}`"
      language="ts"
      :fold-lines="11"
    >
      <GhostCodeLines
        :start-line="startLine"
        :highlighted-lines="highlightedLines"
      >
        <template #line="{ line }"
          ><span
            v-for="(token, position) in tokens[line.index]"
            :key="position"
            :class="`line-quote__token--${token.kind}`"
            >{{ token.content }}</span
          ></template
        >
      </GhostCodeLines>
    </GhostCodeBlock>
    <figcaption class="line-quote__caption">
      Highlighted: lines 47 to 49, where the retry waits for a delay capped at
      maxDelayMs.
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
</style>
