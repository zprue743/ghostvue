<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostFileUpload,
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
  type GhostFileUploadSlotProps,
} from '@ghostvue/themes'

const folder = useTemplateRef<HTMLInputElement>('folder')

function onChange(
  event: Event,
  addFiles: GhostFileUploadSlotProps['addFiles'],
): void {
  if (!(event.target instanceof HTMLInputElement)) return
  const files = Array.from(event.target.files ?? [])
  // Emptied, so that choosing the same files again is a change too.
  event.target.value = ''
  addFiles(files)
}
</script>

<template>
  <GhostFileUpload
    v-slot="{ entries, addFiles }"
    class="folder-files"
    name="files"
  >
    <div class="folder-files__actions">
      <GhostFileUploadTrigger>Choose files</GhostFileUploadTrigger>
      <GhostButton variant="outline" tone="neutral" @click="folder?.click()">
        Choose a folder
      </GhostButton>
    </div>
    <!-- No name, so the form submits only what the upload holds. -->
    <input
      ref="folder"
      hidden
      type="file"
      webkitdirectory
      multiple
      @change="onChange($event, addFiles)"
    />
    <GhostFileUploadList aria-label="Chosen files">
      <GhostFileUploadItem
        v-for="entry in entries"
        :key="entry.id"
        :file="entry.file"
      >
        <span>{{ entry.file.webkitRelativePath || entry.file.name }}</span>
        <GhostFileUploadItemRemove>Remove</GhostFileUploadItemRemove>
      </GhostFileUploadItem>
    </GhostFileUploadList>
  </GhostFileUpload>
</template>

<style scoped>
.folder-files {
  display: grid;
  gap: var(--ghost-space-stack-md);
  inline-size: min(100%, 28rem);
}

.folder-files__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
