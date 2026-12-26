<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostCodeBlock,
  GhostCodeLines,
  type GhostClipboardState,
  type GhostCodeBlockCopySettledEvent,
  type GhostCodeBlockExposed,
  type GhostCodeLine,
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

function lineText(line: GhostCodeLine): string {
  return `${line.number.toFixed(0)} ${line.index.toFixed(0)} ${line.text}`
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
    wrap
    :messages="{ highlighted: 'Changed' }"
    @copy-settled="onSettled"
  >
    <template #title>app.ts</template>
    <template #actions="{ copy, state }">
      <button type="button" @click="copy">{{ onState(state) }}</button>
    </template>
    <template #copy="{ state }">{{ onState(state) }}</template>
    <GhostCodeLines
      :start-line="40"
      :numbers="false"
      :highlighted-lines="[41] as const"
    >
      <template #line="{ line }">{{ lineText(line) }}</template>
    </GhostCodeLines>
  </GhostCodeBlock>

  <!-- @vue-expect-error highlightedLines is a list of numbers. -->
  <GhostCodeLines highlighted-lines="3-5" />

  <!-- @vue-expect-error code is required. -->
  <GhostCodeBlock title="app.ts" />
</template>
