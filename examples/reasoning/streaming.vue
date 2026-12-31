<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import {
  GhostButton,
  GhostReasoning,
  type GhostReasoningStatus,
} from '@ghostvue/themes'

interface Step {
  id: number
  text: string
}

/** Written for the reader, not a model's raw output. */
const SUMMARIES = [
  'Read the export log for Northstar Studio',
  'Compared it with the last successful run on Sunday',
  'Found that the storage key was rotated on Monday',
]

const ANSWER =
  'The nightly export stopped because the storage key was rotated on Monday. Reconnect the storage bucket with the new key.'

const status = ref<GhostReasoningStatus>('complete')
const steps = ref<Step[]>([])
const answer = ref('')
/** A new question is a new instance, so an earlier choice does not apply. */
const run = ref(0)

let timer: ReturnType<typeof setTimeout> | undefined

function ask(): void {
  clearTimeout(timer)
  run.value += 1
  status.value = 'streaming'
  steps.value = []
  answer.value = ''
  next(0)
}

function next(index: number): void {
  timer = setTimeout(() => {
    const text = SUMMARIES[index]
    if (text !== undefined) {
      steps.value.push({ id: index, text })
      next(index + 1)
      return
    }
    status.value = 'complete'
    answer.value = ANSWER
  }, 900)
}

onBeforeUnmount(() => {
  clearTimeout(timer)
})
</script>

<template>
  <div
    class="reasoning-demo"
    style="
      display: grid;
      gap: var(--ghost-space-gap-md);
      max-inline-size: 36rem;
      justify-items: start;
    "
  >
    <GhostButton size="sm" @click="ask">
      {{ run ? 'Ask again' : 'Ask why the export failed' }}
    </GhostButton>
    <div v-if="run" class="reasoning-demo__reply">
      <GhostReasoning :key="run" :status="status">
        <ul
          v-if="steps.length"
          class="reasoning-demo__steps"
          style="
            display: grid;
            gap: var(--ghost-space-gap-xs);
            list-style: none;
            margin: 0;
            padding: 0;
          "
        >
          <li v-for="step in steps" :key="step.id" style="margin: 0">
            {{ step.text }}
          </li>
        </ul>
      </GhostReasoning>
      <p
        v-if="answer"
        class="reasoning-demo__answer"
        style="margin: var(--ghost-space-gap-xs) 0 0"
      >
        <bdi>{{ answer }}</bdi>
      </p>
    </div>
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .reasoning-demo :deep(.ghost-button),
  .reasoning-demo :deep(.ghost-button::after) {
    transition: none;
  }
}
</style>
