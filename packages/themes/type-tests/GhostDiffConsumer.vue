<script setup lang="ts">
import type { GhostDiffProps } from '@ghostvue/vue'

import { GhostDiff, type GhostDiffLine } from '../src/components'

/* Themed and headless GhostDiff props are assignable to each other. */
type ThemedProps = InstanceType<typeof GhostDiff>['$props']

const headless: GhostDiffProps = { before: 'a', after: 'b', wrap: true }
const themed: ThemedProps = headless

function toHeadless(props: ThemedProps): GhostDiffProps {
  return props
}

function label(line: GhostDiffLine): string {
  return `${toHeadless(themed).before}${line.text}`
}
</script>

<template>
  <GhostDiff before="a" after="b" :context-lines="0">
    <template #line="{ line }">{{ label(line) }}</template>
  </GhostDiff>

  <!-- @vue-expect-error before is required. -->
  <GhostDiff after="b" />
</template>
