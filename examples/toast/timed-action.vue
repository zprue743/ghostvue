<script setup lang="ts">
import { defineComponent, ref, type SlotsType } from 'vue'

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

const ARCHIVE_TOAST_ID = 'archive-status'
const archived = ref(false)

function archive(api: UseGhostToastReturn) {
  archived.value = true
  api.toast({
    id: ARCHIVE_TOAST_ID,
    title: 'Message archived',
    action: {
      label: 'Undo',
      onClick: () => {
        restore(api)
      },
    },
    // Without this the action would keep the toast until it is dismissed.
    duration: 10_000,
  })
}

function restore({ dismiss }: UseGhostToastReturn) {
  archived.value = false
  dismiss(ARCHIVE_TOAST_ID)
}
</script>

<template>
  <GhostToastProvider label="Message notifications">
    <div class="toast-timed-action">
      <p>
        The message from Billing is in your
        {{ archived ? 'archive' : 'inbox' }}.
      </p>
      <ToastApi v-slot="api">
        <!-- The same button undoes the change after the toast has left. -->
        <GhostButton
          variant="outline"
          @click="archived ? restore(api) : archive(api)"
        >
          {{ archived ? 'Move to inbox' : 'Archive message' }}
        </GhostButton>
      </ToastApi>

      <GhostToastViewport :portal="false" />
    </div>
  </GhostToastProvider>
</template>

<style scoped>
.toast-timed-action {
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.toast-timed-action p {
  margin: 0;
}
</style>
