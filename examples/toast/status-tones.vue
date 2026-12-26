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

const STORAGE_TOAST_ID = 'storage-status'

// The themed toast takes its color from `type`.
function saveChanges({ toast }: UseGhostToastReturn) {
  toast({
    id: 'save-status',
    type: 'success',
    title: 'Changes saved',
    description: 'Everyone in the workspace sees the new version.',
  })
}

// The type does not keep this toast on screen; its action does. Without an
// action, pass `duration: null` to keep a warning until it is dismissed.
function uploadVideo({ dismiss, toast }: UseGhostToastReturn) {
  toast({
    id: STORAGE_TOAST_ID,
    type: 'warning',
    title: 'Storage almost full',
    description: 'The video uploaded, but only 200 MB is left.',
    action: {
      label: 'Free up space',
      onClick: () => {
        dismiss(STORAGE_TOAST_ID)
      },
    },
  })
}
</script>

<template>
  <GhostToastProvider label="Workspace notifications">
    <div class="toast-status-tones">
      <ToastApi v-slot="api">
        <div class="toast-status-tones__actions">
          <GhostButton variant="outline" @click="saveChanges(api)">
            Save changes
          </GhostButton>
          <GhostButton variant="outline" @click="uploadVideo(api)">
            Upload video
          </GhostButton>
        </div>
      </ToastApi>

      <GhostToastViewport :portal="false" />
    </div>
  </GhostToastProvider>
</template>

<style scoped>
.toast-status-tones {
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.toast-status-tones__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
</style>
