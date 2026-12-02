<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostButton, GhostRadioCard, GhostRadioGroup } from '@ghostvue/themes'

interface Room {
  id: 'garden' | 'ocean' | 'loft' | 'family'
  name: string
  detail: string
  soldOut?: boolean
}

const rooms: readonly Room[] = [
  {
    id: 'garden',
    name: 'Garden room',
    detail: 'Queen bed · Sleeps 2 · $160 a night',
  },
  {
    id: 'ocean',
    name: 'Ocean suite',
    detail: 'King bed · Sleeps 2 · $240 a night',
  },
  {
    id: 'loft',
    name: 'Loft',
    detail: 'Two queens · Sleeps 4 · $280 a night',
    soldOut: true,
  },
  {
    id: 'family',
    name: 'Family suite',
    detail: 'King and bunks · Sleeps 5 · $320 a night',
  },
]

const room = ref<string | undefined>('ocean')
const submitted = ref<string | null>(null)

const selectedName = computed(
  () => rooms.find((option) => option.id === room.value)?.name ?? 'none',
)

function book(event: SubmitEvent): void {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  const value = new FormData(event.currentTarget).get('room')
  submitted.value = typeof value === 'string' ? value : null
}

function clearSubmitted(): void {
  submitted.value = null
}
</script>

<template>
  <form
    class="booking"
    @submit.prevent="book"
    @change="clearSubmitted"
    @reset="clearSubmitted"
  >
    <!--
      Each card is a native <label> around its radio, so a click on the name,
      the detail line, or the padding selects the room. Keep card content to
      text: no links or buttons inside a card.
    -->
    <GhostRadioGroup
      v-model="room"
      default-value="ocean"
      name="room"
      class="booking__rooms"
    >
      <legend class="booking__legend">Room</legend>
      <GhostRadioCard
        v-for="option in rooms"
        :key="option.id"
        :value="option.id"
        :disabled="Boolean(option.soldOut)"
      >
        {{ option.name }}
        <template #description>
          {{ option.soldOut ? 'Sold out for these dates' : option.detail }}
        </template>
      </GhostRadioCard>
    </GhostRadioGroup>

    <div class="booking__actions">
      <p class="booking__status" role="status">
        {{
          submitted
            ? `Submitted room=${submitted}`
            : `Selected: ${selectedName}`
        }}
      </p>
      <GhostButton type="reset" variant="ghost">Reset</GhostButton>
      <GhostButton type="submit">Book room</GhostButton>
    </div>
  </form>
</template>

<style scoped>
.booking {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 40rem;
}

/* The themed group puts `class` on its inner fieldset, so reach it with :deep(). */
.booking :deep(.booking__rooms) {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
}

.booking__legend {
  font-weight: var(--ghost-type-weight-semibold);
  margin-block-end: var(--ghost-space-stack-sm);
  padding: 0;
}

.booking__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.booking__status {
  color: var(--ghost-text-muted);
  flex: 1 1 12rem;
  margin: 0;
}
</style>
