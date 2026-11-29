<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostCheckbox,
  GhostCheckboxGroup,
  type GhostCheckboxGroupExposed,
} from '../src'

import { markUsed } from './mark-used'

type Choice = 'a' | 'b'

const selected = ref<Choice[]>(['a'])
const readonlyDefaults: readonly Choice[] = ['b']
const group = useTemplateRef<GhostCheckboxGroupExposed>('group')

function handleUpdate(next: Choice[]): void {
  selected.value = next
}

function focusGroup(): void {
  group.value?.focus({ preventScroll: true })
}

markUsed(focusGroup)
</script>

<template>
  <GhostCheckboxGroup
    ref="group"
    v-model="selected"
    :default-value="readonlyDefaults"
    name="choices"
    @update:model-value="handleUpdate"
  >
    <legend>Choices</legend>
    <label>
      <GhostCheckbox value="a" />
      Option A
    </label>
    <label>
      <GhostCheckbox value="b" />
      Option B
    </label>
  </GhostCheckboxGroup>
</template>
