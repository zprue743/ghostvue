<script setup lang="ts">
import {
  defineComponent,
  h,
  onMounted,
  shallowRef,
  watch,
  type PropType,
} from 'vue'

import {
  GhostFileUpload,
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
} from '@ghostvue/themes'
import { GhostIcon } from '@ghostvue/vue'

const files = shallowRef<File[]>([
  new File(
    [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#3b5bdb"/><circle cx="12" cy="12" r="6" fill="#fff"/></svg>',
    ],
    'logo.svg',
    { type: 'image/svg+xml' },
  ),
  new File(['Kickoff on Monday'], 'notes.txt', { type: 'text/plain' }),
])

const FilePreview = defineComponent({
  props: { file: { type: Object as PropType<File>, required: true } },
  setup(props) {
    const url = shallowRef('')

    // In the browser only: the server has nothing to show and never unmounts.
    onMounted(() => {
      watch(
        () => props.file,
        (file, _previous, onCleanup) => {
          url.value = ''
          if (!file.type.startsWith('image/')) return
          const created = URL.createObjectURL(file)
          url.value = created
          // Runs when the file changes and when the item goes away. Until then
          // the browser keeps the whole file in memory.
          onCleanup(() => {
            URL.revokeObjectURL(created)
          })
        },
        { immediate: true },
      )
    })

    return () =>
      url.value
        ? h('img', {
            class: 'preview-files__image',
            src: url.value,
            // The file name stands next to it.
            alt: '',
            // Not every browser shows every format, such as HEIC.
            onError: () => {
              url.value = ''
            },
          })
        : h(GhostIcon, {
            class: 'preview-files__image',
            path: ['M6 3h8l4 4v14H6z', 'M14 3v4h4'],
          })
  },
})
</script>

<template>
  <GhostFileUpload
    v-slot="{ entries }"
    v-model="files"
    class="preview-files"
    name="files"
  >
    <GhostFileUploadTrigger>Choose files</GhostFileUploadTrigger>
    <GhostFileUploadList aria-label="Chosen files">
      <GhostFileUploadItem
        v-for="entry in entries"
        :key="entry.id"
        :file="entry.file"
      >
        <span class="preview-files__name">
          <FilePreview :file="entry.file" />
          {{ entry.file.name }}
        </span>
        <GhostFileUploadItemRemove>Remove</GhostFileUploadItemRemove>
      </GhostFileUploadItem>
    </GhostFileUploadList>
  </GhostFileUpload>
</template>

<style scoped>
.preview-files {
  display: grid;
  gap: var(--ghost-space-stack-md);
  inline-size: min(100%, 28rem);
}

.preview-files__name {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.preview-files :deep(.preview-files__image) {
  block-size: 2.5rem;
  border-radius: var(--ghost-radius-sm);
  inline-size: 2.5rem;
  object-fit: cover;
}
</style>
