<script setup lang="ts">
import { ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerStop,
  GhostPromptComposerSubmit,
  type GhostFileUploadRejection,
  type GhostPromptComposerDraft,
  type GhostPromptComposerExposed,
  type GhostPromptComposerInputExposed,
  type GhostPromptComposerInputProps,
  type GhostPromptComposerMessages,
  type GhostPromptComposerProps,
  type GhostPromptComposerSlotProps,
  type GhostPromptComposerStopExposed,
  type GhostPromptComposerStopProps,
  type GhostPromptComposerSubmitExposed,
  type GhostPromptComposerSubmitProps,
} from '../src'

import { markUsed } from './mark-used'

const composer = useTemplateRef<GhostPromptComposerExposed>('composer')
const input = useTemplateRef<GhostPromptComposerInputExposed>('input')
const submit = useTemplateRef<GhostPromptComposerSubmitExposed>('submit')
const stop = useTemplateRef<GhostPromptComposerStopExposed>('stop')
const draft = ref('')
const files = shallowRef<File[]>([])

const messages: Partial<GhostPromptComposerMessages> = {
  send: 'Ask',
  removeLabel: (file) => `Remove ${file.name}`,
}

function send({ text, files: sent }: GhostPromptComposerDraft): void {
  markUsed([text.length, sent[0]?.name])
}

function reject(rejections: GhostFileUploadRejection[]): void {
  markUsed(rejections.map(({ reason }) => reason))
}

function use({ canSend, remaining }: GhostPromptComposerSlotProps): boolean {
  return canSend && remaining !== 0
}

const inputProps: GhostPromptComposerInputProps = { rows: 2, maxRows: 12 }
const submitProps: GhostPromptComposerSubmitProps = { title: 'Send' }
const stopProps: GhostPromptComposerStopProps = { title: 'Stop' }
// @ts-expect-error a draft is text, not a list of parts
const badModel: GhostPromptComposerProps = { modelValue: ['text'] }
// @ts-expect-error the shared name `loading` is not used here
const badBusy: GhostPromptComposerProps = { loading: true }

markUsed([composer, input, submit, stop, inputProps, submitProps, stopProps])
markUsed([badModel, badBusy])
</script>

<template>
  <GhostPromptComposer
    ref="composer"
    v-slot="slot"
    v-model="draft"
    v-model:files="files"
    aria-label="Chat"
    attachments
    accept="image/*"
    :max-files="3"
    :validate="(file: File) => (file.size === 0 ? 'empty' : null)"
    :busy="false"
    :submit-disabled="false"
    :messages="messages"
    @send="send"
    @stop="() => markUsed([])"
    @reject="reject"
    @submit="(event: Event) => markUsed([event])"
  >
    {{ use(slot) }} {{ slot.entries.length }}
    <button type="button" @click="slot.openPicker">Upload</button>
    <GhostPromptComposerInput
      ref="input"
      v-bind="inputProps"
      aria-label="Message"
      placeholder="Ask"
      enterkeyhint="send"
      @paste="(event: ClipboardEvent) => markUsed([event])"
    />
    <GhostPromptComposerStop ref="stop" aria-label="Stop reply" />
    <GhostPromptComposerSubmit ref="submit" aria-describedby="why" />
  </GhostPromptComposer>
</template>
