<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostDiff,
  GhostDiffWords,
  type GhostDiffExposed,
  type GhostDiffHunk,
  type GhostDiffLine,
  type GhostDiffProps,
  type GhostDiffWordsProps,
} from '../src'

import { markUsed } from './mark-used'

const diff = useTemplateRef<GhostDiffExposed>('diff')

function textOf(line: GhostDiffLine): string {
  const change: 'added' | 'removed' | 'unchanged' = line.change
  const numbers: (number | null)[] = [line.beforeLine, line.afterLine]
  const counterpart: string | null = line.counterpart
  markUsed([change, numbers, counterpart])
  return line.text
}

function count(): number {
  return (diff.value?.added ?? 0) + (diff.value?.removed ?? 0)
}

function linesOf(hunk: GhostDiffHunk | undefined): number {
  // @ts-expect-error hunk is undefined on every line but the last of a change
  markUsed([hunk.index])
  return hunk ? hunk.beforeCount + hunk.afterCount : 0
}

const words = (line: GhostDiffLine): GhostDiffWordsProps => ({ line })

const messages: GhostDiffProps['messages'] = {
  added: 'Neu',
  skipped: (lines) => `${String(lines)} Zeilen`,
}

const rejected = {
  before: '',
  after: '',
  messages: {
    // @ts-expect-error skipped is a function of the line count
    skipped: 'Lines',
  },
} satisfies GhostDiffProps

markUsed([count, rejected, words])
</script>

<template>
  <GhostDiff
    ref="diff"
    before="a"
    after="b"
    title="a.ts"
    :context-lines="Infinity"
    wrap
    :messages="messages"
  >
    <template #title>a.ts</template>
    <template #actions><button type="button">Accept</button></template>
    <template #line="{ line }">{{ textOf(line) }}</template>
    <template #belowLine="{ line, hunk }">
      {{ line.text }} {{ linesOf(hunk) }}
    </template>
  </GhostDiff>
  <GhostDiff before="a" after="b">
    <template #line="{ line }"><GhostDiffWords :line="line" /></template>
  </GhostDiff>

  <!-- @vue-expect-error line is required. -->
  <GhostDiffWords />

  <!-- @vue-expect-error after is required. -->
  <GhostDiff before="a" />
</template>
