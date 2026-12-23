<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/vue'

const fruit = ref('banana')
</script>

<template>
  <GhostSelect
    v-model="fruit"
    placeholder="Pick a fruit"
    data-testid="select-basic"
  >
    <GhostSelectTrigger
      class="fruit-select__trigger"
      data-testid="select-basic-trigger"
      aria-label="Pick a fruit"
    >
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent
      class="fruit-select__list"
      placement="bottom-start"
      :offset="6"
      data-testid="select-basic-content"
    >
      <GhostSelectOption value="apple">Apple</GhostSelectOption>
      <GhostSelectOption value="banana">Banana</GhostSelectOption>
      <GhostSelectOption value="cherry" disabled>
        Cherry (out of season)
      </GhostSelectOption>
      <GhostSelectOption value="orange">Orange</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>
</template>

<style scoped>
/*
 * Bare state styles keyed on the parts' data hooks; copy and restyle.
 * The list portals to <body> but its element and the options carry this
 * file's scope attribute, so no :deep() is needed.
 */
.fruit-select__trigger {
  display: inline-flex;
  justify-content: space-between;
  gap: 0.75rem;
  min-inline-size: 11rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--ghost-border-strong, ButtonBorder);
  border-radius: 0.375rem;
  background: var(--ghost-surface-bg, Field);
  color: var(--ghost-text-default, FieldText);
  font: inherit;
}

.fruit-select__trigger::after {
  content: '\25BE' / '';
}

.fruit-select__trigger[data-state='open']::after {
  transform: rotate(180deg);
}

/* The placeholder reads as a hint until a value is chosen. */
.fruit-select__trigger [data-part='value']:not([data-state]) {
  color: var(--ghost-text-muted, GrayText);
}

/* An opaque, layered panel above page content. */
.fruit-select__list {
  z-index: 50;
  min-inline-size: 11rem;
  padding: 0.25rem;
  border: 1px solid var(--ghost-elevation-3-border, GrayText);
  border-radius: 0.375rem;
  background: var(--ghost-elevation-3-bg, Canvas);
  box-shadow: var(--ghost-elevation-3-shadow, 0 0.5rem 1.5rem rgb(0 0 0 / 20%));
  color: var(--ghost-surface-fg, CanvasText);
}

.fruit-select__list [data-part='option'] {
  display: flex;
  padding: 0.375rem 0.75rem 0.375rem 0.5rem;
  cursor: default;
}

/* The mark keeps its slot on every option, so selection never shifts text. */
.fruit-select__list [data-part='option']::before {
  flex: none;
  inline-size: 1.25rem;
  content: '\2713' / '';
  visibility: hidden;
}

.fruit-select__list [data-part='option'][data-state='checked'] {
  font-weight: 600;
}

.fruit-select__list [data-part='option'][data-state='checked']::before {
  visibility: visible;
}

/* Focus roves through the options, so it is the highlight. */
.fruit-select__list [data-part='option']:focus {
  outline: 2px solid transparent;
  outline-offset: -2px;
  background: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-action-primary-fg, HighlightText);
}

/* Select has no disabled data hook, so this reads aria-disabled. */
.fruit-select__list [data-part='option'][aria-disabled='true'] {
  color: var(--ghost-text-muted, GrayText);
}

/* Forced colors drop the token colors; repaint with system colors. */
@media (forced-colors: active) {
  .fruit-select__list [data-part='option']:focus {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }

  .fruit-select__list [data-part='option'][aria-disabled='true'] {
    color: GrayText;
  }
}
</style>
