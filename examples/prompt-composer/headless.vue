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
  last.value = `Sent "${text.trim()}" with ${String(files.length)} files.`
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
        <GhostPromptComposerInput aria-label="Question" />
      </GhostFileUploadDropzone>
      <div class="composer-plain__tools">
        <GhostFileUploadTrigger>Attach</GhostFileUploadTrigger>
        <GhostPromptComposerStop />
        <GhostPromptComposerSubmit />
      </div>
    </GhostPromptComposer>
    <p role="status">{{ last }}</p>
  </div>
</template>

<style scoped>
.composer-plain {
  max-inline-size: 32rem;
}

.composer-plain__form {
  border: 1px solid currentcolor;
  display: grid;
  gap: 0.5rem;
  padding: 0.5rem;
}

.composer-plain__form[data-busy] {
  border-style: dashed;
}

.composer-plain :deep([data-part='input']) {
  box-sizing: border-box;
  font: inherit;
  inline-size: 100%;
}

.composer-plain :deep([data-part='submit'][aria-disabled='true']) {
  opacity: 0.6;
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
