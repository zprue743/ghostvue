<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostDiff,
  type GhostDiffExposed,
  type GhostDiffLine,
  type GhostDiffProps,
} from '../src'

import { markUsed } from './mark-used'

const diff = useTemplateRef<GhostDiffExposed>('diff')

function textOf(line: GhostDiffLine): string {
  const change: 'added' | 'removed' | 'unchanged' = line.change
  const numbers: (number | null)[] = [line.beforeLine, line.afterLine]
  markUsed([change, numbers])
  return line.text
}

function count(): number {
  return (diff.value?.added ?? 0) + (diff.value?.removed ?? 0)
}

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

markUsed([count, rejected])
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
  </GhostDiff>

  <!-- @vue-expect-error after is required. -->
  <GhostDiff before="a" />
</template>
