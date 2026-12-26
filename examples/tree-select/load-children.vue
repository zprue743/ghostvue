<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
} from '@ghostvue/themes'

interface Folder {
  value: string
  label: string
  hasChildren?: boolean
  loading?: boolean
  children?: Folder[]
}

// Stands in for a server that is slower for some folders.
const server: Record<string, { names: string[]; delay: number }> = {
  design: { names: ['Icons', 'Templates'], delay: 1200 },
  engineering: {
    names: ['Releases', 'Runbooks', 'Specifications'],
    delay: 400,
  },
}
const folders = ref<Folder[]>([
  { value: 'design', label: 'Design', hasChildren: true },
  { value: 'engineering', label: 'Engineering', hasChildren: true },
  { value: 'inbox', label: 'Inbox' },
])
const folder = ref<string>()

function load(toggled: { value: string; expanded: boolean }): void {
  const branch = folders.value.find((item) => item.value === toggled.value)
  const answer = server[toggled.value]
  if (!toggled.expanded || !branch || !answer || branch.children) return
  if (branch.loading) return
  branch.loading = true
  setTimeout(() => {
    // The children go into the branch that asked for them.
    branch.children = answer.names.map((label) => ({
      value: `${branch.value}/${label.toLowerCase()}`,
      label,
    }))
    branch.loading = false
  }, answer.delay)
}
</script>

<template>
  <div class="save">
    <span id="folder-label">Save in</span>
    <GhostTreeSelect
      v-model="folder"
      :items="folders"
      placeholder="Choose a folder"
      @toggle="load"
    >
      <GhostTreeSelectTrigger aria-labelledby="folder-label" block>
        <GhostTreeSelectValue />
      </GhostTreeSelectTrigger>
      <GhostTreeSelectContent />
    </GhostTreeSelect>
  </div>
</template>

<style scoped>
.save {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  max-inline-size: 22rem;
}
</style>
