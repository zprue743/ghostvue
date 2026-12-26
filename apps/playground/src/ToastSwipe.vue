<script setup lang="ts">
import { ref } from 'vue'

import * as headless from '@ghostvue/vue'
import * as themed from '@ghostvue/themes'

import ToastSwipeControls from './ToastSwipeControls.vue'

/*
 * Browser fixture for swiping toasts away (tests/e2e/toast-swipe.spec.ts; toast
 * spec, "Swipe to dismiss"). The page is taller than the window, so a vertical
 * movement over a toast can scroll it.
 *
 * - `off`: present to leave `swipeToDismiss` out.
 * - `headless`: present to use the parts without a theme.
 * - `custom`: present to render a field and a control that keeps its own drag.
 */
const query = new URLSearchParams(location.search)
const parts = query.has('headless') ? headless : themed
document.body.classList.toggle('ghost-theme', !query.has('headless'))
const swipe = ref(!query.has('off'))
const undone = ref(0)
const dismissed = ref<string[]>([])
</script>

<template>
  <parts.GhostToastProvider
    v-bind="swipe ? { swipeToDismiss: true } : {}"
    :limit="4"
  >
    <h1>Toast swipe</h1>
    <ToastSwipeControls @undo="undone += 1" @dismiss="dismissed.push($event)" />
    <button type="button" @click="swipe = !swipe">Toggle swipe</button>
    <p data-testid="undone">{{ undone }}</p>
    <p data-testid="dismissed">{{ dismissed.join(' ') }}</p>
    <parts.GhostToastViewport class="toast-swipe-region">
      <template v-if="query.has('custom')" #toast="{ toast }">
        <parts.GhostToast :toast="toast">
          <parts.GhostToastTitle>{{ toast.title }}</parts.GhostToastTitle>
          <input aria-label="Reply" />
          <span data-testid="handle" @pointerdown.prevent>Own drag</span>
          <parts.GhostToastClose>Dismiss</parts.GhostToastClose>
        </parts.GhostToast>
      </template>
    </parts.GhostToastViewport>
    <div class="toast-swipe-tall" />
  </parts.GhostToastProvider>
</template>

<style>
.toast-swipe-tall {
  block-size: 2000px;
}

body:not(.ghost-theme) .toast-swipe-region {
  inline-size: 300px;
  inset: auto 20px 20px auto;
  position: fixed;
}
</style>
