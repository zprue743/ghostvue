<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostContextMenu,
  GhostContextMenuContent,
  GhostContextMenuItem,
  GhostContextMenuTrigger,
  GhostListbox,
  GhostListboxGroup,
  GhostListboxLabel,
  GhostListboxOption,
  type GhostListboxExposed,
} from '../src/components'

/*
 * The themed GhostListbox keeps the headless `multiple` inference: a scalar
 * model by default, `string[]` with `multiple`, and the exposed handle.
 */
const message = ref<string | undefined>('m1')
const messages = ref<string[]>(['m1'])
const listbox = useTemplateRef<GhostListboxExposed>('listbox')

function onSingle(value: string | undefined): void {
  message.value = value
}
function onMultiple(value: string[]): void {
  messages.value = value
}
function focusFirst(): boolean {
  return listbox.value?.focusOption('m1') ?? false
}
</script>

<template>
  <GhostContextMenu>
    <GhostContextMenuTrigger as="div" focus-target="descendant">
      <GhostListbox
        ref="listbox"
        v-model="message"
        aria-label="Inbox"
        selection-follows-focus
        @update:model-value="onSingle"
      >
        <GhostListboxGroup>
          <GhostListboxLabel>Today</GhostListboxLabel>
          <GhostListboxOption value="m1" text-value="Billing">
            <template #default="{ selected, active }">
              {{ selected }} {{ active }}
            </template>
          </GhostListboxOption>
        </GhostListboxGroup>
      </GhostListbox>
    </GhostContextMenuTrigger>
    <GhostContextMenuContent>
      <GhostContextMenuItem @select="focusFirst">Open</GhostContextMenuItem>
    </GhostContextMenuContent>
  </GhostContextMenu>

  <GhostListbox
    v-model="messages"
    multiple
    selection-behavior="replace"
    aria-label="Multiple"
    @update:model-value="onMultiple"
  />

  <!-- @vue-expect-error a string[] model needs multiple. -->
  <GhostListbox v-model="messages" aria-label="Wrong shape" />
</template>
