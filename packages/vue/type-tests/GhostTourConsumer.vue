<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostTour,
  type GhostTourExposed,
  type GhostTourMessages,
  type GhostTourProps,
  type GhostTourTarget,
} from '../src'

import { markUsed } from './mark-used'

const search: GhostTourTarget = () => document.getElementById('search')
const steps = [
  { value: 'a', title: 'A', description: 'About A.', target: '#a', width: 640 },
  { value: 'b', title: 'B', description: 'About B.', target: search, width: 1 },
]
const step = ref<string>()
const open = ref(false)
const tour = useTemplateRef<GhostTourExposed>('tour')
const messages: Partial<GhostTourMessages> = {
  position: (index, count) => `${index.toFixed()}/${count.toFixed()}`,
}
const props: GhostTourProps = { steps, returnFocus: () => null }
// @ts-expect-error a placement is a side
props.steps = [{ value: 'a', title: 'A', description: 'A.', placement: 'end' }]
// @ts-expect-error a step needs a description
const incomplete: GhostTourProps = { steps: [{ value: 'a', title: 'A' }] }

function left(value: string): void {
  tour.value?.element?.dataset['left']?.concat(value)
}

markUsed(props, incomplete)
</script>

<template>
  <GhostTour
    ref="tour"
    v-model="step"
    v-model:open="open"
    class="tour"
    :steps="steps"
    :messages="messages"
    @finish="left('done')"
    @dismiss="left($event.value)"
  >
    <template #default="{ step: current, index }">
      <img :width="current.width.toFixed()" :alt="index.toFixed()" />
    </template>
  </GhostTour>
  <GhostTour :steps="steps" default-open>
    <template #default="{ step: current }">
      <!-- @vue-expect-error the steps have no such field -->
      {{ current.picture }}
    </template>
  </GhostTour>
</template>
