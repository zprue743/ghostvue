<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostCheckboxCard,
  GhostCheckboxGroup,
  GhostRadioCard,
  GhostRadioGroup,
  type GhostCheckboxCardExposed,
  type GhostRadioCardExposed,
} from '../src'

import { markUsed } from './mark-used'

type Extra = 'breakfast' | 'parking'

const room = ref<string | undefined>('ocean')
const extras = ref<Extra[]>(['breakfast'])
const radioCard = useTemplateRef<GhostRadioCardExposed>('radioCard')
const checkboxCard = useTemplateRef<GhostCheckboxCardExposed>('checkboxCard')

function readRefs(): void {
  const root: HTMLLabelElement | null | undefined = radioCard.value?.element
  const input: HTMLInputElement | null | undefined =
    checkboxCard.value?.inputElement
  radioCard.value?.focus({ preventScroll: true })
  checkboxCard.value?.blur()
  markUsed(root, input)
}

function keepExtras(next: Extra[]): void {
  extras.value = next
}

markUsed(readRefs)
</script>

<template>
  <GhostRadioGroup v-model="room" name="room">
    <GhostRadioCard ref="radioCard" value="ocean" :disabled="false">
      Ocean suite
      <template #description>King bed</template>
    </GhostRadioCard>
    <!-- @vue-expect-error value is required -->
    <GhostRadioCard>Missing value</GhostRadioCard>
  </GhostRadioGroup>
  <GhostCheckboxGroup
    v-model="extras"
    name="extras"
    @update:model-value="keepExtras"
  >
    <GhostCheckboxCard ref="checkboxCard" value="parking">
      Parking
      <template #description>Covered garage</template>
    </GhostCheckboxCard>
    <!-- @vue-expect-error disabled is a boolean -->
    <GhostCheckboxCard value="breakfast" disabled="yes"
      >Breakfast</GhostCheckboxCard
    >
  </GhostCheckboxGroup>
</template>
