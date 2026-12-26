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

const camera = useTemplateRef<HTMLInputElement>('camera')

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
    class="camera-files"
    accept="image/*"
    name="photos"
  >
    <div class="camera-files__actions">
      <GhostFileUploadTrigger>Choose photos</GhostFileUploadTrigger>
      <GhostButton variant="outline" tone="neutral" @click="camera?.click()">
        Take a photo
      </GhostButton>
    </div>
    <!-- No name, so the form submits only what the upload holds. -->
    <input
      ref="camera"
      hidden
      type="file"
      accept="image/*"
      capture="environment"
      @change="onChange($event, addFiles)"
    />
    <GhostFileUploadList aria-label="Photos">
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
</template>

<style scoped>
.camera-files {
  display: grid;
  gap: var(--ghost-space-stack-md);
  inline-size: min(100%, 28rem);
}

.camera-files__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
