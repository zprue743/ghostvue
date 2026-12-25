<script setup lang="ts">
import { defineComponent, shallowReactive, type SlotsType } from 'vue'

import {
  GhostButton,
  GhostToast,
  GhostToastAction,
  GhostToastClose,
  GhostToastDescription,
  GhostToastProvider,
  GhostToastTitle,
  GhostToastViewport,
  useGhostToast,
  type GhostToastId,
  type GhostToastTone,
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

const SAVE_TOAST_ID = 'save-status'
const STORAGE_TOAST_ID = 'storage-status'

// Tone per toast id, because a toast record carries no tone. Each entry is
// written before toast(), so the first render already has it, and removed in
// onDismiss, so the map does not grow.
const tones = shallowReactive(new Map<GhostToastId, GhostToastTone>())

function saveChanges({ toast }: UseGhostToastReturn) {
  tones.set(SAVE_TOAST_ID, 'success')
  toast({
    id: SAVE_TOAST_ID,
    title: 'Changes saved',
    description: 'Everyone in the workspace sees the new version.',
    onDismiss: () => tones.delete(SAVE_TOAST_ID),
  })
}

// The tone does not keep this toast on screen; its action does. Without an
// action, pass `duration: null` to keep a warning until it is dismissed.
function uploadVideo({ dismiss, toast }: UseGhostToastReturn) {
  tones.set(STORAGE_TOAST_ID, 'warning')
  toast({
    id: STORAGE_TOAST_ID,
    title: 'Storage almost full',
    description: 'The video uploaded, but only 200 MB is left.',
    action: {
      label: 'Free up space',
      onClick: () => {
        dismiss(STORAGE_TOAST_ID)
      },
    },
    onDismiss: () => tones.delete(STORAGE_TOAST_ID),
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

      <!-- Toasts without an entry in the map keep the default tone. -->
      <GhostToastViewport :portal="false">
        <template #toast="{ toast }">
          <GhostToast :toast="toast" :tone="tones.get(toast.id)">
            <GhostToastTitle>{{ toast.title }}</GhostToastTitle>
            <GhostToastDescription v-if="toast.description">
              {{ toast.description }}
            </GhostToastDescription>
            <GhostToastAction v-if="toast.action">
              {{ toast.action.label }}
            </GhostToastAction>
            <GhostToastClose aria-label="Dismiss">
              <svg
                aria-hidden="true"
                focusable="false"
                viewBox="0 0 16 16"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              >
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </GhostToastClose>
          </GhostToast>
        </template>
      </GhostToastViewport>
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
