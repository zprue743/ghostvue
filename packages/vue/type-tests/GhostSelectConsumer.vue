<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '../src'

const region = ref<string | undefined>('us-east')
const labels = ref<string[]>(['bug'])
const frozenLabels: readonly string[] = Object.freeze(['bug', 'docs'])
const isMulti = ref(false)
const names = new Map([['us-east', 'US East']])
const either = ref<string | string[] | undefined>('us-east')

function onSingleUpdate(value: string | undefined): void {
  region.value = value
}

function onMultiUpdate(value: string[]): void {
  labels.value = value
}

function onEitherUpdate(value: string | string[] | undefined): void {
  either.value = value
}
</script>

<template>
  <!-- Scalar controlled & uncontrolled -->
  <GhostSelect v-model="region" @update:model-value="onSingleUpdate">
    <GhostSelectTrigger aria-label="Region">
      <GhostSelectValue>
        <template #default="{ values, labels: optionLabels }">
          {{ values[0] }}: {{ optionLabels[0] }}
        </template>
        <template #placeholder>Pick region</template>
      </GhostSelectValue>
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption value="us-east">US East</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>

  <GhostSelect default-value="us-east" @update:model-value="onSingleUpdate">
    <GhostSelectTrigger aria-label="Region default">
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption value="us-east">US East</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>

  <!-- Multiple controlled & uncontrolled -->
  <GhostSelect v-model="labels" multiple @update:model-value="onMultiUpdate">
    <GhostSelectTrigger aria-label="Labels">
      <GhostSelectValue>
        <template #default="{ values, labels: selectedLabels }">
          {{ values.length }} ({{ selectedLabels.join(', ') }})
        </template>
      </GhostSelectValue>
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption value="bug">Bug</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>

  <GhostSelect
    multiple
    :model-value="frozenLabels"
    :default-value="['bug']"
    @update:model-value="onMultiUpdate"
  >
    <GhostSelectTrigger aria-label="Frozen labels">
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption value="bug">Bug</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>

  <!-- Wide boolean flag -->
  <GhostSelect
    v-model="either"
    :multiple="isMulti"
    @update:model-value="onEitherUpdate"
  >
    <GhostSelectTrigger aria-label="Either">
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption value="us-east">US East</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>

  <!-- `getLabel` gets one value in both modes; `lazy` is a bare attribute -->
  <GhostSelect v-model="region" :get-label="(id) => names.get(id)">
    <GhostSelectTrigger aria-label="Named region">
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent lazy>
      <GhostSelectOption value="us-east">US East</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>
  <GhostSelect
    v-model="labels"
    multiple
    :get-label="(id) => names.get(id)?.toUpperCase()"
  />

  <!-- Rejected forms -->
  <!-- @vue-expect-error array v-model requires multiple -->
  <GhostSelect v-model="labels" />
  <!-- @vue-expect-error array defaultValue requires multiple -->
  <GhostSelect :default-value="['bug']" />
  <!-- @vue-expect-error multiple rejects scalar defaultValue -->
  <GhostSelect multiple default-value="bug" />
  <!-- @vue-expect-error multiple rejects scalar v-model -->
  <GhostSelect v-model="region" multiple />
  <!-- @vue-expect-error multiple rejects non-string array members -->
  <GhostSelect multiple :default-value="[1, 2]" />
  <!-- @vue-expect-error getLabel returns text -->
  <GhostSelect :get-label="() => 1" />
</template>
