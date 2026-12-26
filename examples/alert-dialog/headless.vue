<script setup lang="ts">
import { shallowRef } from 'vue'

import { GhostAlertDialog, GhostDialogTrigger } from '@ghostvue/vue'

const messages = shallowRef(['Lunch?', 'See you at 3', 'Invoice attached'])

function clearMessages(): void {
  messages.value = []
}
</script>

<template>
  <div class="clear-messages">
    <p>{{ messages.length }} messages</p>
    <!-- Attributes such as class go to the dialog surface. -->
    <GhostAlertDialog
      class="clear-messages__dialog"
      title="Clear all messages?"
      description="They are removed from this device only."
      confirm-label="Clear messages"
      :action="clearMessages"
    >
      <template #trigger>
        <GhostDialogTrigger>Clear messages</GhostDialogTrigger>
      </template>
      <!-- Optional content between the description and the buttons. -->
      <ul>
        <li v-for="message in messages" :key="message">{{ message }}</li>
      </ul>
    </GhostAlertDialog>
  </div>
</template>

<style scoped>
.clear-messages {
  align-items: center;
  display: flex;
  gap: 1rem;
}

.clear-messages__dialog {
  background: var(--ghost-elevation-3-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: 0.5rem;
  box-sizing: border-box;
  color: var(--ghost-surface-fg, CanvasText);
  inline-size: min(24rem, calc(100vw - 2rem));
  /* Physical left so the -50% translate centers it in RTL too. */
  left: 50%;
  padding: 1rem;
  position: fixed;
  top: 50%;
  translate: -50% -50%;
  z-index: 50;
}

.clear-messages__dialog :deep([data-part='title']) {
  font-size: 1.125rem;
  margin: 0;
}

.clear-messages__dialog :deep([data-part='error']) {
  color: var(--ghost-status-danger-fg, CanvasText);
}

.clear-messages__dialog :deep([data-part='actions']) {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
}

.clear-messages__dialog :deep([aria-disabled='true']) {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>

<style>
/*
 * The backdrop comes right before the surface in the portal. It is not the
 * element your class lands on, so this rule cannot be scoped.
 */
.ghost-alert-dialog-overlay:has(+ .clear-messages__dialog) {
  background: rgb(0 0 0 / 50%);
  inset: 0;
  position: fixed;
  z-index: 50;
}
</style>
