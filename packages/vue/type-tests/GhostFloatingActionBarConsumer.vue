<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostFloatingActionBar,
  type GhostFloatingActionBarExposed,
  type GhostFloatingActionBarMessages,
} from '../src'

import { markUsed } from './mark-used'

const bar = useTemplateRef<GhostFloatingActionBarExposed>('bar')
const messages: Partial<GhostFloatingActionBarMessages> = {
  opened: (label) => label.toUpperCase(),
}
// @ts-expect-error there is no text for closing.
messages.closed = 'Gone'

function focusBar(): void {
  bar.value?.focus({ preventScroll: true })
  markUsed(bar.value?.element?.offsetHeight)
}
</script>

<template>
  <GhostFloatingActionBar
    id="bar"
    ref="bar"
    :open="true"
    label="File actions"
    :return-focus="() => null"
    :messages="messages"
    data-testid="bar"
  >
    <template #summary>3 selected</template>
    <button @click="focusBar">Archive</button>
  </GhostFloatingActionBar>

  <!-- @vue-expect-error label is required: it names the toolbar. -->
  <GhostFloatingActionBar :open="true" />
</template>
