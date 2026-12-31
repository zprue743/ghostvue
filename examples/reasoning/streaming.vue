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
  <div class="reasoning-demo">
    <GhostButton size="sm" @click="ask">
      {{ run ? 'Ask again' : 'Ask why the export failed' }}
    </GhostButton>
    <div v-if="run" class="reasoning-demo__reply">
      <GhostReasoning :key="run" :status="status">
        <ul v-if="steps.length" class="reasoning-demo__steps">
          <li v-for="step in steps" :key="step.id">{{ step.text }}</li>
        </ul>
      </GhostReasoning>
      <p v-if="answer" class="reasoning-demo__answer">
        <bdi>{{ answer }}</bdi>
      </p>
    </div>
  </div>
</template>

<style scoped>
.reasoning-demo {
  display: grid;
  gap: var(--ghost-space-gap-md);
  justify-items: start;
  max-inline-size: 36rem;
}

.reasoning-demo__steps {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.reasoning-demo__steps > li,
.reasoning-demo__answer {
  margin: 0;
}

.reasoning-demo__answer {
  margin-block-start: var(--ghost-space-gap-xs);
}
</style>
