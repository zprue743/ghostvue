<script setup lang="ts">
import {
  GhostTag,
  GhostTagGroup,
  type GhostBadgeSize,
  type GhostBadgeTone,
  type GhostBadgeVariant,
} from '../src/components'

const size: GhostBadgeSize = 'sm'
const tone: GhostBadgeTone = 'warning'
const variant: GhostBadgeVariant = 'outline'
</script>

<template>
  <GhostTagGroup aria-label="Filters">
    <GhostTag
      removable
      :disabled="false"
      :messages="{ removeLabel: 'Clear Open' }"
      :size="size"
      :tone="tone"
      :variant="variant"
      @remove="() => {}"
    >
      Open
    </GhostTag>
    <!-- @vue-expect-error `tone` has no `info`; informational tags use `neutral`. -->
    <GhostTag tone="info">Open</GhostTag>
    <!-- @vue-expect-error The tag has the badge sizes only. -->
    <GhostTag size="lg">Open</GhostTag>
  </GhostTagGroup>
</template>
