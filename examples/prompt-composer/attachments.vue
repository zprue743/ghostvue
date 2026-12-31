<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  ref,
  shallowReactive,
  shallowRef,
  useId,
  watch,
} from 'vue'

import {
  GhostButton,
  GhostFileUploadDropzone,
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerSubmit,
  type GhostPromptComposerDraft,
} from '@ghostvue/themes'

type UploadState = 'uploading' | 'done' | 'failed'

const waitingId = useId()

const files = shallowRef<File[]>([])
const uploads = shallowReactive(new Map<File, UploadState>())
const timers = new Map<File, ReturnType<typeof setTimeout>>()
const sent = ref<{ text: string; names: string[] }[]>([])

/** The second upload fails once, so you can see Retry. */
let started = 0

function upload(file: File): void {
  started += 1
  const result = started === 2 ? 'failed' : 'done'
  uploads.set(file, 'uploading')
  timers.set(
    file,
    setTimeout(() => {
      uploads.set(file, result)
    }, 600),
  )
}

// The draft says which uploads are needed: a new file starts one, and a file
// that was removed cancels its own.
watch(files, (current) => {
  for (const file of current) {
    if (!uploads.has(file)) upload(file)
  }
  for (const file of uploads.keys()) {
    if (current.includes(file)) continue
    clearTimeout(timers.get(file))
    timers.delete(file)
    uploads.delete(file)
  }
})

onBeforeUnmount(() => {
  for (const timer of timers.values()) clearTimeout(timer)
})

const waiting = computed(() => {
  const states = [...uploads.values()]
  if (states.includes('failed')) return 'Retry or remove the failed file.'
  if (states.includes('uploading')) return 'Waiting for the upload.'
  return ''
})

function send(draft: GhostPromptComposerDraft): void {
  sent.value.push({
    text: draft.text.trim(),
    names: draft.files.map((file) => file.name),
  })
}
</script>

<template>
  <div
    class="composer-files"
    style="
      display: grid;
      gap: var(--ghost-space-gap-md);
      max-inline-size: 36rem;
      grid-template-columns: minmax(0, 1fr);
      font-size: var(--ghost-type-size-sm);
    "
  >
    <ol v-if="sent.length" class="composer-files__sent" aria-label="Sent">
      <li v-for="(message, index) in sent" :key="index">
        <bdi v-if="message.text">{{ message.text }}</bdi>
        <span v-for="name in message.names" :key="name" dir="auto">{{
          name
        }}</span>
      </li>
    </ol>
    <GhostPromptComposer
      v-slot="{ entries, rejections }"
      v-model:files="files"
      attachments
      accept="image/*,.pdf,.txt"
      :max-files="4"
      :max-file-size="5_000_000"
      :submit-disabled="waiting !== ''"
      @send="send"
    >
      <GhostFileUploadDropzone
        :click-to-open="false"
        class="composer-files__drop"
      >
        <GhostFileUploadList aria-label="Attachments">
          <GhostFileUploadItem
            v-for="entry in entries"
            :key="entry.id"
            :file="entry.file"
          >
            <!-- Keep each file and its outcome together beside the actions. -->
            <div
              style="
                display: grid;
                flex: 1 1 min-content;
                min-inline-size: 0;
                overflow-wrap: anywhere;
              "
            >
              <span dir="auto">{{ entry.file.name }}</span>
              <span
                v-if="uploads.get(entry.file) === 'uploading'"
                class="composer-files__note"
              >
                <bdi>Uploading…</bdi>
              </span>
              <strong v-else-if="uploads.get(entry.file) === 'failed'"
                >Upload failed</strong
              >
            </div>
            <GhostButton
              v-if="uploads.get(entry.file) === 'failed'"
              size="sm"
              variant="outline"
              tone="neutral"
              :aria-label="`Retry ${entry.file.name}`"
              @click="upload(entry.file)"
            >
              Retry
            </GhostButton>
            <GhostFileUploadItemRemove>
              <span aria-hidden="true">×</span>
            </GhostFileUploadItemRemove>
          </GhostFileUploadItem>
        </GhostFileUploadList>
        <GhostPromptComposerInput
          aria-label="Message"
          placeholder="Ask, or paste a screenshot"
          enterkeyhint="send"
        />
      </GhostFileUploadDropzone>
      <ul v-if="rejections.length" class="composer-files__errors">
        <li v-for="(rejection, index) in rejections" :key="index">
          <bdi>{{ rejection.message }}</bdi>
        </li>
      </ul>
      <div
        class="composer-files__tools"
        style="
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: var(--ghost-space-gap-sm);
          justify-content: space-between;
        "
      >
        <GhostFileUploadTrigger>
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path
              d="m20 11-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8L14 6"
            />
          </svg>
          Attach
        </GhostFileUploadTrigger>
        <span :id="waitingId" class="composer-files__waiting" role="status">
          <bdi v-if="waiting">{{ waiting }}</bdi>
        </span>
        <GhostPromptComposerSubmit :aria-describedby="waitingId" />
      </div>
    </GhostPromptComposer>
  </div>
</template>

<style scoped>
.composer-files {
  container: composer-files / inline-size;
}

.composer-files__sent,
.composer-files__errors {
  display: grid;
  overflow-wrap: anywhere;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.composer-files__sent > li,
.composer-files__errors > li {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  margin: 0;
}

.composer-files__sent span,
.composer-files__note,
.composer-files__waiting {
  color: var(--ghost-text-muted);
}

.composer-files__drop strong,
.composer-files__errors {
  color: var(--ghost-text-danger);
  font-weight: var(--ghost-type-weight-medium);
}

/* Pushes Send to the inline end, also when it wraps onto its own line. */
.composer-files__waiting {
  flex: 1 1 8rem;
  text-align: end;
}

@container composer-files (inline-size < 24rem) {
  .composer-files__waiting:not(:empty) {
    flex-basis: 100%;
    order: 1;
    text-align: start;
  }

  .composer-files__waiting:empty {
    flex-basis: 0;
  }
}
</style>
