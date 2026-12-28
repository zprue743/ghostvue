<script setup lang="ts">
import type { GhostDiffProps } from '@ghostvue/vue'

import {
  GhostDiff,
  type GhostDiffHunk,
  type GhostDiffHunksProps,
  type GhostDiffLine,
  type GhostDiffSourceHunk,
} from '../src/components'

/* Themed and headless GhostDiff props are assignable to each other. */
type ThemedProps = InstanceType<typeof GhostDiff>['$props']

type HeadlessProps = GhostDiffProps | GhostDiffHunksProps

const headless: GhostDiffProps = { before: 'a', after: 'b', wrap: true }
const themed: ThemedProps = headless

const hunks: readonly GhostDiffSourceHunk[] = []
const headlessHunks: GhostDiffHunksProps = { hunks, afterLineCount: 3 }
const themedHunks: ThemedProps = headlessHunks

function toHeadless(props: ThemedProps): HeadlessProps {
  return props
}

function label(line: GhostDiffLine): string {
  return `${toHeadless(themed).before ?? ''}${line.text}`
}
const place = (hunk: GhostDiffHunk | undefined) => hunk?.index ?? -1
</script>

<template>
  <GhostDiff before="a" after="b" :context-lines="0">
    <template #line="{ line }">{{ label(line) }}</template>
    <template #belowLine="{ line, hunk }">
      {{ label(line) }} {{ place(hunk) }}
    </template>
  </GhostDiff>

  <GhostDiff :hunks="hunks" :after-line-count="9" />
  <GhostDiff v-bind="toHeadless(themedHunks)" />

  <!-- @vue-expect-error before is required. -->
  <GhostDiff after="b" />
  <!-- @vue-expect-error Either both texts or hunks are required. -->
  <GhostDiff title="a.ts" />
  <!-- @vue-expect-error Both texts and hunks. -->
  <GhostDiff before="a" after="b" :hunks="hunks" />
</template>
