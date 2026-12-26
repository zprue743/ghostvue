<script setup lang="ts">
import { useGhostToast } from '@ghostvue/themes'

/** Toasts for `ToastSwipe.vue`. Lives below the provider. */
const emit = defineEmits<{ undo: []; dismiss: [id: string] }>()
const { toast, toasts } = useGhostToast()

function show(id: string): void {
  toast({
    id,
    title: `Message ${id} archived`,
    duration: 8000,
    action: {
      label: 'Undo',
      onClick: () => {
        emit('undo')
      },
    },
    onDismiss: () => {
      emit('dismiss', id)
    },
  })
}
</script>

<template>
  <button type="button" @click="show('one')">Show one</button>
  <button type="button" @click="show('two')">Show two</button>
  <p data-testid="reasons">
    {{ toasts.map((item) => item.pauseReasons.join('+')).join(' ') }}
  </p>
  <p data-testid="remaining">
    {{ toasts.map((item) => item.remainingMs).join(' ') }}
  </p>
</template>
