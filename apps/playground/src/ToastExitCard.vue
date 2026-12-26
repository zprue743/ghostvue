<script setup lang="ts">
import {
  GhostToast,
  GhostToastClose,
  GhostToastTitle,
  type GhostToastRecord,
  type GhostToastTone,
} from '@ghostvue/themes'

/** An app's own toast for `ToastExit.vue`. It passes no attributes on. */
defineOptions({ inheritAttrs: false })
defineProps<{ toast: GhostToastRecord; tone?: GhostToastTone | undefined }>()
</script>

<template>
  <GhostToast :toast="toast" :tone="tone">
    <GhostToastTitle>{{ toast.title }} in {{ tone }}</GhostToastTitle>
    <GhostToastClose>Dismiss</GhostToastClose>
  </GhostToast>
</template>
