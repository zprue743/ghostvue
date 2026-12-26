<script setup lang="ts">
import { useGhostToast } from '@ghostvue/themes'

/** Toasts for `ToastExit.vue`. Lives below the provider. */
const emit = defineEmits<{
  beforeShow: [id: string]
  dismissed: [id: string]
  pressed: []
}>()
const { toast, toasts, dismiss, dismissAll } = useGhostToast()

function show(id: string, duration = 8000): void {
  emit('beforeShow', id)
  toast({
    id,
    title: `Message ${id}`,
    duration,
    action: {
      label: 'Undo',
      onClick: () => {
        emit('pressed')
      },
    },
    onDismiss: () => {
      emit('dismissed', id)
    },
  })
}

function replace(): void {
  dismiss('one')
  show('one')
}
</script>

<template>
  <button type="button" @click="show('one')">Show one</button>
  <button type="button" @click="show('two')">Show two</button>
  <button type="button" @click="show('three', 0)">Show three</button>
  <button type="button" @click="show('four')">Show four</button>
  <button type="button" @click="dismiss('one')">Dismiss one</button>
  <button type="button" @click="replace">Replace one</button>
  <button type="button" @click="dismissAll">Dismiss all</button>
  <p data-testid="visible">{{ toasts.map((item) => item.id).join(' ') }}</p>
  <p data-testid="reasons">
    {{ toasts.map((item) => item.pauseReasons.join('+')).join(' ') }}
  </p>
</template>
