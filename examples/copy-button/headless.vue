<script setup lang="ts">
import { GhostCopyButton, GhostIcon } from '@ghostvue/vue'

const icons = {
  idle: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  copied: 'M5 12.5 10 17.5 19 7',
  failed: 'M6 6l12 12M18 6 6 18',
}

const members = [
  { name: 'Ada Lovelace', role: 'Owner' },
  { name: 'Grace Hopper', role: 'Editor' },
]

// A function runs only when the button is pressed, so a long export is not
// built on every render.
function toCsv(): string {
  return ['Name,Role', ...members.map(({ name, role }) => `${name},${role}`)]
    .join('\n')
    .concat('\n')
}
</script>

<template>
  <GhostCopyButton
    v-slot="{ state }"
    class="copy-csv"
    :text="toCsv"
    :messages="{ copied: 'Members copied as CSV' }"
  >
    <!-- The icon shows the state. The label stays the same in every state. -->
    <GhostIcon :path="icons[state]" />
    Copy as CSV
  </GhostCopyButton>
</template>

<style scoped>
.copy-csv {
  align-items: center;
  background: transparent;
  border: 1px solid var(--ghost-border-strong, GrayText);
  border-radius: 8px;
  color: var(--ghost-text-default, CanvasText);
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  gap: 0.5rem;
  min-block-size: 2.5rem;
  padding-inline: 0.875rem;
}

.copy-csv:focus-visible {
  outline: 2px solid var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
}
</style>
