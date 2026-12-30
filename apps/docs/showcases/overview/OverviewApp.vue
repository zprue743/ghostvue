<script setup lang="ts">
import { GhostToastProvider, GhostToastViewport } from '@ghostvue/themes'

import OverviewScreen from './OverviewScreen.vue'

/*
 * The screen raises toasts, so a provider goes around it and the viewport that
 * shows them comes last.
 */
</script>

<template>
  <GhostToastProvider>
    <OverviewScreen />
    <GhostToastViewport />
  </GhostToastProvider>
</template>
