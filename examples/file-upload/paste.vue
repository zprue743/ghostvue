<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostField,
  GhostFileUpload,
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
  GhostTextarea,
  type GhostFileUploadExposed,
} from '@ghostvue/themes'

const upload = useTemplateRef<GhostFileUploadExposed>('upload')

function onPaste(event: ClipboardEvent): void {
  const data = event.clipboardData
  // Spreadsheets and word processors copy text together with a picture of it.
  // That text belongs in the field, so only a paste without text adds files.
  if (!data?.files.length || data.types.includes('text/plain')) return
  event.preventDefault()
  upload.value?.addFiles(data.files)
}
</script>

<template>
  <form
    class="paste-files"
    aria-label="Reply to ticket"
    @paste="onPaste"
    @submit.prevent
  >
    <GhostField v-slot="{ control }" label="Reply">
      <GhostTextarea v-bind="control" :rows="3" />
    </GhostField>
    <GhostFileUpload
      ref="upload"
      v-slot="{ entries, rejections }"
      accept="image/*"
      name="screenshots"
      aria-describedby="paste-files-hint"
    >
      <GhostFileUploadTrigger>Add screenshots</GhostFileUploadTrigger>
      <p id="paste-files-hint" class="paste-files__hint">
        You can also paste a picture anywhere in this form.
      </p>
      <p v-for="{ file, message } in rejections" :key="file.name">
        {{ message }}
      </p>
      <GhostFileUploadList aria-label="Screenshots">
        <GhostFileUploadItem
          v-for="entry in entries"
          :key="entry.id"
          :file="entry.file"
        >
          <span>{{ entry.file.name }}</span>
          <GhostFileUploadItemRemove>Remove</GhostFileUploadItemRemove>
        </GhostFileUploadItem>
      </GhostFileUploadList>
    </GhostFileUpload>
  </form>
</template>

<style scoped>
.paste-files {
  display: grid;
  gap: var(--ghost-space-stack-md);
  inline-size: min(100%, 28rem);
}

.paste-files__hint {
  color: var(--ghost-text-muted);
  margin: 0;
}
</style>
