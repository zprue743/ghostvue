<script setup lang="ts">
import { GhostCodeBlock } from '@ghostvue/themes'

/*
 * A highlighted, copyable, foldable sample. The tokens stand in for what a
 * highlighter such as Shiki's `codeToTokens` returns: GhostVue bundles no
 * highlighter, so the app renders tokens (or highlighter HTML) in the default
 * slot and passes the raw text as `code`. Copy writes `code`, never the
 * rendered markup, and the line count for the fold comes from it too.
 *
 * Token colors are the app's own classes on semantic tokens, so they follow
 * light and dark mode like the rest of the theme.
 */
type TokenKind = 'keyword' | 'string' | 'function' | 'comment' | 'plain'

interface Token {
  kind: TokenKind
  text: string
}

const k = (text: string): Token => ({ kind: 'keyword', text })
const s = (text: string): Token => ({ kind: 'string', text })
const f = (text: string): Token => ({ kind: 'function', text })
const c = (text: string): Token => ({ kind: 'comment', text })
const p = (text: string): Token => ({ kind: 'plain', text })

const lines: Token[][] = [
  [k('import'), p(' { computed, ref } '), k('from'), p(' '), s("'vue'")],
  [],
  [c('// Totals stay in cents so rounding happens once, at display time.')],
  [
    k('export function'),
    p(' '),
    f('useCart'),
    p('(currency = '),
    s("'USD'"),
    p(', locale = '),
    s("'en-US'"),
    p(', taxRate = 0.0825, freeShippingThreshold = 5_000) {'),
  ],
  [p('  '), k('const'), p(' items = '), f('ref'), p('<CartItem[]>([])')],
  [p('  '), k('const'), p(' subtotal = '), f('computed'), p('(() =>')],
  [
    p('    items.value.'),
    f('reduce'),
    p('((sum, item) => sum + item.cents * item.quantity, 0),'),
  ],
  [p('  )')],
  [
    p('  '),
    k('const'),
    p(' format = '),
    k('new'),
    p(' Intl.'),
    f('NumberFormat'),
    p('(locale, { style: '),
    s("'currency'"),
    p(', currency })'),
  ],
  [
    p('  '),
    k('const'),
    p(' total = '),
    f('computed'),
    p('(() => format.'),
    f('format'),
    p('((subtotal.value * (1 + taxRate)) / 100))'),
  ],
  [],
  [p('  '), k('return'), p(' { items, subtotal, total }')],
  [p('}')],
]

const code = `${lines
  .map((line) => line.map((token) => token.text).join(''))
  .join('\n')}\n`
</script>

<template>
  <div class="cart-sample">
    <GhostCodeBlock
      :code="code"
      title="useCart.ts"
      language="ts"
      :fold-lines="8"
      ><template v-for="(line, index) in lines" :key="index"
        ><span class="cart-sample__line"
          ><span
            v-for="(token, position) in line"
            :key="position"
            :class="`cart-sample__token--${token.kind}`"
            >{{ token.text }}</span
          ></span
        >{{ index < lines.length - 1 ? '\n' : '' }}</template
      ></GhostCodeBlock
    >
  </div>
</template>

<style scoped>
/*
 * `minmax(0, 1fr)` keeps the block as wide as the preview, so the long line
 * scrolls inside the code viewport instead of widening the page.
 */
.cart-sample {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.cart-sample__token--keyword {
  color: var(--ghost-text-primary);
}

.cart-sample__token--string {
  color: var(--ghost-text-success);
}

.cart-sample__token--function {
  color: var(--ghost-text-info);
}

.cart-sample__token--comment {
  color: var(--ghost-text-muted);
  font-style: italic;
}
</style>
