<script setup lang="ts">
import { GhostToastProvider, GhostToastViewport } from '@ghostvue/vue'

import BillingWorkspace from './BillingWorkspace.vue'

/*
 * The screen raises toasts, so a provider goes around it and the viewport that
 * shows them comes last.
 */
</script>

<template>
  <GhostToastProvider>
    <BillingWorkspace />
    <GhostToastViewport class="ledger ledger-toasts" />
  </GhostToastProvider>
</template>
