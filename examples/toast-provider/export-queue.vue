<script setup lang="ts">
import { defineComponent, type SlotsType } from 'vue'

import {
  GhostButton,
  GhostToastProvider,
  GhostToastViewport,
  useGhostToast,
  type UseGhostToastReturn,
} from '@ghostvue/themes'

// In an app, any component under GhostToastProvider calls useGhostToast().
// This renderless child only hands that API to the template below.
const ToastApi = defineComponent({
  slots: Object as SlotsType<{
    default: (api: UseGhostToastReturn) => unknown
  }>,
  setup(_props, { slots }) {
    const api = useGhostToast()
    return () => slots.default(api)
  },
})

let exported = 0

function exportReport({ toast }: UseGhostToastReturn) {
  exported += 1
  toast({
    title: `Report ${String(exported)} is ready`,
    description: 'Saved to your downloads.',
  })
}
</script>

<template>
  <!--
    The provider sets the rules for every toast published below it: at most two
    show at once, they stay until dismissed, and the region has its own name.
  -->
  <GhostToastProvider :limit="2" :duration="0" label="Export notifications">
    <div class="export-queue">
      <ToastApi v-slot="api">
        <GhostButton variant="outline" @click="exportReport(api)">
          Export report
        </GhostButton>
      </ToastApi>
      <!-- Rendered in place so the stack stays in this preview; apps usually
           keep the default portal to document.body. -->
      <GhostToastViewport :portal="false" />
    </div>
  </GhostToastProvider>
</template>

<style scoped>
.export-queue {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
