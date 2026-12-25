<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostCopyButton,
  type GhostClipboardState,
  type GhostCopyButtonCopySettledEvent,
  type GhostCopyButtonExposed,
  type GhostCopyButtonMessages,
} from '../src'

import { markUsed } from './mark-used'

const button = useTemplateRef<GhostCopyButtonExposed>('button')
const messages: Partial<GhostCopyButtonMessages> = { copied: 'Link copied' }

function onSettled(event: GhostCopyButtonCopySettledEvent): void {
  const text: string = event.text
  const ok: boolean = event.ok
  markUsed([text, ok])
}

function onState(state: GhostClipboardState): string {
  return state
}

async function copyAgain(): Promise<boolean> {
  button.value?.focus({ preventScroll: true })
  return (await button.value?.copy()) ?? false
}

function later(): Promise<string> {
  return Promise.resolve('a')
}

markUsed(copyAgain)
</script>

<template>
  <GhostCopyButton
    ref="button"
    text="a"
    :copied-duration="0"
    :messages="messages"
    aria-label="Copy link"
    disabled
    @copy-settled="onSettled"
    @click="markUsed($event)"
  >
    <template #default="{ state }">{{ onState(state) }}</template>
  </GhostCopyButton>
  <GhostCopyButton :text="() => 'a'" />

  <!-- @vue-expect-error text is required. -->
  <GhostCopyButton />
  <!-- @vue-expect-error text cannot be a number. -->
  <GhostCopyButton :text="42" />
  <!-- @vue-expect-error text cannot be asynchronous. -->
  <GhostCopyButton :text="later" />
</template>
