<script setup lang="ts">
import { useGhostToast } from '@ghostvue/themes'

/** Toasts for `ToastRegion.vue`. Lives below the provider. */
const { toast } = useGhostToast()

function showThree(): void {
  toast({ id: 'first', title: 'First', duration: null })
  toast({ id: 'second', title: 'Second', duration: null })
  toast({ id: 'third', title: 'Third', duration: null })
}

function showTimed(): void {
  toast({ id: 'focused', title: 'Export ready', duration: 8000 })
  toast({ id: 'running', title: 'Draft saved', duration: 8000 })
}
</script>

<template>
  <button type="button" @click="showThree">Show three</button>
  <button type="button" @click="showTimed">Show timed</button>
</template>
