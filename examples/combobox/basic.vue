<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
} from '@ghostvue/vue'

const fruit = ref('banana')
</script>

<template>
  <GhostCombobox v-model="fruit" data-testid="combobox-basic">
    <GhostComboboxInput
      data-testid="combobox-basic-input"
      aria-label="Pick a fruit"
      placeholder="Type to search fruits"
    />
    <GhostComboboxContent
      class="fruit-combobox__list"
      placement="bottom-start"
      :offset="6"
      data-testid="combobox-basic-content"
    >
      <GhostComboboxOption value="apple" text-value="Apple"
        >Apple</GhostComboboxOption
      >
      <GhostComboboxOption value="banana" text-value="Banana"
        >Banana</GhostComboboxOption
      >
      <GhostComboboxOption value="orange" text-value="Orange"
        >Orange</GhostComboboxOption
      >
    </GhostComboboxContent>
  </GhostCombobox>
</template>

<style scoped>
/*
 * Bare state styles keyed on the parts' data hooks; copy and restyle.
 * The list portals to <body> but its element and the options carry this
 * file's scope attribute, so no :deep() is needed.
 */
.fruit-combobox__list {
  z-index: 50;
  min-inline-size: 11rem;
  padding: 0.25rem;
  border: 1px solid var(--ghost-elevation-3-border, GrayText);
  border-radius: 0.375rem;
  background: var(--ghost-elevation-3-bg, Canvas);
  box-shadow: var(--ghost-elevation-3-shadow, 0 0.5rem 1.5rem rgb(0 0 0 / 20%));
  color: var(--ghost-surface-fg, CanvasText);
}

.fruit-combobox__list [data-part='option'] {
  display: flex;
  padding: 0.375rem 0.75rem 0.375rem 0.5rem;
  cursor: default;
}

.fruit-combobox__list [data-part='option']::before {
  flex: none;
  inline-size: 1.25rem;
  content: '';
}

.fruit-combobox__list [data-part='option'][data-state='checked']::before {
  content: '\2713' / '';
}

/* Focus stays in the input, so data-highlighted marks the active option. */
.fruit-combobox__list [data-part='option'][data-highlighted] {
  /* Transparent until forced colors draws it in place of the fill. */
  outline: 2px solid transparent;
  outline-offset: -2px;
  background: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-action-primary-fg, HighlightText);
}

.fruit-combobox__list [data-part='option'][data-state='disabled'] {
  opacity: 0.5;
}
</style>
