<script setup lang="ts">
// Group 2: props meant for the `as` target. The rendering component forwards
// them, but its own prop type does not know which target was chosen.
import { GhostLink as GhostHeadlessLink } from '@ghostvue/vue'

import { GhostButton } from '../src/components'
</script>

<template>
  <GhostHeadlessLink :as="GhostButton" variant="soft" tone="neutral">
    Open settings
  </GhostHeadlessLink>
</template>
