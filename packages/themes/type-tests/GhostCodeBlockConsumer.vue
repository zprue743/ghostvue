<script setup lang="ts">
import { ref } from 'vue'

import type { GhostClipboardState, GhostCodeBlockProps } from '@ghostvue/vue'

import {
  GhostCodeBlock,
  GhostCodeLines,
  type GhostCodeBlockCopySettledEvent,
} from '../src/components'

/*
 * Themed and headless GhostCodeBlock share props: the headless props type is
 * assignable to the themed component's props and back, and slot props keep
 * their types.
 */
type ThemedProps = InstanceType<typeof GhostCodeBlock>['$props']

const headless: GhostCodeBlockProps = {
  code: 'x',
  title: 'a.ts',
  foldLines: 4,
  messages: { copy: 'Copy' },
}
const themed: ThemedProps = headless

function toHeadless(props: ThemedProps): GhostCodeBlockProps {
  return props
}

const expanded = ref<boolean | undefined>(undefined)

function onSettled(event: GhostCodeBlockCopySettledEvent): boolean {
  return toHeadless(themed).code === event.text && event.ok
}

function label(state: GhostClipboardState): string {
  return state
}
</script>

<template>
  <GhostCodeBlock
    v-model:expanded="expanded"
    code="x"
    :fold-lines="2"
    wrap
    @copy-settled="onSettled"
  >
    <template #copy="{ state }">{{ label(state) }}</template>
    <template #actions="{ copy, state }">
      <button type="button" @click="copy">{{ label(state) }}</button>
    </template>
    <GhostCodeLines :start-line="2" :highlighted-lines="[2]">
      <template #line="{ line }">{{ line.text }}</template>
    </GhostCodeLines>
  </GhostCodeBlock>

  <!-- @vue-expect-error code is required. -->
  <GhostCodeBlock title="a.ts" />
</template>
