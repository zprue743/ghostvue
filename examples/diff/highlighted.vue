<script setup lang="ts">
import { GhostDiff, type GhostDiffLine } from '@ghostvue/themes'

/*
 * Highlighted lines. A highlighter needs the whole file, so the app tokenizes
 * the old and the new file once each and picks a line by its number. The small
 * tokenizer stands in for one such as Shiki's `codeToTokens`; with an async
 * highlighter, render `line.text` until the tokens for both texts are there.
 */
interface Token {
  kind: 'keyword' | 'string' | 'plain'
  text: string
}

const before = `export function total(items) {
  let sum = 0
  for (const item of items) {
    sum += item.price
  }
  return sum
}
`
const after = `export function total(items, currency = 'USD') {
  let sum = 0
  for (const item of items) {
    sum += item.price * item.quantity
  }
  return format(sum, currency)
}
`

const PATTERN =
  /(?<keyword>\b(?:const|export|for|function|let|of|return)\b)|(?<string>'[^']*')/g

function tokenize(code: string): Token[][] {
  return code.split('\n').map((line) => {
    const tokens: Token[] = []
    let start = 0
    for (const match of line.matchAll(PATTERN)) {
      tokens.push({ kind: 'plain', text: line.slice(start, match.index) })
      const kind = match.groups?.['keyword'] ? 'keyword' : 'string'
      tokens.push({ kind, text: match[0] })
      start = match.index + match[0].length
    }
    tokens.push({ kind: 'plain', text: line.slice(start) })
    return tokens
  })
}

const beforeTokens = tokenize(before)
const afterTokens = tokenize(after)

function tokensOf(line: GhostDiffLine): Token[] {
  const tokens =
    line.afterLine === null
      ? beforeTokens[(line.beforeLine ?? 0) - 1]
      : afterTokens[line.afterLine - 1]
  return tokens ?? [{ kind: 'plain', text: line.text }]
}
</script>

<template>
  <GhostDiff :before="before" :after="after" title="total.js">
    <template #line="{ line }"
      ><span
        v-for="(token, index) in tokensOf(line)"
        :key="index"
        :class="`token-${token.kind}`"
        >{{ token.text }}</span
      ></template
    >
  </GhostDiff>
</template>

<style scoped>
.token-keyword {
  color: var(--ghost-text-primary);
}

.token-string {
  color: var(--ghost-text-info);
}
</style>
