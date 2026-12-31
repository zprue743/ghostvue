<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

import {
  GhostCard,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/themes'

interface Entry {
  value: string
  label: string
}

const folders: Entry[] = [
  { value: 'source', label: 'Source' },
  { value: 'guides', label: 'Guides' },
  { value: 'archive', label: 'Archive' },
]

/*
 * Stands in for your server. Source answers slowly, so a folder opened after it
 * can answer first, and Archive fails the first time.
 */
const server: Record<string, { files: string[]; wait: number }> = {
  source: { files: ['index.ts', 'routes.ts', 'server.ts'], wait: 1200 },
  guides: { files: ['Install.md', 'Deploy.md'], wait: 300 },
  archive: { files: ['2024.zip', '2025.zip'], wait: 600 },
}
let archiveRequests = 0

async function fetchFiles(folder: string): Promise<Entry[]> {
  const { files = [], wait = 0 } = server[folder] ?? {}
  await new Promise((resolve) => setTimeout(resolve, wait))
  if (folder === 'archive' && archiveRequests++ === 0) {
    throw new Error('The server did not answer')
  }
  return files.map((label) => ({ value: `${folder}/${label}`, label }))
}

const selected = ref<string>()
// Source starts open. No `toggle` fires for it, so loading follows `expanded`.
const expanded = ref(['source'])
const files = ref<Record<string, Entry[]>>({})
const loading = ref<string[]>([])
const failed = ref<string[]>([])
const status = ref('')

function loadOpenFolders() {
  // Closing a folder forgets its failure, so opening it again tries again.
  failed.value = failed.value.filter((value) => expanded.value.includes(value))
  for (const folder of folders) {
    const { value } = folder
    if (
      expanded.value.includes(value) &&
      !files.value[value] &&
      !loading.value.includes(value) &&
      !failed.value.includes(value)
    ) {
      void load(folder)
    }
  }
}

async function load({ value, label }: Entry) {
  loading.value.push(value)
  try {
    const entries = await fetchFiles(value)
    // Stored under its own folder, whatever is open or focused by now.
    files.value[value] = entries
    status.value = `${label} loaded, ${String(entries.length)} files`
  } catch {
    if (expanded.value.includes(value)) {
      failed.value.push(value)
      status.value = `${label} could not load. Close it and open it again to retry.`
    }
  } finally {
    loading.value = loading.value.filter((other) => other !== value)
  }
}

onMounted(loadOpenFolders)
watch(expanded, loadOpenFolders)
</script>

<template>
  <GhostCard class="remote-files">
    <template #header>
      <h2 class="remote-files__title">Remote files</h2>
    </template>

    <GhostTree
      v-model="selected"
      v-model:expanded="expanded"
      aria-label="Remote files"
    >
      <GhostTreeItem
        v-for="folder in folders"
        :key="folder.value"
        v-slot="{ expanded: isOpen }"
        :value="folder.value"
        :aria-busy="loading.includes(folder.value) ? 'true' : undefined"
      >
        <GhostTreeTrigger>
          <span
            class="remote-files__mark"
            aria-hidden="true"
            :data-open="isOpen"
          ></span>
          {{ folder.label }}
          <template v-if="loading.includes(folder.value)">(loading)</template>
          <template v-else-if="failed.includes(folder.value)">
            (could not load)
          </template>
        </GhostTreeTrigger>
        <!-- Rendered before the files exist: the group makes the item a branch. -->
        <GhostTreeGroup>
          <GhostTreeItem
            v-for="file in files[folder.value]"
            :key="file.value"
            :value="file.value"
          >
            <GhostTreeTrigger>
              <span class="remote-files__mark" aria-hidden="true"></span>
              {{ file.label }}
            </GhostTreeTrigger>
          </GhostTreeItem>
        </GhostTreeGroup>
      </GhostTreeItem>
    </GhostTree>

    <template #footer>
      <p class="remote-files__status" role="status">{{ status }}</p>
    </template>
  </GhostCard>
</template>

<style scoped>
.remote-files {
  inline-size: 100%;
  max-inline-size: 22rem;
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.remote-files__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.remote-files__mark {
  block-size: var(--ghost-action-icon-size);
  flex: none;
  inline-size: var(--ghost-action-icon-size);
}

/* The chevron of the themed selects, turned to the inline end while closed. */
.remote-files__mark[data-open] {
  background: currentcolor;
  clip-path: polygon(50% 78%, 12% 39%, 21% 30%, 50% 59%, 79% 30%, 88% 39%);
  /* Forced colors replace backgrounds, and this one is the mark. */
  forced-color-adjust: none;
  rotate: -90deg;
}

[data-dir='rtl'] .remote-files__mark[data-open='false'] {
  rotate: 90deg;
}

.remote-files__mark[data-open='true'] {
  rotate: 0deg;
}

.remote-files__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  margin: 0;
  /* Keeps its line while empty, so the card does not jump. */
  min-block-size: 1lh;
}
</style>
