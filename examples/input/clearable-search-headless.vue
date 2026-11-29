<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
  type GhostInputExposed,
} from '@ghostvue/vue'

const query = ref('')
const submitted = ref('')
const group = useTemplateRef<HTMLElement>('group')
const input = useTemplateRef<GhostInputExposed>('input')
const canClear = computed(() => query.value !== '')

function clear(): void {
  query.value = ''
  // Focus before the button unmounts so focus never falls to <body>.
  input.value?.focus()
}

// Move focus to the input if the button disappears while it holds focus.
watch(
  canClear,
  (next) => {
    const active = document.activeElement
    if (
      !next &&
      active !== input.value?.element &&
      group.value?.contains(active)
    )
      input.value?.focus()
  },
  { flush: 'pre' },
)

function search(event: SubmitEvent): void {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  const q = new FormData(event.currentTarget).get('q')
  submitted.value = typeof q === 'string' ? `q=${q}` : ''
}
</script>

<template>
  <form
    role="search"
    aria-label="Documents"
    class="doc-search"
    @submit.prevent="search"
  >
    <GhostField class="doc-search__field">
      <GhostFieldLabel>Search documents</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <span ref="group" class="doc-search__group">
          <svg
            class="doc-search__icon"
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 16 16"
            width="16"
            height="16"
          >
            <circle
              cx="7"
              cy="7"
              r="4.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            />
            <path
              d="m10.5 10.5 3.5 3.5"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
          <GhostInput
            ref="input"
            v-bind="field"
            v-model="query"
            type="search"
            name="q"
            class="doc-search__input"
          />
          <GhostButton
            v-if="canClear"
            class="doc-search__clear"
            aria-label="Clear search"
            @click="clear"
          >
            <span aria-hidden="true">×</span>
          </GhostButton>
        </span>
      </GhostFieldControl>
    </GhostField>
    <button type="submit" class="doc-search__submit">Search</button>
    <output aria-label="Submitted entries">{{ submitted }}</output>
  </form>
</template>

<style scoped>
.doc-search {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
  max-inline-size: 24rem;
}

.doc-search__field {
  display: grid;
  gap: 0.25rem;
  inline-size: 100%;
}

/* The end track keeps the button's size so the input never resizes. */
.doc-search__group {
  align-items: center;
  display: grid;
  gap: 0.5rem;
  grid-template-columns: auto minmax(0, 1fr) 2.25rem;
}

.doc-search__input,
.doc-search__clear,
.doc-search__submit {
  /* currentColor keeps the controls readable in light and dark hosts. */
  background: transparent;
  border: 1px solid color-mix(in srgb, currentColor 60%, transparent);
  border-radius: 0.375rem;
  box-sizing: border-box;
  color: inherit;
  font: inherit;
  min-block-size: 2.25rem;
}

.doc-search__input {
  inline-size: 100%;
  padding: 0.375rem 0.5rem;
}

.doc-search__input::-webkit-search-cancel-button {
  display: none;
}

.doc-search__clear {
  inline-size: 2.25rem;
  padding: 0;
}

.doc-search__submit {
  padding: 0.375rem 0.75rem;
}

:is(.doc-search__input, .doc-search__clear, .doc-search__submit):focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
</style>
