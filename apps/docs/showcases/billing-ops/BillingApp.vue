<script setup lang="ts">
import { GhostToastProvider, GhostToastViewport } from '@ghostvue/themes'

import BillingWorkspace from './BillingWorkspace.vue'
import BillingRecovery from './BillingRecovery.vue'

/*
 * Both parts raise toasts, so a provider goes around them and the viewport that
 * shows them comes last.
 */
</script>

<template>
  <GhostToastProvider>
    <BillingWorkspace />
    <BillingRecovery />
    <GhostToastViewport />
  </GhostToastProvider>
</template>
