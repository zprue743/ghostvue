<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import { GhostButton } from '@ghostvue/vue'

const saving = ref(false)
let saveTimer: ReturnType<typeof setTimeout> | undefined

// Stands in for a request. The app owns the pending state and the result.
function save(): void {
  saving.value = true
  saveTimer = setTimeout(() => {
    saving.value = false
  }, 2000)
}

onBeforeUnmount(() => {
  clearTimeout(saveTimer)
})
</script>

<template>
  <div class="own-buttons">
    <GhostButton class="own-button" :loading="saving" @click="save">
      Save changes
    </GhostButton>
    <GhostButton class="own-button" loading>Export report</GhostButton>
  </div>
</template>

<style scoped>
/*
 * Headless: every rule below is consumer CSS. Each color falls back to a
 * system color, so the buttons also work on a page with no theme.
 */
.own-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

/*
 * The inline padding always leaves room for the ring, so the label stays
 * visible and the button keeps its width when loading starts.
 */
.own-button {
  background: var(--ghost-surface-bg, ButtonFace);
  border: 1px solid var(--ghost-border-strong, ButtonBorder);
  border-radius: 0.375rem;
  color: var(--ghost-text-default, ButtonText);
  cursor: pointer;
  font: inherit;
  min-block-size: 2.75rem;
  padding-block: 0.5rem;
  padding-inline: 2.25rem;
  position: relative;
}

.own-button:focus-visible {
  outline: 2px solid var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
}

.own-button[data-state='loading'] {
  cursor: progress;
}

/* The ring is decoration. `aria-busy` and the label carry the meaning. */
.own-button[data-state='loading']::before {
  animation: own-button-spin 0.8s linear infinite;
  block-size: 1rem;
  border: 2px solid currentColor;
  border-block-start-color: transparent;
  border-radius: 50%;
  box-sizing: border-box;
  content: '';
  inline-size: 1rem;
  inset-block-start: calc(50% - 0.5rem);
  inset-inline-start: 0.625rem;
  position: absolute;
}

@keyframes own-button-spin {
  to {
    transform: rotate(1turn);
  }
}

@keyframes own-button-pulse {
  50% {
    opacity: 0.4;
  }
}

/* Reduced motion: the ring holds still and fades slowly instead. */
@media (prefers-reduced-motion: reduce) {
  .own-button[data-state='loading']::before {
    animation: own-button-pulse 2s ease-in-out infinite;
  }
}

/* Forced colors would paint the transparent side too and close the ring. */
@media (forced-colors: active) {
  .own-button[data-state='loading']::before {
    border-color: ButtonText;
    border-block-start-color: transparent;
    forced-color-adjust: none;
  }
}
</style>
