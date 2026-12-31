<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostDiff,
  GhostDiffSideBySide,
  GhostDiffWords,
  type GhostDiffExposed,
  type GhostDiffHunk,
  type GhostDiffHunksProps,
  type GhostDiffLine,
  type GhostDiffProps,
  type GhostDiffSourceHunk,
  type GhostDiffSourceLine,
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

const sourceLine: GhostDiffSourceLine = { change: 'added', text: 'a' }
const hunks: readonly GhostDiffSourceHunk[] = Object.freeze([
  { beforeStart: 0, afterStart: 1, lines: [sourceLine] },
])
const hunksProps: GhostDiffHunksProps = { hunks, title: 'a.ts', wrap: true }

// An app's own props may still extend the props with two texts.
interface ReviewProps extends GhostDiffProps {
  reviewer: string
}
const review: ReviewProps = { before: 'a', after: 'b', reviewer: 'octocat' }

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

  <GhostDiff :hunks="hunks" :after-line-count="9" title="a.ts">
    <template #belowLine="{ hunk }">{{ linesOf(hunk) }}</template>
  </GhostDiff>
  <GhostDiff v-bind="hunksProps" />
  <GhostDiff :before="review.before" :after="review.after" />

  <!-- @vue-expect-error after is required. -->
  <GhostDiff before="a" />
  <!-- @vue-expect-error before is required. -->
  <GhostDiff after="b" title="a.ts" />
  <!-- @vue-expect-error Either both texts or hunks are required. -->
  <GhostDiff title="a.ts" />
  <!-- @vue-expect-error Both texts and hunks. -->
  <GhostDiff before="a" after="b" :hunks="hunks" />
  <!-- @vue-expect-error afterLineCount belongs to hunks. -->
  <GhostDiff before="a" after="b" :after-line-count="9" />

  <!-- Two excerpts with the numbers of their files. -->
  <GhostDiff before="a" after="b" :before-start="31" :after-start="27" />
  <GhostDiffSideBySide
    before="a"
    after="b"
    :before-start="31"
    :after-start="27"
  />
  <!-- @vue-expect-error A start belongs to two texts. -->
  <GhostDiff :hunks="hunks" :before-start="31" />
  <!-- @vue-expect-error A start belongs to two texts. -->
  <GhostDiff :hunks="hunks" :after-start="27" />
  <!-- @vue-expect-error A start belongs to two texts. -->
  <GhostDiffSideBySide :hunks="hunks" :before-start="31" />
  <!-- @vue-expect-error A start belongs to two texts. -->
  <GhostDiffSideBySide :hunks="hunks" :after-start="27" />

  <GhostDiffSideBySide before="a" after="b" :min-width="900">
    <template #belowLine="{ line, hunk }">
      {{ line.text }} {{ hunk?.index }}
    </template>
  </GhostDiffSideBySide>
  <GhostDiffSideBySide :hunks="hunks" :after-line-count="9" />
  <!-- One switch between the two views. -->
  <component
    :is="Math.random() > 0.5 ? GhostDiff : GhostDiffSideBySide"
    before="a"
    after="b"
    wrap
  />

  <!-- @vue-expect-error Either both texts or hunks are required. -->
  <GhostDiffSideBySide title="a.ts" />
  <!-- @vue-expect-error Both texts and hunks. -->
  <GhostDiffSideBySide before="a" after="b" :hunks="hunks" />
</template>
