<script setup lang="ts">
import { ref, shallowRef } from 'vue'

import {
  GhostFileUploadDropzone,
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerStop,
  GhostPromptComposerSubmit,
  type GhostPromptComposerDraft,
} from '@ghostvue/vue'

const draft = ref('')
const files = shallowRef<File[]>([])
const replying = ref(false)
const last = ref('Nothing sent yet.')

function send({ text, files }: GhostPromptComposerDraft): void {
  const count = files.length
  const attachments = count === 1 ? '1 file' : `${String(count)} files`
  last.value = `Sent "${text.trim()}" with ${attachments}.`
  replying.value = true
}
</script>

<template>
  <div class="composer-plain">
    <GhostPromptComposer
      v-slot="{ entries }"
      v-model="draft"
      v-model:files="files"
      class="composer-plain__form"
      attachments
      :busy="replying"
      :messages="{ send: 'Ask' }"
      @send="send"
      @stop="replying = false"
    >
      <GhostFileUploadDropzone :click-to-open="false">
        <GhostFileUploadList aria-label="Attachments">
          <GhostFileUploadItem
            v-for="entry in entries"
            :key="entry.id"
            :file="entry.file"
          >
            {{ entry.file.name }}
            <GhostFileUploadItemRemove>Remove</GhostFileUploadItemRemove>
          </GhostFileUploadItem>
        </GhostFileUploadList>
        <GhostPromptComposerInput
          aria-label="Question"
          dir="auto"
          placeholder="Ask a question"
        />
      </GhostFileUploadDropzone>
      <div class="composer-plain__tools">
        <GhostFileUploadTrigger>Attach</GhostFileUploadTrigger>
        <GhostPromptComposerStop />
        <GhostPromptComposerSubmit />
      </div>
    </GhostPromptComposer>
    <p role="status">
      <bdi>{{ last }}</bdi>
    </p>
  </div>
</template>

<style scoped>
.composer-plain {
  max-inline-size: 32rem;
  overflow-wrap: anywhere;
}

.composer-plain__form {
  border: 1px solid currentcolor;
  border-radius: 0.75rem;
  display: grid;
  gap: 0.5rem;
  grid-template-columns: minmax(0, 1fr);
  padding: 0.5rem;
}

.composer-plain__form[data-busy] {
  border-style: dashed;
}

.composer-plain__form :deep([data-part='list']) {
  list-style: none;
  margin: 0;
  padding: 0;
}

.composer-plain__form :deep([data-part='item']) {
  align-items: center;
  display: flex;
  gap: 0.5rem;
  justify-content: space-between;
  padding-inline-start: 0.625rem;
}

.composer-plain__form :deep([data-part='input']) {
  background: transparent;
  border: 0;
  box-sizing: border-box;
  color: inherit;
  display: block;
  font: inherit;
  font-size: 1rem;
  inline-size: 100%;
  min-block-size: 3rem;
  padding: 0.625rem;
  resize: vertical;
}

.composer-plain__form :deep([data-part='input']::placeholder) {
  color: var(--ghost-text-muted, GrayText);
  opacity: 1;
}

.composer-plain__form :deep(button) {
  background: transparent;
  border: 1px solid currentcolor;
  border-radius: 0.375rem;
  color: inherit;
  flex-shrink: 0;
  font: inherit;
  min-block-size: 44px;
  min-inline-size: 44px;
  padding-inline: 0.625rem;
}

.composer-plain__form :deep([data-part='submit'][aria-disabled='true']) {
  border-style: dashed;
  color: var(--ghost-text-muted, GrayText);
}

.composer-plain__form :deep(:focus-visible) {
  outline: 2px solid currentcolor;
  outline-offset: 2px;
}

.composer-plain__tools {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.composer-plain__tools > :first-child {
  margin-inline-end: auto;
}
</style>
