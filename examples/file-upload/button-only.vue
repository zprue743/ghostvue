<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'

import {
  GhostFileUpload,
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
} from '@ghostvue/vue'

const removeButtons = useTemplateRef<{ focus: () => void }[]>('removeButtons')

// The trigger turns itself off with a file, so focus moves to Remove.
async function onFiles(files: File[]): Promise<void> {
  if (files.length === 0) return
  await nextTick()
  removeButtons.value?.[0]?.focus()
}
</script>

<template>
  <!-- maxFiles: 1 turns native `multiple` off; a second file is rejected until the first is removed. -->
  <GhostFileUpload
    v-slot="{ entries, remaining }"
    accept="image/*"
    :max-files="1"
    @update:model-value="onFiles"
  >
    <GhostFileUploadTrigger :disabled="remaining === 0">
      Choose avatar
    </GhostFileUploadTrigger>
    <GhostFileUploadList aria-label="Avatar">
      <GhostFileUploadItem
        v-for="entry in entries"
        :key="entry.id"
        :file="entry.file"
      >
        <span>{{ entry.file.name }}</span>
        {{ ' ' }}
        <GhostFileUploadItemRemove ref="removeButtons"
          >Remove</GhostFileUploadItemRemove
        >
      </GhostFileUploadItem>
    </GhostFileUploadList>
  </GhostFileUpload>
</template>
