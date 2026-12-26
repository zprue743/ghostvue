<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostPinInput,
  useGhostPinInput,
  type GhostPinInputCell,
  type GhostPinInputExposed,
} from '../src'

import { markUsed } from './mark-used'

const code = ref('')
const field = useTemplateRef<GhostPinInputExposed>('field')

function readCell(cell: GhostPinInputCell): string {
  return cell.active ? '_' : cell.character
}

function restart(value: string): number {
  field.value?.clear()
  return value.length
}

const own = useGhostPinInput({
  length: () => 4,
  characters: 'alphanumeric',
  onComplete: (value: string) => {
    code.value = value
  },
})
const count: number = own.cells.value.length

markUsed(count, own.clear)
</script>

<template>
  <GhostPinInput
    id="code"
    ref="field"
    v-model="code"
    class="code"
    name="code"
    :length="8"
    characters="alphanumeric"
    autocomplete="off"
    mask
    @complete="restart"
  >
    <template #cell="cell">{{ readCell(cell) }}</template>
  </GhostPinInput>
  <span v-bind="own.rootProps.value">
    <input v-bind="own.inputProps.value" />
  </span>
  <!-- @vue-expect-error only two character sets exist -->
  <GhostPinInput characters="hex" />
</template>
