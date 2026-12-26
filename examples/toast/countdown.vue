<script setup lang="ts">
import { defineComponent, type SlotsType } from 'vue'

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

const SEND_TOAST_ID = 'send-status'

function send({ dismiss, toast }: UseGhostToastReturn) {
  toast({
    id: SEND_TOAST_ID,
    title: 'Message sent',
    description: 'You can take it back until the bar runs out.',
    action: {
      label: 'Undo',
      onClick: () => {
        dismiss(SEND_TOAST_ID)
      },
    },
    duration: 8000,
  })
}
</script>

<template>
  <GhostToastProvider label="Message status" swipe-to-dismiss>
    <div class="toast-countdown">
      <ToastApi v-slot="api">
        <GhostButton variant="outline" @click="send(api)">
          Send message
        </GhostButton>
      </ToastApi>

      <GhostToastViewport :portal="false">
        <template #toast="{ toast }">
          <GhostToast :toast="toast" class="toast-countdown__toast">
            <GhostToastTitle>{{ toast.title }}</GhostToastTitle>
            <GhostToastDescription v-if="toast.description">
              {{ toast.description }}
            </GhostToastDescription>
            <GhostToastAction v-if="toast.action">
              {{ toast.action.label }}
            </GhostToastAction>
            <GhostToastClose aria-label="Dismiss">✕</GhostToastClose>
            <!-- A new key for each pause, resume or new duration. The delay
                 sets how far the bar is. -->
            <div
              v-if="toast.duration !== null && toast.remainingMs !== null"
              :key="`${toast.duration}:${toast.remainingMs}`"
              class="toast-countdown__bar"
              aria-hidden="true"
              :style="{
                animationDuration: `${toast.duration}ms`,
                animationDelay: `${toast.remainingMs - toast.duration}ms`,
                animationPlayState: toast.pauseReasons.length
                  ? 'paused'
                  : 'running',
              }"
            />
          </GhostToast>
        </template>
      </GhostToastViewport>
    </div>
  </GhostToastProvider>
</template>

<style scoped>
.toast-countdown {
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.toast-countdown__toast {
  overflow: hidden;
  position: relative;
}

.toast-countdown__bar {
  animation: toast-countdown linear both;
  background: currentColor;
  block-size: 3px;
  inline-size: 100%;
  inset-block-end: 0;
  inset-inline-start: 0;
  opacity: 0.4;
  position: absolute;
}

@keyframes toast-countdown {
  to {
    inline-size: 0;
  }
}
</style>
