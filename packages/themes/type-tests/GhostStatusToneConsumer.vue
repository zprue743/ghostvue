<script setup lang="ts">
import {
  GhostInlineAlert,
  GhostProgress,
  type GhostInlineAlertTone,
  type GhostProgressTone,
} from '../src/components'

// Status tones join the action tones; a dynamic binding accepts either set.
const alertTone: GhostInlineAlertTone = 'warning'
const progressTone: GhostProgressTone = 'success'
</script>

<template>
  <GhostInlineAlert tone="success">
    <template #message>All replicas are healthy.</template>
  </GhostInlineAlert>
  <GhostInlineAlert :tone="alertTone">
    <template #message>One replica is degraded.</template>
  </GhostInlineAlert>
  <!-- @vue-expect-error `tone` has no `info`; informational copy uses `neutral`. -->
  <GhostInlineAlert tone="info">
    <template #message>Maintenance starts at 22:00.</template>
  </GhostInlineAlert>

  <GhostProgress label="Nightly backup, on track" tone="success" :value="40" />
  <GhostProgress label="Syncing files, retrying" :tone="progressTone" />
  <!-- @vue-expect-error `tone` has no `info`. -->
  <GhostProgress label="Indexing" tone="info" :value="10" />
</template>
