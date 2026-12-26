<script setup lang="ts">
import { reactive, ref, shallowReactive } from 'vue'

import * as headless from '@ghostvue/vue'
import * as themed from '@ghostvue/themes'

import ToastExitCard from './ToastExitCard.vue'
import ToastExitControls from './ToastExitControls.vue'

/*
 * Browser fixture for toasts that fade out (tests/e2e/toast-exit.spec.ts; toast
 * spec, "Exit motion"). `look` picks what the viewport renders:
 *
 * - `default`: the themed content.
 * - `map`: a themed root with a tone from a map that `onDismiss` cleans up.
 * - `card`: an app component around that root, which passes no attributes on.
 * - `headless`: parts without a theme and exit motion from this file.
 * - `own`: a root without `data-ghost-toast`.
 * - `stack`: the whole stack through the `default` slot.
 */
const look = new URLSearchParams(location.search).get('look') ?? 'default'
const parts = look === 'headless' ? headless : themed
document.body.classList.toggle('ghost-theme', look !== 'headless')
const tones = shallowReactive(new Map<string, themed.GhostToastTone>())
const log = reactive({ dismissed: [] as string[], pressed: 0 })
const dialogOpen = ref(false)
const shown = ref(true)

function dismissed(id: string): void {
  log.dismissed.push(id)
  tones.delete(id)
}
</script>

<template>
  <parts.GhostToastProvider :limit="3" swipe-to-dismiss>
    <h1>Toast exit</h1>
    <ToastExitControls
      @before-show="tones.set($event, 'accent')"
      @dismissed="dismissed"
      @pressed="log.pressed += 1"
    />
    <button type="button" @click="dialogOpen = true">Open dialog</button>
    <button type="button" @click="shown = false">Remove region</button>
    <p data-testid="dismissed">{{ log.dismissed.join(' ') }}</p>
    <p data-testid="pressed">{{ log.pressed }}</p>
    <parts.GhostToastViewport
      v-if="shown && (look === 'default' || look === 'headless')"
      class="toast-exit-region"
    />
    <parts.GhostToastViewport v-else-if="shown && look === 'stack'">
      <template #default="{ toasts }">
        <parts.GhostToast v-for="item in toasts" :key="item.id" :toast="item">
          <parts.GhostToastTitle>{{ item.title }}</parts.GhostToastTitle>
          <parts.GhostToastClose>Dismiss</parts.GhostToastClose>
        </parts.GhostToast>
      </template>
    </parts.GhostToastViewport>
    <parts.GhostToastViewport v-else-if="shown">
      <template #toast="{ toast, dismiss }">
        <p v-if="look === 'own'" data-testid="own">
          {{ toast.title }}
          <button type="button" @click="dismiss(toast.id)">Dismiss</button>
        </p>
        <ToastExitCard
          v-else-if="look === 'card'"
          :toast="toast"
          :tone="tones.get(toast.id)"
        />
        <themed.GhostToast
          v-else
          :toast="toast"
          :tone="tones.get(toast.id)"
          :variant="tones.has(toast.id) ? 'solid' : 'surface'"
        >
          <themed.GhostToastTitle>{{ toast.title }}</themed.GhostToastTitle>
          <span data-testid="live">{{ log.dismissed.length }}</span>
          <themed.GhostToastClose>Dismiss</themed.GhostToastClose>
        </themed.GhostToast>
      </template>
    </parts.GhostToastViewport>
    <themed.GhostDialog v-model:open="dialogOpen">
      <themed.GhostDialogContent>
        <themed.GhostDialogTitle>Settings</themed.GhostDialogTitle>
        <button type="button">Save</button>
      </themed.GhostDialogContent>
    </themed.GhostDialog>
  </parts.GhostToastProvider>
</template>

<style>
body:not(.ghost-theme) .toast-exit-region {
  inline-size: 300px;
  inset: auto 20px 20px auto;
  position: fixed;
}

body:not(.ghost-theme) .ghost-toast {
  transition: opacity 100ms;
}

body:not(.ghost-theme) .ghost-toast[data-state='closed'] {
  opacity: 0;
}
</style>
