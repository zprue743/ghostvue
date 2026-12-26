<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostAlertDialog,
  GhostDialogTrigger,
  type GhostAlertDialogMessages,
} from '../src'

import { markUsed } from './mark-used'

const open = ref(false)
const messages: Partial<GhostAlertDialogMessages> = {
  failed: (error: unknown) => String(error),
}
// @ts-expect-error there is no such text: the confirm button has its own prop.
messages.confirm = 'OK'

async function remove(): Promise<number> {
  return Promise.resolve(1)
}

function onOpen(next: boolean): void {
  markUsed(next)
}
</script>

<template>
  <GhostAlertDialog
    id="dialog"
    v-model:open="open"
    title="Delete?"
    description="It is gone after that."
    confirm-label="Delete"
    :action="remove"
    :confirm-disabled="false"
    :return-focus="() => null"
    :messages="messages"
    portal-to="#portal"
    data-testid="dialog"
    @cancel="() => markUsed('cancel')"
    @update:open="onOpen"
  >
    <template #trigger="{ open: isOpen }">
      <GhostDialogTrigger>{{ isOpen ? 'Opened' : 'Open' }}</GhostDialogTrigger>
    </template>
    <template #default="{ pending }">
      {{ pending ? 'Working' : 'Ready' }}
    </template>
  </GhostAlertDialog>

  <!-- @vue-expect-error confirmLabel is required: there is no "OK" default. -->
  <GhostAlertDialog title="Delete?" description="Gone." :action="remove" />
</template>
