<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostCodeBlock,
  type GhostClipboardState,
  type GhostCodeBlockCopySettledEvent,
  type GhostCodeBlockExposed,
} from '../src'

import { markUsed } from './mark-used'

const expanded = ref(false)
const block = useTemplateRef<GhostCodeBlockExposed>('block')

function onSettled(event: GhostCodeBlockCopySettledEvent): void {
  markUsed(event.ok)
}

function onState(state: GhostClipboardState): string {
  return state
}

function copyAgain(): void {
  void block.value?.copy()
}

markUsed(copyAgain)
</script>

<template>
  <GhostCodeBlock
    ref="block"
    v-model:expanded="expanded"
    code="const a = 1"
    title="app.ts"
    language="ts"
    :fold-lines="8"
    @copy-settled="onSettled"
  >
    <template #title>app.ts</template>
    <template #actions="{ copy, state }">
      <button type="button" @click="copy">{{ onState(state) }}</button>
    </template>
    <template #copy="{ state }">{{ onState(state) }}</template>
  </GhostCodeBlock>

  <!-- @vue-expect-error code is required. -->
  <GhostCodeBlock title="app.ts" />
</template>
