<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  reactive,
  shallowRef,
  watch,
} from 'vue'

import {
  GhostButton,
  GhostFileUpload,
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
  GhostIcon,
  GhostProgress,
} from '@ghostvue/themes'

interface Upload {
  status: 'waiting' | 'uploading' | 'done' | 'failed' | 'canceled'
  percent: number
  /** Belongs to one try. A retry gets a new one. */
  stop?: AbortController
}

const MAX_PARALLEL = 2

const files = shallowRef<File[]>([
  new File(['logo'], 'logo.svg', { type: 'image/svg+xml' }),
  new File(['report'], 'report.pdf', { type: 'application/pdf' }),
  new File(['photo'], 'photo.png', { type: 'image/png' }),
])
const earlier: Upload['status'][] = ['done', 'failed', 'canceled']
const uploads = reactive(
  new Map<File, Upload>(
    files.value.map((file, index) => [
      file,
      { status: earlier[index] ?? 'waiting', percent: 0 },
    ]),
  ),
)

/**
 * Stands in for your request. It takes two seconds and fails when the browser is
 * offline. It has no way to stop, so it keeps reporting after a cancel, and the
 * queue has to ignore that. A real request also ends when `signal` aborts.
 */
function send(
  _file: File,
  _signal: AbortSignal,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let percent = 0
    const timer = setInterval(() => {
      percent += 10
      onProgress(percent)
      if (percent < 100) return
      clearInterval(timer)
      if (navigator.onLine) resolve()
      else reject(new Error('Offline'))
    }, 200)
  })
}

async function start(file: File, upload: Upload): Promise<void> {
  const stop = new AbortController()
  Object.assign(upload, { status: 'uploading', percent: 0, stop })
  let status: Upload['status'] = 'done'
  try {
    await send(file, stop.signal, (percent) => {
      if (!stop.signal.aborted) upload.percent = percent
    })
  } catch {
    status = 'failed'
  }
  // Canceled, removed or tried again since: this answer is about an old try.
  if (stop.signal.aborted) return

  const focused = document.activeElement
  const item = focused?.closest('li')
  upload.status = status
  startNext()
  await nextTick()
  // Cancel goes away when its file is done. If it had the focus, Remove gets it.
  if (focused && !focused.isConnected) {
    item?.querySelector<HTMLElement>('[data-part="item-remove"]')?.focus()
  }
}

function startNext(): void {
  const all = [...uploads]
  let running = all.filter(([, { status }]) => status === 'uploading').length
  for (const [file, upload] of all) {
    if (running >= MAX_PARALLEL) return
    if (upload.status !== 'waiting') continue
    running += 1
    void start(file, upload)
  }
}

function uploadOf(file: File): Upload {
  return uploads.get(file) ?? { status: 'waiting', percent: 0 }
}

function canCancel(file: File): boolean {
  return ['waiting', 'uploading'].includes(uploadOf(file).status)
}

function cancelOrRetry(file: File): void {
  const upload = uploadOf(file)
  if (canCancel(file)) {
    upload.stop?.abort()
    upload.status = 'canceled'
  } else {
    upload.status = 'waiting'
  }
  startNext()
}

watch(files, (list) => {
  for (const [file, upload] of [...uploads]) {
    if (list.includes(file)) continue
    upload.stop?.abort()
    uploads.delete(file)
  }
  for (const file of list) {
    if (!uploads.has(file)) uploads.set(file, { status: 'waiting', percent: 0 })
  }
  startNext()
})

onBeforeUnmount(() => {
  for (const upload of uploads.values()) upload.stop?.abort()
})

const summary = computed(() => {
  const all = [...uploads]
  const done = all.filter(([, { status }]) => status === 'done').length
  const failed = all.filter(([, { status }]) => status === 'failed')
  const names = failed.map(([file]) => file.name).join(', ')
  return `${String(done)} of ${String(all.length)} files uploaded.${names && ` Failed: ${names}.`}`
})

/** The edge and the words of a status get the color of its tone. */
const tones: Partial<Record<Upload['status'], string>> = {
  done: 'success',
  failed: 'danger',
}

const icons: Record<Upload['status'], string[]> = {
  waiting: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0 -18', 'M12 7v5l3 2'],
  uploading: ['M12 20V5', 'M6 11l6 -6l6 6'],
  done: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0 -18', 'M8 12l3 3l5 -6'],
  failed: ['M12 4l9 16h-18z', 'M12 10v4', 'M12 17v.01'],
  canceled: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0 -18', 'M6 6l12 12'],
}

function statusText(file: File): string {
  const { status, percent } = uploadOf(file)
  return {
    waiting: 'Waiting',
    uploading: `Uploading, ${String(percent)}%`,
    done: 'Uploaded',
    failed: 'Failed. Check your connection.',
    canceled: 'Canceled',
  }[status]
}
</script>

<template>
  <GhostFileUpload v-slot="{ entries }" v-model="files" class="upload-queue">
    <GhostFileUploadTrigger>Choose files</GhostFileUploadTrigger>
    <!-- Counts whole files. A region that follows every percent never stops talking. -->
    <p class="upload-queue__summary" role="status">{{ summary }}</p>
    <GhostFileUploadList aria-label="Uploads">
      <GhostFileUploadItem
        v-for="{ id, file } in entries"
        :key="id"
        :file="file"
        :data-tone="tones[uploadOf(file).status]"
        class="upload-queue__item"
      >
        <div class="upload-queue__file">
          <span>{{ file.name }}</span>
          <!-- Never only a color: the words and the icon differ too. -->
          <span data-part="item-status" class="upload-queue__status">
            <GhostIcon :path="icons[uploadOf(file).status]" />
            {{ statusText(file) }}
          </span>
          <div class="upload-queue__bar">
            <GhostProgress
              v-if="uploadOf(file).status === 'uploading'"
              size="sm"
              :label="`Uploading ${file.name}`"
              :value="uploadOf(file).percent"
            />
          </div>
        </div>
        <!-- One button for both, so that it keeps the focus when it changes. -->
        <GhostButton
          v-if="uploadOf(file).status !== 'done'"
          size="sm"
          variant="outline"
          tone="neutral"
          :aria-label="`${canCancel(file) ? 'Cancel' : 'Retry'} ${file.name}`"
          @click="cancelOrRetry(file)"
        >
          {{ canCancel(file) ? 'Cancel' : 'Retry' }}
        </GhostButton>
        <GhostFileUploadItemRemove>Remove</GhostFileUploadItemRemove>
      </GhostFileUploadItem>
    </GhostFileUploadList>
  </GhostFileUpload>
</template>

<style scoped>
.upload-queue {
  display: grid;
  gap: var(--ghost-space-stack-md);
  inline-size: min(100%, 32rem);
}

.upload-queue__summary {
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

/* Without room for both, the buttons go below the name. */
.upload-queue__item {
  flex-wrap: wrap;
}

.upload-queue__file {
  display: grid;
  flex: 1 1 6rem;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.upload-queue__status {
  font-size: var(--ghost-type-size-xs);
  font-variant-numeric: tabular-nums;
}

.upload-queue__item:not([data-tone]) .upload-queue__status {
  color: var(--ghost-text-muted);
}

/* Keeps its height, so that no button moves when a bar comes or goes. */
.upload-queue__bar {
  block-size: 0.25rem;
}
</style>
