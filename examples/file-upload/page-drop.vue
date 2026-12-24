<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostCheckbox,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostFileUpload,
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
  GhostLink,
} from '@ghostvue/themes'
// The unstyled zone: it wraps a page, so it must not look like a drop panel.
import { GhostFileUploadDropzone } from '@ghostvue/vue'

const notesReady = shallowRef(false)
</script>

<template>
  <GhostFileUpload
    v-slot="{ entries }"
    class="page-drop"
    aria-describedby="page-drop-hint"
  >
    <GhostFileUploadDropzone
      v-slot="{ dragging }"
      :click-to-open="false"
      class="page-drop__page"
    >
      <header class="page-drop__header">
        <div>
          <h2 class="page-drop__title">Release 2.4</h2>
          <p id="page-drop-hint" class="page-drop__hint">
            {{
              dragging
                ? 'Drop to attach to this release.'
                : 'Drop files anywhere on this page, or choose them.'
            }}
          </p>
        </div>
        <GhostFileUploadTrigger>Attach files</GhostFileUploadTrigger>
      </header>

      <p class="page-drop__text">
        Ships on Thursday. Read the
        <GhostLink href="#page-drop-checklist">checklist</GhostLink>
        before you attach the signed build.
      </p>

      <GhostField id="page-drop-checklist" class="page-drop__check">
        <GhostFieldControl v-slot="field">
          <GhostCheckbox v-bind="field" v-model="notesReady" />
        </GhostFieldControl>
        <GhostFieldLabel>Release notes reviewed</GhostFieldLabel>
      </GhostField>

      <GhostFileUploadList aria-label="Attached files">
        <GhostFileUploadItem
          v-for="entry in entries"
          :key="entry.id"
          :file="entry.file"
        >
          <span>{{ entry.file.name }}</span>
          <GhostFileUploadItemRemove>Remove</GhostFileUploadItemRemove>
        </GhostFileUploadItem>
      </GhostFileUploadList>
    </GhostFileUploadDropzone>
  </GhostFileUpload>
</template>

<style scoped>
.page-drop__page {
  border-radius: var(--ghost-radius-lg);
  box-sizing: border-box;
  display: grid;
  gap: var(--ghost-space-stack-md);
  min-block-size: 18rem;
  align-content: start;
  padding: var(--ghost-space-inset-lg);
}

/* An outline keeps the page from shifting, and survives forced colors. */
.page-drop__page[data-state='dragging'] {
  background-color: var(--ghost-surface-muted-bg);
  outline: 2px dashed var(--ghost-border-primary);
  outline-offset: -2px;
}

.page-drop__header {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
  justify-content: space-between;
}

.page-drop__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.page-drop__hint {
  color: var(--ghost-text-muted);
  margin: var(--ghost-space-gap-xs) 0 0;
}

.page-drop__text {
  color: var(--ghost-text-default);
  margin: 0;
}

.page-drop__check {
  align-items: center;
  display: flex;
  flex-direction: row;
  gap: var(--ghost-space-gap-sm);
}
</style>
