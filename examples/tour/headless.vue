<script setup lang="ts">
import { GhostTour } from '@ghostvue/vue'
import { shallowRef } from 'vue'

const open = shallowRef(false)

const steps = [
  {
    value: 'notes',
    title: 'Your notes',
    description: 'Notes are cards on a board. The newest one is first.',
    picture: true,
  },
  {
    value: 'add',
    title: 'Add a note',
    description: 'The Add button at the top puts a new note in front.',
    target: '#headless-tour-add',
    placement: 'top' as const,
    picture: false,
  },
]
</script>

<template>
  <div class="notes">
    <button type="button" class="notes__button" @click="open = true">
      Show the tour
    </button>
    <button id="headless-tour-add" type="button" class="notes__button">
      Add
    </button>

    <GhostTour v-model:open="open" class="notes-tour" :steps="steps">
      <template #default="{ step }">
        <svg
          v-if="step.picture"
          class="notes-tour__picture"
          viewBox="0 0 120 40"
          role="img"
          aria-label="Three cards in a row"
        >
          <rect x="4" y="4" width="32" height="32" rx="4" />
          <rect x="44" y="4" width="32" height="32" rx="4" />
          <rect x="84" y="4" width="32" height="32" rx="4" />
        </svg>
      </template>
    </GhostTour>
  </div>
</template>

<style scoped>
.notes {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.notes__button {
  font: inherit;
  min-block-size: 2.75rem;
  padding-inline: 1rem;
}
</style>

<!-- The dialog is rendered at the end of the body. Its parts have data-part. -->
<style>
.notes-tour {
  background: Canvas;
  border: 2px solid CanvasText;
  box-sizing: border-box;
  color: CanvasText;
  font-family: system-ui, sans-serif;
  inline-size: min(100vw - 1rem, 20rem);
  max-block-size: calc(100dvh - 1rem);
  overflow: auto;
  padding: 1rem;
  z-index: 50;
}

.notes-tour [data-part='actions'] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.notes-tour [data-part='actions'] button {
  font: inherit;
  min-block-size: 2.75rem;
}

.notes-tour__picture {
  fill: currentcolor;
  inline-size: 100%;
}

.ghost-tour-overlay [data-part='highlight'] {
  outline: 3px solid CanvasText;
  outline-offset: 4px;
  z-index: 50;
}
</style>
