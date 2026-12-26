<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostRating,
  type GhostRatingExposed,
  type GhostRatingItemSlotProps,
  type GhostRatingMessages,
  type GhostRatingProps,
} from '../src'

import { markUsed } from './mark-used'

const score = ref<number | null>(null)
const messages: Partial<GhostRatingMessages> = {
  valueLabel: (value, max) => `${String(value)}/${String(max)}`,
}
const average: GhostRatingProps = { modelValue: 3.5, readonly: true }
const rating = useTemplateRef<GhostRatingExposed>('rating')
const onItem = (item: GhostRatingItemSlotProps) => {
  rating.value?.focus({ preventScroll: true })
  return item.preview ? item.fill : item.value
}
markUsed(onItem)
</script>

<template>
  <GhostRating
    ref="rating"
    v-model="score"
    class="score"
    name="score"
    clearable
    required
    aria-label="Service"
    :messages="messages"
  >
    <template #item="item">{{ onItem(item) }}</template>
  </GhostRating>
  <GhostRating v-bind="average" />
  <!-- @vue-expect-error The score is a number. -->
  <GhostRating model-value="3" />
</template>
