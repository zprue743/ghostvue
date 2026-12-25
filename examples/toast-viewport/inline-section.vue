<script setup lang="ts">
import { defineComponent, type SlotsType } from 'vue'

import {
  GhostButton,
  GhostToast,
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

let invited = 0

function inviteMember({ toast }: UseGhostToastReturn) {
  invited += 1
  toast({
    title: `Invite ${String(invited)} sent`,
    description: 'They can join the workspace from their email.',
  })
}
</script>

<template>
  <GhostToastProvider label="Team notifications">
    <div class="toast-viewport-inline">
      <ToastApi v-slot="api">
        <GhostButton variant="outline" @click="inviteMember(api)">
          Invite member
        </GhostButton>
      </ToastApi>
      <!--
        `as="section"` makes the named region a landmark. `:portal="false"`
        keeps the stack in this layout instead of document.body, and the
        `toast` slot replaces the default content of each visible toast.
        The viewport still owns the region and both announcers.
      -->
      <GhostToastViewport as="section" :portal="false">
        <template #toast="{ toast }">
          <GhostToast :toast="toast">
            <GhostToastTitle>{{ toast.title }}</GhostToastTitle>
            <GhostToastDescription v-if="toast.description">
              {{ toast.description }}
            </GhostToastDescription>
            <GhostToastClose>Dismiss</GhostToastClose>
          </GhostToast>
        </template>
      </GhostToastViewport>
    </div>
  </GhostToastProvider>
</template>

<style scoped>
.toast-viewport-inline {
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
</style>
