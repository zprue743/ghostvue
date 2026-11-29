<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '../src'

import { markUsed } from './mark-used'

/*
 * Template inference for the generic root (spec "Type inference"). Single
 * cases are the regression fixture for existing consumers; each
 * `@vue-expect-error` is a form the spec rejects.
 */
const region = ref<string | undefined>()
const labels = ref<string[]>(['bug'])
const frozen: readonly string[] = Object.freeze(['bug'])
const isMulti = ref<boolean>(false)

function onSingle(next: string | undefined): void {
  region.value = next
}

function onMultiple(next: string[]): void {
  labels.value = next
}

function onWide(next: string | string[] | undefined): void {
  markUsed(next)
}

markUsed(onSingle, onMultiple, onWide)
</script>

<template>
  <GhostSelect v-model="region" name="region" @update:model-value="onSingle">
    <GhostSelectTrigger aria-label="Region">
      <GhostSelectValue v-slot="{ values, labels: names }">
        {{ values.join() }} {{ names.join() }}
      </GhostSelectValue>
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption value="us-east">US East</GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>

  <GhostSelect default-value="us-east" @update:model-value="onSingle" />

  <GhostSelect
    v-model="labels"
    multiple
    name="labels"
    @update:model-value="onMultiple"
  />

  <GhostSelect
    multiple
    :default-value="['bug']"
    @update:model-value="onMultiple"
  />

  <GhostSelect multiple :model-value="frozen" />

  <GhostSelect :multiple="isMulti" @update:model-value="onWide" />

  <!-- @vue-expect-error An array model needs `multiple`. -->
  <GhostSelect v-model="labels" />

  <!-- @vue-expect-error An array default needs `multiple`. -->
  <GhostSelect :default-value="['bug']" />

  <!-- @vue-expect-error A multiple default is an array. -->
  <GhostSelect multiple default-value="bug" />

  <!-- @vue-expect-error A scalar model cannot bind a multiple root. -->
  <GhostSelect v-model="region" multiple />

  <!-- @vue-expect-error Members are strings. -->
  <GhostSelect multiple :default-value="[1, 2]" />

  <!-- @vue-expect-error A multiple root never emits a scalar. -->
  <GhostSelect multiple @update:model-value="onSingle" />
</template>
