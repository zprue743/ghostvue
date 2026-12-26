<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
  type GhostTreeSelectItem,
} from '@ghostvue/themes'

interface Folder extends GhostTreeSelectItem {
  files: number
  children?: readonly Folder[]
}

// "Drafts" exists twice, so the value is the path.
const folders: Folder[] = [
  {
    value: 'marketing',
    label: 'Marketing',
    files: 2,
    children: [
      { value: 'marketing/drafts', label: 'Drafts', files: 14 },
      { value: 'marketing/published', label: 'Published', files: 38 },
    ],
  },
  {
    value: 'legal',
    label: 'Legal',
    files: 0,
    children: [
      { value: 'legal/drafts', label: 'Drafts', files: 5 },
      { value: 'legal/contracts', label: 'Contracts', files: 21 },
    ],
  },
]
const folder = ref('legal/drafts')
</script>

<template>
  <GhostDialog>
    <GhostDialogTrigger :as="GhostButton">Move file</GhostDialogTrigger>
    <GhostDialogOverlay />
    <GhostDialogContent class="move">
      <GhostDialogTitle>Move file</GhostDialogTitle>
      <GhostTreeSelect v-model="folder" :items="folders">
        <template #default>
          <GhostTreeSelectTrigger aria-label="Folder" block>
            <GhostTreeSelectValue />
          </GhostTreeSelectTrigger>
          <GhostTreeSelectContent />
        </template>
        <template #value="{ path }">
          {{ path.map((item) => item.label).join(' / ') }}
        </template>
        <template #item="{ item }">
          <span class="folder">
            {{ item.label }}
            <small>
              {{ item.files === 1 ? '1 file' : `${String(item.files)} files` }}
            </small>
          </span>
        </template>
      </GhostTreeSelect>
      <GhostDialogClose :as="GhostButton">Move</GhostDialogClose>
    </GhostDialogContent>
  </GhostDialog>
</template>

<style scoped>
.move {
  display: grid;
  gap: var(--ghost-space-stack-sm);
}

.folder {
  align-items: baseline;
  display: flex;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}
</style>
